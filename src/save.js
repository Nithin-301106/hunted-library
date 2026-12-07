const SAVE_KEY = "hunted_library_save_v1";
const SETTINGS_KEY = "hunted_library_settings_v1";

const DEFAULT_SETTINGS = {
  muted: false,
  musicVolume: 0.7,
  sfxVolume: 0.8,
  screenShake: true,
  touchControls: true
};

/**
 * Handles saving and loading game progress and user settings in localStorage.
 */
export class SaveManager {
  hasSave() {
    try {
      return Boolean(window.localStorage.getItem(SAVE_KEY));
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

  clear() {
    try {
      window.localStorage.removeItem(SAVE_KEY);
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
}
