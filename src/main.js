import { GameLoop } from "./engine/GameLoop.js";
import { Camera2D } from "./engine/Camera.js";
import { Renderer } from "./engine/Renderer.js";
import { AssetLoader } from "./engine/AssetLoader.js";
import { SceneManager } from "./engine/SceneManager.js";

import { SaveManager } from "./save.js";
import { AudioEngine } from "./audio.js";
import { PuzzleSystem } from "./puzzles.js";
import { ControlsManager } from "./controls.js";
import { UIManager } from "./ui.js";

import { TitleScene } from "./scenes/TitleScene.js";
import { GameplayScene } from "./scenes/GameplayScene.js";

class HuntedLibraryApp {
  constructor() {
    this.canvas = document.getElementById("game-canvas");
    this.shell = document.getElementById("game-shell");

    this.renderer = new Renderer(this.canvas, this.shell);
    this.camera = new Camera2D(this.renderer.viewWidth, this.renderer.viewHeight);
    this.assets = new AssetLoader();
    this.scenes = new SceneManager();

    this.saveManager = new SaveManager();
    this.settings = this.saveManager.loadSettings();
    this.audio = new AudioEngine();
    this.ui = new UIManager();

    this._applySettings();

    this.controls = new ControlsManager({
      joystickZone: document.getElementById("joystick-zone"),
      joystickKnob: document.getElementById("joystick-knob"),
      btnFlashlight: document.getElementById("btn-touch-flashlight"),
      btnSprint: document.getElementById("btn-touch-sprint"),
      btnInteract: document.getElementById("btn-touch-interact")
    });

    this.puzzles = new PuzzleSystem({
      modal: document.getElementById("screen-puzzle"),
      titleEl: document.getElementById("puzzle-title"),
      descEl: document.getElementById("puzzle-desc"),
      bodyEl: document.getElementById("puzzle-body"),
      feedbackEl: document.getElementById("puzzle-feedback"),
      closeBtn: document.getElementById("btn-close-puzzle"),
      audio: this.audio
    });

    this.titleScene = new TitleScene({
      ui: this.ui,
      saveManager: this.saveManager
    });

    this.gameplayScene = new GameplayScene({
      camera: this.camera,
      renderer: this.renderer,
      assets: this.assets,
      controls: this.controls,
      audio: this.audio,
      ui: this.ui,
      puzzles: this.puzzles,
      saveManager: this.saveManager,
      onEndGame: (victory, message) => {
        this.scenes.switchTo("title", { mode: "end", victory, message });
      },
      onQuitToTitle: () => {
        this.scenes.switchTo("title");
      }
    });

    this.scenes.register("title", this.titleScene);
    this.scenes.register("gameplay", this.gameplayScene);

    this.loop = new GameLoop({
      fixedStep: 1 / 60,
      maxDt: 0.05,
      onFixedUpdate: (fixedDt) => this.scenes.fixedUpdate(fixedDt),
      onUpdate: (dt, ts) => {
        if (this.controls.consumeMute()) {
          this.toggleAudio();
        }
        if (this.scenes.currentName === "title" && this.controls.consumePause()) {
          this.ui.setSettingsVisible(false);
          this.ui.setInstructionsVisible(false);
          this.ui.setExitVisible(false);
        }
        this.scenes.update(dt, ts);
      },
      onRender: (alpha, elapsed) => this.scenes.render(this.renderer, alpha, elapsed)
    });

    // Automatically lower DPR/ray count on low-end Android devices if FPS drops below 36
    this.loop.onPerformanceDrop = () => {
      this.renderer.reduceQualityForMobile();
    };

    this._bindUIEvents();
    this._bindResizeEvents();
    this._preloadOptionalAssets();

    this._handleResize();
    this.scenes.switchTo("title");
    this.loop.start();
  }

  _preloadOptionalAssets() {
    this.assets.loadManifest(
      {
        images: [
          { key: "player", url: "assets/characters/player.png" },
          { key: "ghost", url: "assets/enemies/ghost.png" }
        ]
      },
      this.audio
    );
  }

  _applySettings() {
    this.audio.setMuted(this.settings.muted);
    this.audio.setVolume(this.settings.volume);
    this.camera.shakeEnabled = this.settings.screenShake;
    this.ui.setAudioLabel(this.settings.muted);
    this.ui.setTouchControlsVisible(this.settings.touchControls);

    const btnAudio = document.getElementById("btn-setting-audio");
    const volumeSlider = document.getElementById("input-setting-volume");
    const btnShake = document.getElementById("btn-setting-shake");
    const btnTouch = document.getElementById("btn-setting-touch");

    if (btnAudio) btnAudio.textContent = this.settings.muted ? "Off" : "On";
    if (volumeSlider) volumeSlider.value = String(Math.round(this.settings.volume * 100));
    if (btnShake) btnShake.textContent = this.settings.screenShake ? "On" : "Off";
    if (btnTouch) btnTouch.textContent = this.settings.touchControls ? "Shown" : "Hidden";
  }

