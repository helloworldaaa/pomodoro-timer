const { contextBridge, ipcRenderer } = require('electron');

// 通过 contextBridge 暴露 API 到渲染进程的 window 对象
contextBridge.exposeInMainWorld('electronAPI', {
  // 获取设置
  getSettings: () => ipcRenderer.invoke('store:get').then(data => data.settings),
  // 保存设置
  saveSettings: (settings) => ipcRenderer.invoke('store:set', settings),
  // 获取统计数据
  getStats: () => ipcRenderer.invoke('stats:get'),
  // 增加番茄钟计数
  incrementPomodoro: () => ipcRenderer.invoke('stats:increment'),
  // 获取今日计数
  getTodayCount: () => ipcRenderer.invoke('stats:getTodayCount'),
  // 显示系统通知
  showNotification: (title, body) => ipcRenderer.invoke('notify', title, body),
  // 更新托盘状态
  updateTrayStatus: (status) => ipcRenderer.send('tray:update', status),
  // 监听托盘操作
  onTrayAction: (callback) => {
    ipcRenderer.on('tray:action', (event, action) => callback(action));
  }
});