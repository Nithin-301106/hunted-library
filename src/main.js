import { SaveManager } from "./save.js";
import { AudioEngine } from "./audio.js";
import { InventorySystem } from "./inventory.js";
import { PuzzleSystem } from "./puzzles.js";
import { ControlsManager } from "./controls.js";
import { LevelManager, TILE_SIZE } from "./levels.js";
import { Player } from "./player.js";
import { Ghost, GHOST_STATE } from "./ghost.js";
import { UIManager } from "./ui.js";

const GAME_MODE = {
  TITLE: "TITLE",
  PLAYING: "PLAYING",
  PAUSED: "PAUSED",
  MODAL: "MODAL",
  ENDED: "ENDED"
};

class HuntedLibraryGame {
  constructor() {
    this.canvas = document.getElementById("game-canvas");
    this.ctx = this.canvas.getContext("2d");

    // Offscreen darkness mask canvas for crisp flashlight cone & sconce lighting
    this.lightCanvas = document.createElement("canvas");
    this.lightCtx = this.lightCanvas.getContext("2d");

    this.viewWidth = 960;
    this.viewHeight = 540;
    this.dpr = 1;
    this.camera = { x: 0, y: 0 };

    this.saveManager = new SaveManager();
    this.audio = new AudioEngine();
    this.inventory = new InventorySystem();
    this.level = new LevelManager();
    this.player = new Player();
    this.ghost = new Ghost();
    this.ui = new UIManager();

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

    this.mode = GAME_MODE.TITLE;
    this.lastTime = 0;
    this.elapsed = 0;
    this.ghostDistance = 999;

    this._bindMenuEvents();
    this._handleResize();
    window.addEventListener("resize", () => this._handleResize());
    window.addEventListener("orientationchange", () => {
      setTimeout(() => this._handleResize(), 120);
    });
    if (window.visualViewport) {
      window.visualViewport.addEventListener("resize", () => this._handleResize());
    }

    this.ui.setContinueVisible(this.saveManager.hasSave());
    this.ui.showTitle();

    requestAnimationFrame((ts) => this._loop(ts));
  }

