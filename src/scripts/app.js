(async function() {
  const timerTime = document.getElementById('timerTime');
  const modeLabel = document.getElementById('modeLabel');
  const startBtn = document.getElementById('startBtn');
  const pauseBtn = document.getElementById('pauseBtn');
  const resetBtn = document.getElementById('resetBtn');
  const modeBtns = document.querySelectorAll('.mode-btn');
  const progressDots = document.querySelectorAll('.progress-dot');
  const currentRoundSpan = document.getElementById('currentRound');
  const todayCountSpan = document.getElementById('todayCount');
  const settingsBtn = document.getElementById('settingsBtn');
  const settingsModal = document.getElementById('settingsModal');
  const saveSettingsBtn = document.getElementById('saveSettingsBtn');
  const closeSettingsBtn = document.getElementById('closeSettingsBtn');
  const viewHistoryBtn = document.getElementById('viewHistoryBtn');
  const historyModal = document.getElementById('historyModal');
  const closeHistoryBtn = document.getElementById('closeHistoryBtn');
  const historyList = document.getElementById('historyList');
  const workDurationInput = document.getElementById('workDuration');
  const shortBreakDurationInput = document.getElementById('shortBreakDuration');
  const longBreakDurationInput = document.getElementById('longBreakDuration');
  const timerDisplay = document.querySelector('.timer-display');

  async function init() {
    const settings = await Storage.getSettings();
    StateManager.set({ settings });

    const todayCount = await Storage.getTodayCount();
    todayCountSpan.textContent = todayCount;

    updateDisplay();
    setupEventListeners();
    setupTrayListeners();
  }

  function updateDisplay() {
    const state = StateManager.get();
    timerTime.textContent = Timer.formatTime(state.timeLeft);
    modeLabel.textContent = StateManager.getModeLabel(state.mode);

    timerDisplay.classList.toggle('running', state.isRunning);
    timerDisplay.classList.toggle('paused', !state.isRunning && state.timeLeft < state.settings.workDuration * 60);
    timerDisplay.classList.toggle('work', state.mode === 'work');
    timerDisplay.classList.toggle('break', state.mode !== 'work');

    startBtn.disabled = state.isRunning;
    pauseBtn.disabled = !state.isRunning;

    currentRoundSpan.textContent = state.rounds;

    progressDots.forEach((dot, index) => {
      dot.classList.toggle('completed', index < state.rounds);
    });

    modeBtns.forEach(btn => {
      btn.classList.toggle('active', btn.dataset.mode === state.mode);
    });

    updateTrayStatus();
  }

  function updateTrayStatus() {
    const state = StateManager.get();
    const status = state.isRunning
      ? `${Timer.formatTime(state.timeLeft)}`
      : '等待开始';

    if (window.electronAPI) {
      window.electronAPI.updateTrayStatus(status);
    }
  }

  function setupEventListeners() {
    startBtn.addEventListener('click', () => Timer.start());
    pauseBtn.addEventListener('click', () => Timer.pause());
    resetBtn.addEventListener('click', () => Timer.reset());

    modeBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        Timer.setMode(btn.dataset.mode);
      });
    });

    Timer.onTick(() => updateDisplay());

    Timer.onComplete(async (mode) => {
      await Timer.complete();
      const todayCount = await Storage.getTodayCount();
      todayCountSpan.textContent = todayCount;
      updateDisplay();
    });

    StateManager.subscribe(() => updateDisplay());

    settingsBtn.addEventListener('click', async () => {
      const settings = StateManager.get().settings;
      workDurationInput.value = settings.workDuration;
      shortBreakDurationInput.value = settings.shortBreakDuration;
      longBreakDurationInput.value = settings.longBreakDuration;
      settingsModal.classList.add('active');
    });

    closeSettingsBtn.addEventListener('click', () => {
      settingsModal.classList.remove('active');
    });

    saveSettingsBtn.addEventListener('click', async () => {
      const newSettings = {
        workDuration: parseInt(workDurationInput.value) || 25,
        shortBreakDuration: parseInt(shortBreakDurationInput.value) || 5,
        longBreakDuration: parseInt(longBreakDurationInput.value) || 15,
        roundsBeforeLongBreak: 4
      };

      await Storage.saveSettings(newSettings);
      Timer.updateSettings(newSettings);
      updateDisplay();
      settingsModal.classList.remove('active');
    });

    viewHistoryBtn.addEventListener('click', async () => {
      const stats = await Storage.getStats();
      renderHistory(stats);
      historyModal.classList.add('active');
    });

    closeHistoryBtn.addEventListener('click', () => {
      historyModal.classList.remove('active');
    });

    settingsModal.addEventListener('click', (e) => {
      if (e.target === settingsModal) {
        settingsModal.classList.remove('active');
      }
    });

    historyModal.addEventListener('click', (e) => {
      if (e.target === historyModal) {
        historyModal.classList.remove('active');
      }
    });
  }

  function setupTrayListeners() {
    if (window.electronAPI) {
      window.electronAPI.onTrayAction((action) => {
        switch (action) {
          case 'start': Timer.start(); break;
          case 'pause': Timer.pause(); break;
          case 'reset': Timer.reset(); break;
        }
      });
    }
  }

  function renderHistory(stats) {
    const entries = Object.entries(stats || {})
      .sort((a, b) => new Date(b[0]) - new Date(a[0]))
      .slice(0, 30);

    if (entries.length === 0) {
      historyList.innerHTML = '<div class="history-empty">暂无数据</div>';
      return;
    }

    historyList.innerHTML = entries.map(([date, data]) => {
      const dateObj = new Date(date);
      const formattedDate = `${dateObj.getMonth() + 1}月${dateObj.getDate()}日 ${['日','一','二','三','四','五','六'][dateObj.getDay()]}`;
      return `
        <div class="history-item">
          <span class="history-date">${formattedDate}</span>
          <span class="history-count">${data.count} 个番茄</span>
        </div>
      `;
    }).join('');
  }

  init();
})();
