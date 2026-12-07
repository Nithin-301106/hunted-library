const SAVE_KEY = "hunted_library_save_v1";
const CHECKPOINT_KEY = "hunted_library_checkpoint_v1";
const SETTINGS_KEY = "hunted_library_settings_v1";
const PROGRESS_KEY = "hunted_library_progress_v1";
const OBJECTIVES_KEY = "hunted_library_objectives_v1";

const DEFAULT_SETTINGS = {
  muted: false,
  masterVolume: 0.9,
  musicVolume: 0.7,
  sfxVolume: 0.8,
  ambientVolume: 0.75,
  screenShake: true,
  touchControls: true
};

/**
 * Handles saving and loading game progress, checkpoints, unlocked levels,
 * completed puzzles, completed objectives, and user settings in localStorage.
 */
export class SaveManager {
  hasSave() {
    try {
      return Boolean(window.localStorage.getItem(SAVE_KEY));
    } catch {
      return false;
    }
  }

  hasCheckpoint() {
    try {
      return Boolean(window.localStorage.getItem(CHECKPOINT_KEY));
    } catch {
      return false;
    }
  }

  save(state) {
    try {
      const payload = {
        version: 1,
        savedAt: Date.now(),
        ...state
      };
      window.localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
      return true;
    } catch {
      return false;
    }
  }

  load() {
    try {
      const raw = window.localStorage.getItem(SAVE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || parsed.version !== 1) return null;
      return parsed;
    } catch {
      return null;
    }
  }

  saveCheckpoint(state) {
    try {
      const payload = {
        version: 1,
        savedAt: Date.now(),
        ...state
      };
      window.localStorage.setItem(CHECKPOINT_KEY, JSON.stringify(payload));
      return true;
    } catch {
      return false;
    }
  }

  loadCheckpoint() {
    try {
      const raw = window.localStorage.getItem(CHECKPOINT_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || parsed.version !== 1) return null;
      return parsed;
    } catch {
      return null;
    }
  }

  getSaveSummary() {
    const data = this.load() || this.loadCheckpoint();
    if (!data) return null;
    const invEntries = Array.isArray(data.inventory?.entries)
      ? data.inventory.entries
      : Array.isArray(data.inventory)
        ? data.inventory
        : [];
    const itemCount = invEntries.reduce((sum, e) => sum + (Number(e[1]) || 0), 0);
    const puzzleCount = (data.level?.solvedPuzzleIds?.length || 0) + (data.level?.doorUnlocked ? 1 : 0);
    return {
      floorIndex: data.level?.floorIndex || 0,
      floorName: data.floorName || `Level ${(data.level?.floorIndex || 0) + 1}`,
      itemCount,
      puzzleCount,
      hasCheckpoint: this.hasCheckpoint(),
      savedAt: data.savedAt || Date.now()
    };
  }

  clear() {
    try {
      window.localStorage.removeItem(SAVE_KEY);
      window.localStorage.removeItem(CHECKPOINT_KEY);
    } catch {
      // Ignore storage restrictions
    }
  }

  loadSettings() {
    try {
      const raw = window.localStorage.getItem(SETTINGS_KEY);
      if (!raw) return { ...DEFAULT_SETTINGS };
      return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
    } catch {
      return { ...DEFAULT_SETTINGS };
    }
  }

  saveSettings(settings) {
    try {
      window.localStorage.setItem(
        SETTINGS_KEY,
        JSON.stringify({ ...DEFAULT_SETTINGS, ...settings })
      );
      return true;
    } catch {
      return false;
    }
  }

  _loadProgress() {
    try {
      const raw = window.localStorage.getItem(PROGRESS_KEY);
      if (!raw) return { unlockedLevel: 0, clearedLevels: [], completedPuzzles: [], discoveredEndings: [] };
      const parsed = JSON.parse(raw);
      return {
        unlockedLevel: Math.max(0, Number(parsed?.unlockedLevel) || 0),
        clearedLevels: Array.isArray(parsed?.clearedLevels) ? parsed.clearedLevels : [],
        completedPuzzles: Array.isArray(parsed?.completedPuzzles) ? parsed.completedPuzzles : [],
        discoveredEndings: Array.isArray(parsed?.discoveredEndings) ? parsed.discoveredEndings : []
      };
    } catch {
      return { unlockedLevel: 0, clearedLevels: [], completedPuzzles: [], discoveredEndings: [] };
    }
  }

  _saveProgress(progress) {
    try {
      window.localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
      return true;
    } catch {
      return false;
    }
  }

  getUnlockedLevel() {
    return this._loadProgress().unlockedLevel;
  }

  getClearedLevels() {
    return this._loadProgress().clearedLevels;
  }

  getCompletedPuzzles() {
    return this._loadProgress().completedPuzzles;
  }

  getDiscoveredEndings() {
    return this._loadProgress().discoveredEndings;
  }

  markEndingDiscovered(endingId) {
    if (!endingId) return;
    const p = this._loadProgress();
    if (!p.discoveredEndings.includes(endingId)) {
      p.discoveredEndings.push(endingId);
    }
    this._saveProgress(p);
  }

  markLevelCleared(floorIndex) {
    const p = this._loadProgress();
    if (!p.clearedLevels.includes(floorIndex)) {
      p.clearedLevels.push(floorIndex);
    }
    this._saveProgress(p);
  }

  markPuzzleCompleted(puzzleId) {
    if (!puzzleId) return;
    const p = this._loadProgress();
    if (!p.completedPuzzles.includes(puzzleId)) {
      p.completedPuzzles.push(puzzleId);
    }
    this._saveProgress(p);
  }

  unlockNextLevel(completedIndex, maxFloorIndex = 3) {
    const p = this._loadProgress();
    const next = Math.min(maxFloorIndex, completedIndex + 1);
    if (next > p.unlockedLevel) {
      p.unlockedLevel = next;
    }
    this._saveProgress(p);
    return p.unlockedLevel;
  }

  loadSavedObjectives() {
    try {
      const raw = window.localStorage.getItem(OBJECTIVES_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  saveCompletedObjectiveIds(ids) {
    try {
      const unique = Array.from(new Set(Array.isArray(ids) ? ids : []));
      window.localStorage.setItem(OBJECTIVES_KEY, JSON.stringify(unique));
      return true;
    } catch {
      return false;
    }
  }
}
