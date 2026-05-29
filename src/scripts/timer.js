const Timer = (() => {
  let interval = null;
  let onTickCallback = null;
  let onCompleteCallback = null;

  function formatTime(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }

  function tick() {
    const state = StateManager.get();
    if (!state.isRunning) return;

    if (state.timeLeft > 0) {
      StateManager.set({ timeLeft: state.timeLeft - 1 });
      if (onTickCallback) onTickCallback(state.timeLeft);
    } else {
      stop();
      if (onCompleteCallback) onCompleteCallback(state.mode);
    }
  }

  function start() {
    const state = StateManager.get();
    if (state.isRunning) return;

    StateManager.set({ isRunning: true });
    interval = setInterval(tick, 1000);
  }

  function pause() {
    StateManager.set({ isRunning: false });
    if (interval) {
      clearInterval(interval);
      interval = null;
    }
  }

  function reset() {
    pause();
    const state = StateManager.get();
    const duration = getDurationForMode(state.mode);
    StateManager.set({ timeLeft: duration * 60 });
  }

  function getDurationForMode(mode) {
    const settings = StateManager.get().settings;
    switch (mode) {
      case 'work': return settings.workDuration;
      case 'shortBreak': return settings.shortBreakDuration;
      case 'longBreak': return settings.longBreakDuration;
      default: return settings.workDuration;
    }
  }

  function setMode(mode) {
    pause();
    const duration = getDurationForMode(mode);
    StateManager.set({
      mode,
      timeLeft: duration * 60,
      isRunning: false
    });
  }

  async function complete() {
    const state = StateManager.get();
    let nextMode;
    let nextRound = state.rounds;

    if (state.mode === 'work') {
      await Storage.incrementPomodoro();

      if (state.rounds >= state.settings.roundsBeforeLongBreak) {
        nextMode = 'longBreak';
        nextRound = 1;
      } else {
        nextMode = 'shortBreak';
      }

      if (window.electronAPI) {
        const messages = {
          longBreak: '🎉 太棒了！完成4轮了，休息一下吧！',
          shortBreak: '☕ 休息一下，继续加油！'
        };
        await window.electronAPI.showNotification('番茄钟', messages[nextMode] || '休息一下');
      }
    } else {
      nextMode = 'work';
      if (state.mode === 'shortBreak') {
        nextRound = state.rounds + 1;
      }
    }

    setMode(nextMode);
    StateManager.set({ rounds: nextRound });
  }

  function onTick(callback) {
    onTickCallback = callback;
  }

  function onComplete(callback) {
    onCompleteCallback = callback;
  }

  function updateSettings(settings) {
    const state = StateManager.get();
    StateManager.set({ settings });
    if (!state.isRunning) {
      const duration = getDurationForMode(state.mode);
      StateManager.set({ timeLeft: duration * 60 });
    }
  }

  return {
    start,
    pause,
    reset,
    setMode,
    complete,
    formatTime,
    onTick,
    onComplete,
    updateSettings
  };
})();

window.Timer = Timer;