  _bindMenuEvents() {
    document.getElementById("btn-new-game").addEventListener("click", () => {
      this.audio.unlock();
      this.startNewGame();
    });

    document.getElementById("btn-continue-game").addEventListener("click", () => {
      this.audio.unlock();
      this.continueSavedGame();
    });

    document.getElementById("btn-fullscreen").addEventListener("click", () => {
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

    document.getElementById("btn-hud-pause").addEventListener("click", () => this.togglePause());
    document.getElementById("btn-hud-audio").addEventListener("click", () => this.toggleAudio());
    document.getElementById("btn-hud-inventory").addEventListener("click", () => this.openInventory());

    document.getElementById("btn-resume").addEventListener("click", () => this.togglePause(false));
    document.getElementById("btn-save-now").addEventListener("click", () => {
      this.saveProgress();
      this.ui.toast("Progress saved.");
    });
    document.getElementById("btn-restart").addEventListener("click", () => this.startNewGame());
    document.getElementById("btn-quit-title").addEventListener("click", () => {
      this.audio.stopAmbient();
      this.mode = GAME_MODE.TITLE;
      this.ui.setContinueVisible(this.saveManager.hasSave());
      this.ui.showTitle();
    });

    document.getElementById("btn-close-inventory").addEventListener("click", () => this.closeInventory());
    document.getElementById("btn-close-note").addEventListener("click", () => this.ui.hideNote());
    document.getElementById("btn-note-confirm").addEventListener("click", () => this.ui.hideNote());

    document.getElementById("btn-end-retry").addEventListener("click", () => this.startNewGame());
    document.getElementById("btn-end-title").addEventListener("click", () => {
      this.mode = GAME_MODE.TITLE;
      this.ui.setContinueVisible(this.saveManager.hasSave());
      this.ui.showTitle();
    });
  }

  _handleResize() {
    const shell = document.getElementById("game-shell");
    const rect = shell.getBoundingClientRect();
    const cssW = Math.max(320, rect.width);
    const cssH = Math.max(200, rect.height);
    const aspect = cssW / cssH;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    // Keep consistent vertical world scale (540) while adapting width to any Android aspect ratio
    this.viewHeight = 540;
    this.viewWidth = Math.max(480, Math.round(this.viewHeight * aspect));
    this.dpr = dpr;

    this.canvas.width = Math.round(this.viewWidth * dpr);
    this.canvas.height = Math.round(this.viewHeight * dpr);
    this.lightCanvas.width = this.viewWidth;
    this.lightCanvas.height = this.viewHeight;
  }

  startNewGame() {
    this.inventory.clear();
    this.player.resetStats();
    this._loadFloor(0);
    this.mode = GAME_MODE.PLAYING;
    this.controls.resetTransient();
    this.ui.showHUD();
    this.audio.startAmbient();
    this.ui.toast("Find the 3 Torn Pages to crack the Archive Lock.");
  }

  continueSavedGame() {
    const data = this.saveManager.load();
    if (!data) {
      this.startNewGame();
      return;
    }

    this.inventory.deserialize(data.inventory);
    this.level.loadFloor(data.level?.floorIndex || 0, data.level);
    this.player.resetStats();
    this.player.deserialize(data.player);
    this.ghost.configure(this.level);

    this.mode = GAME_MODE.PLAYING;
    this.controls.resetTransient();
    this.ui.showHUD();
    this.audio.startAmbient();
    this.ui.toast("Loaded saved expedition.");
  }

  _loadFloor(index) {
    this.level.loadFloor(index);
    const spawn = this.level.tileToWorld(
      this.level.currentDef.playerSpawn.col,
      this.level.currentDef.playerSpawn.row
    );
    this.player.setPosition(spawn.x, spawn.y);
    this.player.angle = 0;
    this.ghost.configure(this.level);
    this.saveProgress();
  }

  saveProgress() {
    this.saveManager.save({
      player: this.player.serialize(),
      level: this.level.serialize(),
      inventory: this.inventory.serialize()
    });
  }

  toggleAudio() {
    this.audio.unlock();
    const muted = this.audio.toggleMute();
    this.ui.setAudioLabel(muted);
  }

  togglePause(force = null) {
    if (this.mode !== GAME_MODE.PLAYING && this.mode !== GAME_MODE.PAUSED) return;
    const nextPaused = force !== null ? force : this.mode === GAME_MODE.PLAYING;
    this.mode = nextPaused ? GAME_MODE.PAUSED : GAME_MODE.PLAYING;
    this.ui.setPauseVisible(nextPaused);
    this.controls.resetTransient();
  }

  openInventory() {
    if (this.mode !== GAME_MODE.PLAYING) return;
    this.mode = GAME_MODE.MODAL;
    this.ui.renderInventory(this.inventory, (itemId) => this._useInventoryItem(itemId));
    this.ui.setInventoryVisible(true);
  }

  closeInventory() {
    if (this.mode !== GAME_MODE.MODAL) return;
    this.ui.setInventoryVisible(false);
    this.mode = GAME_MODE.PLAYING;
    this.controls.resetTransient();
  }

  _useInventoryItem(itemId) {
    if (itemId === "battery_cell" && this.inventory.hasItem("battery_cell")) {
      if (this.player.battery >= 99) {
        this.ui.toast("Flashlight battery is already full.");
        return;
      }
      this.inventory.removeItem("battery_cell", 1);
      this.player.rechargeBattery(45);
      this.audio.playPickup();
      this.ui.toast("Replaced battery cell (+45% BAT).");
    }
  }

  _findNearbyInteractable() {
    const interactDist = 42;

    for (const item of this.level.items) {
      if (!item.collected && Math.hypot(item.x - this.player.x, item.y - this.player.y) <= interactDist) {
        return { type: "item", target: item, label: `Pick up ${item.name}` };
      }
    }

    for (const note of this.level.notes) {
      if (Math.hypot(note.x - this.player.x, note.y - this.player.y) <= interactDist) {
        return { type: "note", target: note, label: `Read ${note.title}` };
      }
    }

    const doorPos = this.level.getDoorWorldPos();
    if (Math.hypot(doorPos.x - this.player.x, doorPos.y - this.player.y) <= TILE_SIZE * 1.2) {
      if (!this.level.doorUnlocked) {
        return { type: "puzzle", label: `Unlock ${this.level.currentDef.door.label}` };
      }
      return { type: "exit", label: `Enter ${this.level.floorIndex === 0 ? "Floor 2" : "Courtyard"}` };
    }

    if (this.level.isInsideAlcove(this.player.x, this.player.y) && this.player.flashlightOn) {
      return { type: "alcove", label: "Turn off Flashlight (F / LIGHT) to hide" };
    }

    return null;
  }

  _handleInteract(interactable) {
    if (!interactable) return;

    if (interactable.type === "item") {
      const item = interactable.target;
      item.collected = true;
      this.inventory.addItem(item.id, 1);
      this.audio.playPickup();
      this.ui.toast(`Collected ${item.name}`);
      this.saveProgress();
    } else if (interactable.type === "note") {
      const note = interactable.target;
      note.read = true;
      this.audio.playPage();
      this.mode = GAME_MODE.MODAL;
      this.ui.showNote(note.title, note.body, () => {
        this.mode = GAME_MODE.PLAYING;
        this.controls.resetTransient();
      });
    } else if (interactable.type === "puzzle") {
      this.mode = GAME_MODE.MODAL;
      this.puzzles.open(
        this.level.currentDef.puzzle,
        () => {
          this.level.unlockDoor();
          this.audio.playDoorUnlock();
          this.mode = GAME_MODE.PLAYING;
          this.controls.resetTransient();
          this.saveProgress();
          this.ui.toast(`${this.level.currentDef.door.label} unlocked!`);
        },
        () => {
          this.mode = GAME_MODE.PLAYING;
          this.controls.resetTransient();
        }
      );
    } else if (interactable.type === "exit") {
      if (this.level.floorIndex + 1 < this.level.getFloorCount()) {
        this.audio.playDoorUnlock();
        this._loadFloor(this.level.floorIndex + 1);
        this.ui.toast("Descended to Floor 2 — Forbidden Archives.");
      } else {
        this.audio.stopAmbient();
        this.audio.playVictory();
        this.saveManager.clear();
        this.mode = GAME_MODE.ENDED;
        this.ui.showEndScreen(
          true,
          "You shattered the Forbidden Seal and stepped out into the cold midnight air. The Pale Librarian remains locked behind the iron gate."
        );
      }
    } else if (interactable.type === "alcove") {
      this.player.flashlightOn = false;
      this.audio.playClick();
    }
  }

  _update(dt, nowMs) {
    if (this.controls.consumeMute()) {
      this.toggleAudio();
    }

    if (this.controls.consumePause()) {
      if (this.puzzles.isOpen()) {
        this.puzzles.close();
      } else if (this.mode === GAME_MODE.MODAL) {
        this.closeInventory();
        this.ui.hideNote();
      } else {
        this.togglePause();
      }
      return;
    }

    if (this.controls.consumeInventory()) {
      if (this.mode === GAME_MODE.PLAYING) {
        this.openInventory();
      } else if (this.mode === GAME_MODE.MODAL && !this.puzzles.isOpen()) {
        this.closeInventory();
      }
      return;
    }

    if (this.mode !== GAME_MODE.PLAYING) return;

    this.player.update(dt, this.controls, this.level, this.audio, this.ghostDistance);
    const ghostResult = this.ghost.update(dt, this.player, this.level, this.audio);
    this.ghostDistance = ghostResult.distance;

    if (ghostResult.stateChanged === GHOST_STATE.CHASE) {
      this.ui.toast("She sees you! Break sight or hide in an alcove!");
    }

    if (ghostResult.caughtPlayer) {
      const hit = this.player.takeDamage(35);
      if (hit) {
        this.audio.playHurt();
        if (this.player.health <= 0) {
          this.audio.stopAmbient();
          this.mode = GAME_MODE.ENDED;
          this.ui.showEndScreen(
            false,
            "The Pale Librarian silenced your footsteps among the endless shelves."
          );
          return;
        }
      }
    }

    // Heartbeat audio intensity
    if (!this.player.isHiding && this.ghostDistance < 240) {
      const intensity = Math.max(0, 1 - this.ghostDistance / 240);
      this.audio.updateHeartbeat(intensity, nowMs);
    }

    const nearby = this._findNearbyInteractable();
    if (this.controls.consumeInteract() && nearby) {
      this._handleInteract(nearby);
    }

    // Smooth camera follow clamped to level bounds
    const worldW = this.level.getWorldWidth();
    const worldH = this.level.getWorldHeight();
    const targetCamX = this.player.x - this.viewWidth / 2;
    const targetCamY = this.player.y - this.viewHeight / 2;

    this.camera.x = worldW <= this.viewWidth
      ? -(this.viewWidth - worldW) / 2
      : Math.max(0, Math.min(targetCamX, worldW - this.viewWidth));
    this.camera.y = worldH <= this.viewHeight
      ? -(this.viewHeight - worldH) / 2
      : Math.max(0, Math.min(targetCamY, worldH - this.viewHeight));

    this.ui.updateHUD(
      this.player,
      this.level,
      this.inventory,
      this.ghostDistance,
      nearby ? nearby.label : null
    );
  }

  _render() {
    const ctx = this.ctx;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.fillStyle = "#050408";
    ctx.fillRect(0, 0, this.viewWidth, this.viewHeight);

    if (this.mode === GAME_MODE.TITLE) return;

    ctx.save();
    ctx.translate(-this.camera.x, -this.camera.y);

    this.level.render(ctx, this.elapsed);
    this.player.render(ctx, this.elapsed);

    const ghostVisible =
      this.ghostDistance < 120 ||
      this.level.hasLineOfSight(this.player.x, this.player.y, this.ghost.x, this.ghost.y);
    this.ghost.render(ctx, this.elapsed, ghostVisible);

    ctx.restore();

    this._renderDarknessAndLights();
  }

  _renderDarknessAndLights() {
    const lctx = this.lightCtx;
    lctx.globalCompositeOperation = "source-over";
    lctx.clearRect(0, 0, this.viewWidth, this.viewHeight);

    // Deep pitch-black horror darkness (slightly darker if sanity drops)
    const darknessAlpha = 0.93 + (1 - this.player.sanity / 100) * 0.05;
    lctx.fillStyle = `rgba(4, 3, 9, ${Math.min(0.98, darknessAlpha)})`;
    lctx.fillRect(0, 0, this.viewWidth, this.viewHeight);

    lctx.globalCompositeOperation = "destination-out";

    const px = this.player.x - this.camera.x;
    const py = this.player.y - this.camera.y;

    // Close ambient aura around player
    const auraRadius = this.player.isHiding ? 44 : 68;
    const aura = lctx.createRadialGradient(px, py, 8, px, py, auraRadius);
    aura.addColorStop(0, "rgba(0,0,0,0.92)");
    aura.addColorStop(1, "rgba(0,0,0,0)");
    lctx.fillStyle = aura;
    lctx.beginPath();
    lctx.arc(px, py, auraRadius, 0, Math.PI * 2);
    lctx.fill();

    // Raycasted Flashlight Cone
    if (this.player.flashlightOn && this.player.battery > 0) {
      const maxBeam = 265;
      const spread = 0.44;
      const rays = 26;
      lctx.save();
      lctx.beginPath();
      lctx.moveTo(px, py);
      for (let i = 0; i <= rays; i++) {
        const a = this.player.angle - spread + (spread * 2 * i) / rays;
        const hit = this.level.raycast(this.player.x, this.player.y, a, maxBeam);
        lctx.lineTo(hit.x - this.camera.x, hit.y - this.camera.y);
      }
      lctx.closePath();

      const beamGrad = lctx.createRadialGradient(px, py, 10, px, py, maxBeam);
      beamGrad.addColorStop(0, "rgba(0,0,0,0.98)");
      beamGrad.addColorStop(0.65, "rgba(0,0,0,0.72)");
      beamGrad.addColorStop(1, "rgba(0,0,0,0)");
      lctx.fillStyle = beamGrad;
      lctx.fill();
      lctx.restore();
    }

    // Flickering wall sconces
    for (const s of this.level.sconces) {
      const sx = s.x - this.camera.x;
      const sy = s.y - this.camera.y;
      const r = 92 + Math.sin(this.elapsed * 6 + s.x) * 6;
      const grad = lctx.createRadialGradient(sx, sy, 6, sx, sy, r);
      grad.addColorStop(0, "rgba(0,0,0,0.88)");
      grad.addColorStop(1, "rgba(0,0,0,0)");
      lctx.fillStyle = grad;
      lctx.beginPath();
      lctx.arc(sx, sy, r, 0, Math.PI * 2);
      lctx.fill();
    }

    this.ctx.drawImage(this.lightCanvas, 0, 0, this.viewWidth, this.viewHeight);
  }

  _loop(timestamp) {
    const dt = Math.min(0.05, (timestamp - (this.lastTime || timestamp)) / 1000);
    this.lastTime = timestamp;
    if (this.mode === GAME_MODE.PLAYING) {
      this.elapsed += dt;
    }

    this._update(dt, timestamp);
    this._render();
    requestAnimationFrame((ts) => this._loop(ts));
  }
}

window.addEventListener("DOMContentLoaded", () => {
  new HuntedLibraryGame();
});
