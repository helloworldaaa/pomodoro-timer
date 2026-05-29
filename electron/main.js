const { app, BrowserWindow, ipcMain, Tray, Menu, Notification, nativeImage } = require('electron');
const path = require('path');
const Store = require('electron-store');
const log = require('electron-log');

log.initialize();
log.info('App starting...');

const store = new Store({
  defaults: {
    settings: {
      workDuration: 25,
      shortBreakDuration: 5,
      longBreakDuration: 15,
      roundsBeforeLongBreak: 4
    },
    statistics: {}
  }
});

let mainWindow;
let tray;
let isQuitting = false;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 400,
    height: 600,
    minWidth: 350,
    minHeight: 500,
    backgroundColor: '#EFEBE9',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  mainWindow.loadFile(path.join(__dirname, '../src/index.html'));

  mainWindow.on('close', (e) => {
    if (!isQuitting) {
      e.preventDefault();
      mainWindow.hide();
    }
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  log.info('Window created');
}

function createTray() {
  const iconPath = path.join(__dirname, '../src/assets/icons/tray.png');
  let trayIcon;

  try {
    trayIcon = nativeImage.createFromPath(iconPath);
    if (trayIcon.isEmpty()) {
      trayIcon = nativeImage.createEmpty();
    }
  } catch (e) {
    trayIcon = nativeImage.createEmpty();
  }

  tray = new Tray(trayIcon);
  tray.setToolTip('番茄钟');

  updateTrayMenu();

  tray.on('click', () => {
    if (mainWindow) {
      mainWindow.show();
      mainWindow.focus();
    }
  });

  log.info('Tray created');
}

function updateTrayMenu(timerStatus = '等待开始') {
  const contextMenu = Menu.buildFromTemplate([
    { label: `🍅 番茄钟  [${timerStatus}]`, enabled: false },
    { type: 'separator' },
    {
      label: '开始',
      click: () => mainWindow?.webContents.send('tray:action', 'start')
    },
    {
      label: '暂停',
      click: () => mainWindow?.webContents.send('tray:action', 'pause')
    },
    {
      label: '重置',
      click: () => mainWindow?.webContents.send('tray:action', 'reset')
    },
    { type: 'separator' },
    {
      label: '退出',
      click: () => {
        isQuitting = true;
        app.quit();
      }
    }
  ]);

  if (tray) {
    tray.setContextMenu(contextMenu);
  }
}

ipcMain.handle('store:get', () => {
  return store.store;
});

ipcMain.handle('store:set', (event, settings) => {
  store.set('settings', settings);
  return true;
});

ipcMain.handle('stats:get', () => {
  return store.get('statistics');
});

ipcMain.handle('stats:increment', () => {
  const today = new Date().toISOString().split('T')[0];
  const stats = store.get('statistics') || {};
  if (!stats[today]) {
    stats[today] = { count: 0, sessions: [] };
  }
  stats[today].count++;
  stats[today].sessions.push(new Date().toISOString());
  store.set('statistics', stats);
  return stats[today].count;
});

ipcMain.handle('stats:getTodayCount', () => {
  const today = new Date().toISOString().split('T')[0];
  const stats = store.get('statistics') || {};
  return stats[today]?.count || 0;
});

ipcMain.on('tray:update', (event, status) => {
  updateTrayMenu(status);
});

ipcMain.handle('notify', (event, title, body) => {
  if (Notification.isSupported()) {
    const notification = new Notification({
      title,
      body,
      silent: false
    });
    notification.show();
    notification.on('click', () => {
      if (mainWindow) {
        mainWindow.show();
        mainWindow.focus();
      }
    });
  }
  return true;
});

app.whenReady().then(() => {
  createWindow();
  createTray();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    // On Windows, keep running in tray
  }
});

app.on('before-quit', () => {
  isQuitting = true;
});
