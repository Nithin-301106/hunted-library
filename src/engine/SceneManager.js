/**
 * Manages named scenes and clean lifecycle transitions (enter, exit, update, fixedUpdate, render, resize).
 */
export class SceneManager {
  constructor() {
    this.scenes = new Map();
    this.currentName = null;
    this.currentScene = null;
  }

  register(name, scene) {
    this.scenes.set(name, scene);
  }

  switchTo(name, params = {}) {
    const next = this.scenes.get(name);
    if (!next) {
      throw new Error(`Unknown scene: ${name}`);
    }
    if (this.currentScene && this.currentScene.exit) {
      this.currentScene.exit();
    }
    this.currentName = name;
    this.currentScene = next;
    if (this.currentScene.enter) {
      this.currentScene.enter(params);
    }
  }

  fixedUpdate(dt) {
    if (this.currentScene && this.currentScene.fixedUpdate) {
      this.currentScene.fixedUpdate(dt);
    }
  }

  update(dt, timestamp) {
    if (this.currentScene && this.currentScene.update) {
      this.currentScene.update(dt, timestamp);
    }
  }

  render(renderer, alpha, elapsed) {
    if (this.currentScene && this.currentScene.render) {
      this.currentScene.render(renderer, alpha, elapsed);
    }
  }

  onResize(viewWidth, viewHeight) {
    if (this.currentScene && this.currentScene.onResize) {
      this.currentScene.onResize(viewWidth, viewHeight);
    }
  }
}
