/**
 * Asynchronous AssetLoader for images, JSON data, and optional audio assets.
 * Gracefully handles missing optional override assets so procedural fallbacks remain intact.
 */
export class AssetLoader {
  constructor() {
    this.images = new Map();
    this.json = new Map();
    this.failed = new Set();
  }

  async loadImage(key, url) {
    if (this.images.has(key)) return this.images.get(key);
    if (this.failed.has(key)) return null;

    return new Promise((resolve) => {
      const img = new Image();
      img.decoding = "async";
      img.onload = () => {
        this.images.set(key, img);
        resolve(img);
      };
      img.onerror = () => {
        this.failed.add(key);
        resolve(null);
      };
      img.src = url;
    });
  }

  async loadJSON(key, url) {
    if (this.json.has(key)) return this.json.get(key);
    try {
      const res = await fetch(url);
      if (!res.ok) {
        this.failed.add(key);
        return null;
      }
      const data = await res.json();
      this.json.set(key, data);
      return data;
    } catch {
      this.failed.add(key);
      return null;
    }
  }

  async loadManifest(manifest, audioEngine = null, onProgress = null) {
    const tasks = [];
    const entries = [
      ...(manifest.images || []).map((item) => ({ type: "image", ...item })),
      ...(manifest.json || []).map((item) => ({ type: "json", ...item })),
      ...(manifest.audio || []).map((item) => ({ type: "audio", ...item }))
    ];

    const total = entries.length;
    let loaded = 0;

    const tickProgress = () => {
      loaded++;
      if (onProgress) onProgress(loaded, total);
    };

    for (const entry of entries) {
      if (entry.type === "image") {
        tasks.push(this.loadImage(entry.key, entry.url).finally(tickProgress));
      } else if (entry.type === "json") {
        tasks.push(this.loadJSON(entry.key, entry.url).finally(tickProgress));
      } else if (entry.type === "audio" && audioEngine) {
        tasks.push(audioEngine.loadSound(entry.key, entry.url).finally(tickProgress));
      } else {
        tickProgress();
      }
    }

    await Promise.all(tasks);
  }

  getImage(key) {
    return this.images.get(key) || null;
  }

  hasImage(key) {
    return this.images.has(key);
  }

  getJSON(key) {
    return this.json.get(key) || null;
  }

  clear() {
    this.images.clear();
    this.json.clear();
    this.failed.clear();
  }
}
