const SAVE_KEY = "hunted_library_save_v1";

/**
 * Handles saving and loading game progress in localStorage.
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
}