  _bindUIEvents() {
    document.getElementById("btn-new-game").addEventListener("click", () => {
      this.audio.unlock();
      this.audio.playClick();
      this.scenes.switchTo("gameplay", { continueSave: false });
    });

    document.getElementById("btn-continue-game").addEventListener("click", () => {
      this.audio.unlock();
      this.audio.playClick();
      if (!this.saveManager.hasSave()) {
        this.ui.setMenuStatus("No cursed expedition saved yet. Choose Start Game.");
        return;
      }
      this.scenes.switchTo("gameplay", { continueSave: true });
    });

    document.getElementById("btn-settings").addEventListener("click", () => {
      this.audio.unlock();
      this.audio.playClick();
      this._applySettings();
      this.ui.setSettingsVisible(true);
    });
    const closeSettings = () => {
      this.audio.playClick();
      this.ui.setSettingsVisible(false);
    };
    document.getElementById("btn-close-settings").addEventListener("click", closeSettings);
    document.getElementById("btn-settings-done").addEventListener("click", closeSettings);

    document.getElementById("btn-setting-audio").addEventListener("click", () => {
      this.audio.unlock();
      this.settings.muted = !this.settings.muted;
      this.saveManager.saveSettings(this.settings);
      this._applySettings();
      this.audio.playClick();
    });

    document.getElementById("input-setting-volume").addEventListener("input", (e) => {
      this.audio.unlock();
      this.settings.volume = Number(e.target.value) / 100;
      this.saveManager.saveSettings(this.settings);
      this._applySettings();
    });

    document.getElementById("btn-setting-shake").addEventListener("click", () => {
      this.audio.unlock();
      this.audio.playClick();
      this.settings.screenShake = !this.settings.screenShake;
      this.saveManager.saveSettings(this.settings);
      this._applySettings();
    });

    document.getElementById("btn-setting-touch").addEventListener("click", () => {
      this.audio.unlock();
      this.audio.playClick();
      this.settings.touchControls = !this.settings.touchControls;
      this.saveManager.saveSettings(this.settings);
      this._applySettings();
    });

    document.getElementById("btn-clear-save").addEventListener("click", () => {
      this.audio.unlock();
      this.audio.playClick();
      this.saveManager.clear();
      this.ui.setContinueAvailable(false);
      this.ui.setMenuStatus("Saved expedition erased.");
    });

    document.getElementById("btn-instructions").addEventListener("click", () => {
      this.audio.unlock();
      this.audio.playClick();
      this.ui.setInstructionsVisible(true);
    });
    const closeInstructions = () => {
      this.audio.playClick();
      this.ui.setInstructionsVisible(false);
    };
    document.getElementById("btn-close-instructions").addEventListener("click", closeInstructions);
    document.getElementById("btn-instructions-done").addEventListener("click", closeInstructions);

    document.getElementById("btn-exit").addEventListener("click", () => {
      this.audio.unlock();
      this.audio.playClick();
      this.audio.stopAmbient();
      if (document.fullscreenElement && document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
      try {
        window.close();
      } catch {
        // Browsers block window.close() on user tabs; show atmospheric farewell screen
      }
      this.ui.setExitVisible(true);
    });

    document.getElementById("btn-exit-return").addEventListener("click", () => {
      this.audio.unlock();
      this.audio.playClick();
      this.ui.setExitVisible(false);
    });

    document.getElementById("btn-fullscreen").addEventListener("click", () => {
      this.audio.unlock();
      this.audio.playClick();
      const el = document.documentElement;
      if (!document.fullscreenElement && el.requestFullscreen) {
        el.requestFullscreen().catch(() => {});
        if (screen.orientation && screen.orientation.lock) {
          screen.orientation.lock("landscape").catch(() => {});
        }
      } else if (document.fullscreenElement && document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
    });

    document.getElementById("btn-hud-pause").addEventListener("click", () => {
      this.gameplayScene.togglePause();
    });
    document.getElementById("btn-hud-audio").addEventListener("click", () => this.toggleAudio());
    document.getElementById("btn-hud-inventory").addEventListener("click", () => {
      this.gameplayScene.openInventory();
    });

    document.getElementById("btn-resume").addEventListener("click", () => {
      this.gameplayScene.togglePause(false);
    });
    document.getElementById("btn-save-now").addEventListener("click", () => {
      this.gameplayScene.saveProgress();
      this.ui.toast("Progress saved.");
    });
    document.getElementById("btn-restart").addEventListener("click", () => {
      this.scenes.switchTo("gameplay", { continueSave: false });
    });
    document.getElementById("btn-quit-title").addEventListener("click", () => {
      this.scenes.switchTo("title");
    });

    document.getElementById("btn-close-inventory").addEventListener("click", () => {
      this.gameplayScene.closeInventory();
    });
    document.getElementById("btn-close-note").addEventListener("click", () => this.ui.hideNote());
    document.getElementById("btn-note-confirm").addEventListener("click", () => this.ui.hideNote());

    document.getElementById("btn-end-retry").addEventListener("click", () => {
      this.scenes.switchTo("gameplay", { continueSave: false });
    });
    document.getElementById("btn-end-title").addEventListener("click", () => {
      this.scenes.switchTo("title");
    });
  }

  _bindResizeEvents() {
    window.addEventListener("resize", () => this._handleResize());
    window.addEventListener("orientationchange", () => {
      setTimeout(() => this._handleResize(), 120);
    });
    if (window.visualViewport) {
      window.visualViewport.addEventListener("resize", () => this._handleResize());
    }
  }

  _handleResize() {
    const { viewWidth, viewHeight } = this.renderer.resize();
    this.camera.setViewport(viewWidth, viewHeight);
    this.scenes.onResize(viewWidth, viewHeight);
  }

  toggleAudio() {
    this.audio.unlock();
    this.settings.muted = this.audio.toggleMute();
    this.saveManager.saveSettings(this.settings);
    this._applySettings();
  }
}

window.addEventListener("DOMContentLoaded", () => {
  new HuntedLibraryApp();
});
