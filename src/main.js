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
import { initCapacitorBridge } from "./capacitor.js";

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
    this._modalSource = "title";

    this._applySettings();

    this.controls = new ControlsManager({
      joystickZone: document.getElementById("joystick-zone"),
      joystickBase: document.getElementById("joystick-base"),
      joystickKnob: document.getElementById("joystick-knob"),
      btnFlashlight: document.getElementById("btn-touch-flashlight"),
      btnHide: document.getElementById("btn-touch-hide"),
      btnSprint: document.getElementById("btn-touch-sprint"),
      btnInteract: document.getElementById("btn-touch-interact"),
      btnBag: document.getElementById("btn-touch-bag")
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
      onEndGame: (victory, message, stats = null) => {
        this._lastEndVictory = Boolean(victory);
        this.scenes.switchTo("title", { mode: "end", victory, message, stats });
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
        if (
          this.ui.isSettingsVisible() ||
          this.ui.isInstructionsVisible() ||
          this.ui.isExitVisible() ||
          this.ui.isLevelsVisible()
        ) {
          if (this.controls.consumePause()) {
            this._closeOverlayModals();
          }
          return;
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

    const firstGestureUnlock = () => {
      this.audio.unlock();
      if (this.scenes.currentName === "title") {
        this.audio.startMusic();
      }
    };
    window.addEventListener("pointerdown", firstGestureUnlock, { once: true });
    window.addEventListener("touchend", () => this.audio.unlock(), { passive: true });
    window.addEventListener("keydown", firstGestureUnlock, { once: true });

    const persistOnExit = () => {
      if (this.scenes.currentName === "gameplay") {
        this.gameplayScene.saveProgress();
      }
    };
    window.addEventListener("beforeunload", persistOnExit);
    window.addEventListener("pagehide", persistOnExit);
    document.addEventListener("visibilitychange", () => {
      if (document.hidden || document.visibilityState === "hidden") {
        persistOnExit();
        this.audio.suspendForBackground();
      } else {
        this.audio.resumeFromBackground();
      }
    });

    this.capacitor = initCapacitorBridge({
      onBackButton: () => this._handleBackAction(),
      onPauseLifecycle: () => {
        persistOnExit();
        this.audio.suspendForBackground();
      },
      onResumeLifecycle: () => {
        this.audio.resumeFromBackground();
      }
    });

    this._handleResize();
    this.scenes.switchTo("title");
    this.loop.start();
  }

  _preloadOptionalAssets() {
    this.assets.loadManifest(
      {
        images: [
          { key: "student", url: "assets/characters/student-sheet.png" },
          { key: "tileset", url: "assets/environments/gothic-tileset.png" },
          { key: "librarian", url: "assets/enemies/faceless-librarian-sheet.png" },
          { key: "crawler", url: "assets/enemies/crawler-sheet.png" },
          { key: "forgotten_student", url: "assets/enemies/forgotten-student-sheet.png" },
          { key: "archive_keeper", url: "assets/enemies/archive-keeper-sheet.png" }
        ],
        audio: [
          { key: "music_theme", url: "assets/music/cursed-library-theme.wav" },
          { key: "ambient_library", url: "assets/sounds/ambient-library.wav" },
          { key: "footstep", url: "assets/sounds/footstep.wav" },
          { key: "footstep_run", url: "assets/sounds/footstep-run.wav" },
          { key: "whispers", url: "assets/sounds/whispers.wav" },
          { key: "door_creak", url: "assets/sounds/door-creak.wav" },
          { key: "enemy_warning", url: "assets/sounds/enemy-warning.wav" },
          { key: "jump_scare", url: "assets/sounds/jump-scare.wav" },
          { key: "puzzle_solve", url: "assets/sounds/puzzle-solve.wav" },
          { key: "puzzle_fail", url: "assets/sounds/puzzle-fail.wav" }
        ]
      },
      this.audio
    );
  }

  _applySettings() {
    this.audio.setMuted(this.settings.muted);
    this.audio.setMasterVolume(this.settings.masterVolume);
    this.audio.setMusicVolume(this.settings.musicVolume);
    this.audio.setSfxVolume(this.settings.sfxVolume);
    this.audio.setAmbientVolume(this.settings.ambientVolume);
    this.camera.shakeEnabled = this.settings.screenShake;
    this.ui.setAudioLabel(this.settings.muted);
    this.ui.setTouchControlsVisible(this.settings.touchControls);

    const btnAudio = document.getElementById("btn-setting-audio");
    const masterSlider = document.getElementById("input-setting-master");
    const musicSlider = document.getElementById("input-setting-music");
    const sfxSlider = document.getElementById("input-setting-sfx");
    const ambientSlider = document.getElementById("input-setting-ambient");
    const labelMaster = document.getElementById("label-master-vol");
    const labelMusic = document.getElementById("label-music-vol");
    const labelSfx = document.getElementById("label-sfx-vol");
    const labelAmbient = document.getElementById("label-ambient-vol");
    const btnShake = document.getElementById("btn-setting-shake");
    const btnTouch = document.getElementById("btn-setting-touch");

    const masterPct = Math.round(this.settings.masterVolume * 100);
    const musicPct = Math.round(this.settings.musicVolume * 100);
    const sfxPct = Math.round(this.settings.sfxVolume * 100);
    const ambientPct = Math.round(this.settings.ambientVolume * 100);

    if (btnAudio) btnAudio.textContent = this.settings.muted ? "Muted" : "Unmuted";
    if (masterSlider) masterSlider.value = String(masterPct);
    if (musicSlider) musicSlider.value = String(musicPct);
    if (sfxSlider) sfxSlider.value = String(sfxPct);
    if (ambientSlider) ambientSlider.value = String(ambientPct);
    if (labelMaster) labelMaster.textContent = `${masterPct}%`;
    if (labelMusic) labelMusic.textContent = `${musicPct}%`;
    if (labelSfx) labelSfx.textContent = `${sfxPct}%`;
    if (labelAmbient) labelAmbient.textContent = `${ambientPct}%`;
    if (btnShake) btnShake.textContent = this.settings.screenShake ? "On" : "Off";
    if (btnTouch) btnTouch.textContent = this.settings.touchControls ? "Shown" : "Hidden";
  }

  _openSettings(source) {
    this._modalSource = source;
    if (source === "pause") this.ui.setPauseVisible(false);
    this._applySettings();
    this.ui.setSettingsVisible(true);
  }

  _openInstructions(source) {
    this._modalSource = source;
    if (source === "pause") this.ui.setPauseVisible(false);
    this.ui.setInstructionsVisible(true);
  }

  _closeOverlayModals() {
    this.ui.setSettingsVisible(false);
    this.ui.setInstructionsVisible(false);
    this.ui.setExitVisible(false);
    this.ui.setLevelsVisible(false);
    if (this._modalSource === "pause" && this.scenes.currentName === "gameplay") {
      this.ui.setPauseVisible(true);
    }
    this._modalSource = "title";
    this.controls.resetTransient();
  }

  _handleBackAction() {
    if (this.ui.isCinematicVisible()) {
      this.ui.skipCinematic();
      return;
    }
    if (
      this.ui.isSettingsVisible() ||
      this.ui.isInstructionsVisible() ||
      this.ui.isExitVisible() ||
      this.ui.isLevelsVisible()
    ) {
      this._closeOverlayModals();
      return;
    }
    if (this.scenes.currentName === "gameplay") {
      if (this.puzzles.isOpen()) {
        this.puzzles.close();
      } else if (this.ui.isNoteVisible()) {
        this.ui.hideNote();
      } else if (this.ui.isInventoryVisible()) {
        this.gameplayScene.closeInventory();
      } else if (this.ui.isObjectivesVisible()) {
        this.gameplayScene.closeObjectives();
      } else {
        this.gameplayScene.togglePause();
      }
      return;
    }
    if (this.ui.isEndVisible()) {
      this.scenes.switchTo("title");
      return;
    }
    if (this.capacitor?.exitApp) {
      this.capacitor.exitApp();
    }
  }

  _bindUIEvents() {
    document.getElementById("btn-new-game").addEventListener("click", () => {
      this.audio.unlock();
      this.audio.playClick();
      this.scenes.switchTo("gameplay", { continueSave: false, startFloorIndex: 0 });
    });

    document.getElementById("btn-levels").addEventListener("click", () => {
      this.audio.unlock();
      this.audio.playClick();
      const levels = this.gameplayScene.level.getLevelSummaries();
      const unlocked = this.saveManager.getUnlockedLevel();
      const cleared = this.saveManager.getClearedLevels();
      this.ui.renderLevelSelect(levels, unlocked, cleared, (floorIdx) => {
        this.audio.playClick();
        this.ui.setLevelsVisible(false);
        this.scenes.switchTo("gameplay", { continueSave: false, startFloorIndex: floorIdx });
      });
      this.ui.setLevelsVisible(true);
    });

    const closeLevels = () => {
      this.audio.playClick();
      this.ui.setLevelsVisible(false);
    };
    document.getElementById("btn-close-levels").addEventListener("click", closeLevels);
    document.getElementById("btn-levels-back").addEventListener("click", closeLevels);

    document.getElementById("btn-continue-game").addEventListener("click", () => {
      this.audio.unlock();
      this.audio.playClick();
      if (!this.saveManager.hasSave() && !this.saveManager.hasCheckpoint()) {
        this.ui.setMenuStatus("No cursed expedition saved yet. Choose Start Game.");
        return;
      }
      this.scenes.switchTo("gameplay", { continueSave: true });
    });

    document.getElementById("btn-settings").addEventListener("click", () => {
      this.audio.unlock();
      this.audio.playClick();
      this._openSettings("title");
    });
    document.getElementById("btn-pause-settings").addEventListener("click", () => {
      this.audio.unlock();
      this.audio.playClick();
      this._openSettings("pause");
    });

    const closeSettings = () => {
      this.audio.playClick();
      this._closeOverlayModals();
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

    document.getElementById("input-setting-master").addEventListener("input", (e) => {
      this.audio.unlock();
      this.settings.masterVolume = Number(e.target.value) / 100;
      this.saveManager.saveSettings(this.settings);
      this._applySettings();
    });

    document.getElementById("input-setting-music").addEventListener("input", (e) => {
      this.audio.unlock();
      this.settings.musicVolume = Number(e.target.value) / 100;
      this.saveManager.saveSettings(this.settings);
      this._applySettings();
    });

    document.getElementById("input-setting-sfx").addEventListener("input", (e) => {
      this.audio.unlock();
      this.settings.sfxVolume = Number(e.target.value) / 100;
      this.saveManager.saveSettings(this.settings);
      this._applySettings();
    });

    document.getElementById("input-setting-ambient").addEventListener("input", (e) => {
      this.audio.unlock();
      this.settings.ambientVolume = Number(e.target.value) / 100;
      this.saveManager.saveSettings(this.settings);
      this._applySettings();
    });

    document.getElementById("input-setting-sfx").addEventListener("change", () => {
      this.audio.unlock();
      this.audio.playClick();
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
      if (this.scenes.currentName === "gameplay") {
        this.ui.toast("Saved expedition erased.");
      }
    });

    document.getElementById("btn-instructions").addEventListener("click", () => {
      this.audio.unlock();
      this.audio.playClick();
      this._openInstructions("title");
    });
    document.getElementById("btn-pause-instructions").addEventListener("click", () => {
      this.audio.unlock();
      this.audio.playClick();
      this._openInstructions("pause");
    });

    const closeInstructions = () => {
      this.audio.playClick();
      this._closeOverlayModals();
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
      if (this.capacitor?.exitApp?.()) {
        return;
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
    document.getElementById("btn-hud-objectives").addEventListener("click", () => {
      this.audio.unlock();
      this.audio.playClick();
      this.gameplayScene.openObjectives();
    });
    document.getElementById("btn-close-objectives").addEventListener("click", () => {
      this.gameplayScene.closeObjectives();
    });
    document.getElementById("btn-objectives-done").addEventListener("click", () => {
      this.gameplayScene.closeObjectives();
    });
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
    document.getElementById("btn-load-checkpoint").addEventListener("click", () => {
      if (!this.saveManager.hasCheckpoint()) {
        this.ui.toast("No checkpoint saved yet.");
        return;
      }
      this.gameplayScene.togglePause(false);
      this.scenes.switchTo("gameplay", { loadCheckpoint: true });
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
      if (!this._lastEndVictory && this.saveManager.hasCheckpoint()) {
        this.scenes.switchTo("gameplay", { loadCheckpoint: true });
      } else {
        this.scenes.switchTo("gameplay", { continueSave: false, startFloorIndex: 0 });
      }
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
