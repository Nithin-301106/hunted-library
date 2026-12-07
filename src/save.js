(function (global) {
  'use strict';

  const STORAGE_KEY = 'hunted_library_save_v1';

  const DEFAULT_SETTINGS = {
    masterVol: 80,
    musicVol: 65,
    sfxVol: 85,
    muted: false,
    touchOpacity: 85,
    showMinimap: true
  };

  function createDefaultData() {
    return {
      settings: Object.assign({}, DEFAULT_SETTINGS),
      unlockedLevel: 1,
      completedLevels: [],
      bestCompletionTime: null,
      activeRun: null,
      stats: {
        booksCollected: 0,
        puzzlesSolved: 0,
        timeSurvived: 0,
        deaths: 0
      }
    };
  }

  const SaveManager = {
    data: createDefaultData(),

    init() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          this.data = Object.assign(createDefaultData(), parsed);
          this.data.settings = Object.assign({}, DEFAULT_SETTINGS, parsed.settings || {});
          this.data.stats = Object.assign({
            booksCollected: 0, puzzlesSolved: 0, timeSurvived: 0, deaths: 0
          }, parsed.stats || {});
        }
      } catch (e) {
        this.data = createDefaultData();
      }
      return this.data;
    },

    persist() {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
      } catch (e) {
        // Ignore storage quota / privacy mode errors cleanly
      }
    },

    getSettings() {
      return this.data.settings;
    },

    updateSettings(partial) {
      Object.assign(this.data.settings, partial);
      this.persist();
    },

    hasActiveRun() {
      return Boolean(this.data.activeRun && this.data.activeRun.levelId >= 1);
    },

    saveRun(runState) {
      this.data.activeRun = JSON.parse(JSON.stringify(runState));
      if (runState.levelId > this.data.unlockedLevel) {
        this.data.unlockedLevel = runState.levelId;
      }
      this.persist();
    },

    markLevelCompleted(levelId, runStats) {
      if (!this.data.completedLevels.includes(levelId)) {
        this.data.completedLevels.push(levelId);
      }
      if (levelId < 4 && this.data.unlockedLevel < levelId + 1) {
        this.data.unlockedLevel = levelId + 1;
      }
      if (runStats) {
        this.data.stats = {
          booksCollected: Math.max(this.data.stats.booksCollected, runStats.booksCollected || 0),
          puzzlesSolved: Math.max(this.data.stats.puzzlesSolved, runStats.puzzlesSolved || 0),
          timeSurvived: runStats.timeSurvived || this.data.stats.timeSurvived,
          deaths: runStats.deaths != null ? runStats.deaths : this.data.stats.deaths
        };
      }
      if (levelId === 4 && runStats && runStats.timeSurvived) {
        if (!this.data.bestCompletionTime || runStats.timeSurvived < this.data.bestCompletionTime) {
          this.data.bestCompletionTime = runStats.timeSurvived;
        }
      }
      this.persist();
    },

    clearActiveRun() {
      this.data.activeRun = null;
      this.persist();
    },

    resetAll() {
      this.data = createDefaultData();
      this.persist();
    },

    getCompletionPercentage(runState) {
      const books = runState ? runState.booksCount : this.data.stats.booksCollected;
      const puzzles = runState ? runState.puzzlesCount : this.data.stats.puzzlesSolved;
      const levels = this.data.completedLevels.length;
      const total = (Math.min(5, books) / 5) * 35 + (Math.min(8, puzzles) / 8) * 35 + (Math.min(4, levels) / 4) * 30;
      return Math.round(total);
    }
  };

  global.HL = global.HL || {};
  global.HL.Save = SaveManager;
})(window);
