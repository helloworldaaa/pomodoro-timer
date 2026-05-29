const StateManager = (() => {
  let state = {
    mode: 'work',
    timeLeft: 25 * 60,
    isRunning: false,
    rounds: 1,
    settings: {
      workDuration: 25,
      shortBreakDuration: 5,
      longBreakDuration: 15,
      roundsBeforeLongBreak: 4
    }
  };

  const listeners = [];

  function notify() {
    listeners.forEach(fn => fn({ ...state }));
  }

  return {
    get() {
      return { ...state };
    },

    set(partial) {
      state = { ...state, ...partial };
      notify();
    },

    subscribe(fn) {
      listeners.push(fn);
      return () => {
        const idx = listeners.indexOf(fn);
        if (idx > -1) listeners.splice(idx, 1);
      };
    },

    getModeLabel(mode) {
      const labels = {
        work: '专注时间',
        shortBreak: '短休息',
        longBreak: '长休息'
      };
      return labels[mode] || '专注时间';
    }
  };
})();

window.StateManager = StateManager;
