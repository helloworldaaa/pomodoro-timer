const Storage = (() => {
  async function getSettings() {
    if (window.electronAPI) {
      return await window.electronAPI.getSettings();
    }
    return {
      workDuration: 25,
      shortBreakDuration: 5,
      longBreakDuration: 15,
      roundsBeforeLongBreak: 4
    };
  }

  async function saveSettings(settings) {
    if (window.electronAPI) {
      await window.electronAPI.saveSettings(settings);
    }
  }

  async function getStats() {
    if (window.electronAPI) {
      return await window.electronAPI.getStats();
    }
    return {};
  }

  async function incrementPomodoro() {
    if (window.electronAPI) {
      return await window.electronAPI.incrementPomodoro();
    }
    return 0;
  }

  async function getTodayCount() {
    if (window.electronAPI) {
      return await window.electronAPI.getTodayCount();
    }
    return 0;
  }

  return {
    getSettings,
    saveSettings,
    getStats,
    incrementPomodoro,
    getTodayCount
  };
})();

window.Storage = Storage;
