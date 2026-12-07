import { LevelManager, TILE_SIZE } from "../levels.js";
import { Player } from "../player.js";
import { Ghost, GHOST_STATE } from "../ghost.js";
import { InventorySystem, ITEM_CATALOG, TOTAL_ANCIENT_BOOKS } from "../inventory.js";
import { ObjectiveSystem } from "../objectives.js";
import { AtmosphereFX } from "../engine/AtmosphereFX.js";
import { SanityFX } from "../engine/SanityFX.js";

const PLAY_STATE = {
  RUNNING: "RUNNING",
  PAUSED: "PAUSED",
  MODAL: "MODAL"
};

/**
 * Core Gameplay Scene coordinating delta-time movement, Ghost AI,
 * Camera2D follow/shake, puzzles, saves, and layered Canvas rendering.
 */
export class GameplayScene {
  constructor({
    camera,
    renderer,
    assets,
    controls,
    audio,
    ui,
    puzzles,
    saveManager,
    onEndGame,
    onQuitToTitle
  }) {
    this.camera = camera;
    this.renderer = renderer;
    this.assets = assets;
    this.controls = controls;
    this.audio = audio;
    this.ui = ui;
    this.puzzles = puzzles;
    this.saveManager = saveManager;
    this.onEndGame = onEndGame;
    this.onQuitToTitle = onQuitToTitle;

    this.level = new LevelManager();
    this.player = new Player();
    this.enemies = [new Ghost("librarian")];
    this.ghost = this.enemies[0];
    this.inventory = new InventorySystem();
    this.objectives = new ObjectiveSystem(this.saveManager.loadSavedObjectives());
    this.atmosphere = new AtmosphereFX();
    this.sanityFX = new SanityFX();
    this.openedSecretKeys = new Set();

    this.playState = PLAY_STATE.RUNNING;
    this.ghostDistance = 999;
    this.sceneTime = 0;
    this.lightMultiplier = 1;
    this.lastSanityToastTime = -30;
    this.autoSaveTimer = 0;
  }

  _configureEnemies() {
    const def = this.level.currentDef;
    const defs = Array.isArray(def.enemies) && def.enemies.length > 0
      ? def.enemies
      : [{
          type: "librarian",
          spawn: def.ghostSpawn,
          waypoints: def.ghostWaypoints,
          speed: def.ghostSpeed
        }];
    this.enemies = defs.map((enemyDef) => {
      const enemy = new Ghost(enemyDef.type || "librarian");
      enemy.configureFromDef(this.level, enemyDef);
      return enemy;
    });
    this.ghost = this.enemies[0] || null;
  }

  _recordObjective(metric, value = 1, setMax = false) {
    const completed = this.objectives.recordEvent(metric, value, {
      setMax,
      onComplete: (obj) => {
        const rw = obj.reward || {};
        if (rw.health) this.player.health = Math.min(100, this.player.health + rw.health);
        if (rw.sanity) this.player.sanity = Math.min(100, this.player.sanity + rw.sanity);
        if (rw.battery) this.player.rechargeBattery(rw.battery);
        if (rw.stamina) this.player.stamina = Math.min(100, this.player.stamina + rw.stamina);
        if (rw.itemId) {
          this.inventory.addItem(rw.itemId, 1);
          this.ui.triggerCollectionAnimation();
        }
        this.saveManager.saveCompletedObjectiveIds(Array.from(this.objectives.lifetimeIds));
        this.ui.triggerObjectiveCompleteAnimation();
        this.ui.toast(`Objective Complete: ${obj.title} (${rw.label || "Progress"})`);
      }
    });
    if (completed.length > 0) {
      this.saveProgress();
    }
    return completed;
  }

  enter(params = {}) {
    this.playState = PLAY_STATE.RUNNING;
    this.ghostDistance = 999;
    this.sceneTime = 0;

    if (params.loadCheckpoint) {
      const cp = this.saveManager.loadCheckpoint();
      if (cp) {
        this.inventory.deserialize(cp.inventory);
        this.objectives.deserialize(cp.objectives, this.saveManager.loadSavedObjectives());
        this.level.loadFloor(cp.level?.floorIndex || 0, cp.level);
        this.player.resetStats();
        this.player.deserialize(cp.player);
        this.player.health = Math.max(85, this.player.health);
        this.player.sanity = Math.max(60, this.player.sanity);
        this.player.battery = Math.max(55, this.player.battery);
        this.player.isHiding = false;
        this.player.hidingSpot = null;
        this.openedSecretKeys = new Set(cp.openedSecretKeys || []);
        this._configureEnemies();
        if (this.level.doorUnlocked && this.level.floorIndex === this.level.getFloorCount() - 1) {
          const boss = this.enemies.find((e) => e.isBoss);
          if (boss) boss.setBossEnraged();
        }
        this.saveProgress();
        this.ui.toast(`Restored Checkpoint: ${cp.checkpointLabel || this.level.currentDef.name}`);
      } else {
        this._startFresh(params.startFloorIndex || 0);
      }
    } else if (params.continueSave) {
      const data = this.saveManager.load() || this.saveManager.loadCheckpoint();
      if (data) {
        this.inventory.deserialize(data.inventory);
        this.objectives.deserialize(data.objectives, this.saveManager.loadSavedObjectives());
        this.level.loadFloor(data.level?.floorIndex || 0, data.level);
        this.player.resetStats();
        this.player.deserialize(data.player);
        this.openedSecretKeys = new Set(data.openedSecretKeys || []);
        this._configureEnemies();
        if (this.level.doorUnlocked && this.level.floorIndex === this.level.getFloorCount() - 1) {
          const boss = this.enemies.find((e) => e.isBoss);
          if (boss) boss.setBossEnraged();
        }
        this.ui.toast("Loaded saved expedition.");
      } else {
        this._startFresh(params.startFloorIndex || 0);
      }
    } else {
      this._startFresh(params.startFloorIndex || 0);
    }
    this.autoSaveTimer = 0;

    this.renderer.invalidateStaticCache();
    this.atmosphere.configureWorld(this.level.getWorldWidth(), this.level.getWorldHeight());
    this.sanityFX.reset();
    this.camera.snapTo(
      this.player.x,
      this.player.y,
      this.level.getWorldWidth(),
      this.level.getWorldHeight()
    );
    this.controls.resetTransient();
    this.ui.showHUD();
    this.audio.startMusic();
    this.audio.startAmbient();
  }

  exit() {
    this.audio.stopMusic();
    this.audio.stopAmbient();
    this.ui.setPauseVisible(false);
    this.ui.setInventoryVisible(false);
    this.ui.setObjectivesVisible(false);
    this.ui.hideNote();
    if (this.puzzles.isOpen()) {
      this.puzzles.close(true);
    }
  }

  _startFresh(startFloor = 0) {
    this.inventory.clear();
    this.objectives.clearRun();
    this.objectives.lifetimeIds = new Set(this.saveManager.loadSavedObjectives());
    this.openedSecretKeys.clear();
    this.player.resetStats();
    const maxUnlocked = this.saveManager.getUnlockedLevel();
    const safeStart = Math.max(0, Math.min(startFloor, maxUnlocked, this.level.getFloorCount() - 1));
    this._loadFloor(safeStart);
    this.ui.toast(`${this.level.currentDef.name}: ${this.level.currentDef.objective}`);
  }

  _loadFloor(index) {
    this.level.loadFloor(index);
    this.openedSecretKeys.clear();
    this.renderer.invalidateStaticCache();
    this.atmosphere.configureWorld(this.level.getWorldWidth(), this.level.getWorldHeight());
    this.sanityFX.reset();
    const spawn = this.level.tileToWorld(
      this.level.currentDef.playerSpawn.col,
      this.level.currentDef.playerSpawn.row
    );
    this.player.setPosition(spawn.x, spawn.y);
    this.player.angle = 0;
    this.player.facing = "right";
    this._configureEnemies();
    this.camera.snapTo(
      this.player.x,
      this.player.y,
      this.level.getWorldWidth(),
      this.level.getWorldHeight()
    );
    this.saveCheckpoint(`Entered ${this.level.currentDef.name}`);
  }

  _buildSaveSnapshot(checkpointLabel = null) {
    return {
      floorName: this.level.currentDef?.name || `Level ${this.level.floorIndex + 1}`,
      checkpointLabel: checkpointLabel || this.level.currentDef?.name || "",
      player: this.player.serialize(),
      level: this.level.serialize(),
      inventory: this.inventory.serialize(),
      objectives: this.objectives.serialize(),
      openedSecretKeys: Array.from(this.openedSecretKeys)
    };
  }

  saveProgress() {
    this.saveManager.save(this._buildSaveSnapshot());
  }

  saveCheckpoint(label = null) {
    const snap = this._buildSaveSnapshot(label);
    this.saveManager.save(snap);
    this.saveManager.saveCheckpoint(snap);
  }

  openObjectives(floorIndex = this.level.floorIndex) {
    if (this.playState !== PLAY_STATE.RUNNING) return;
    this.playState = PLAY_STATE.MODAL;
    this.ui.renderObjectivesModal(this.objectives, this.level, floorIndex);
    this.ui.setObjectivesVisible(true);
  }

  closeObjectives() {
    if (this.playState !== PLAY_STATE.MODAL) return;
    this.ui.setObjectivesVisible(false);
    this.playState = PLAY_STATE.RUNNING;
    this.controls.resetTransient();
  }

  togglePause(force = null) {
    if (this.playState === PLAY_STATE.MODAL) return;
    const nextPaused = force !== null ? force : this.playState === PLAY_STATE.RUNNING;
    if (nextPaused) {
      this.saveProgress();
    }
    this.playState = nextPaused ? PLAY_STATE.PAUSED : PLAY_STATE.RUNNING;
    this.ui.setPauseVisible(nextPaused);
    this.controls.resetTransient();
  }

  openInventory() {
    if (this.playState !== PLAY_STATE.RUNNING) return;
    this.playState = PLAY_STATE.MODAL;
    this.ui.renderInventory(
      this.inventory,
      (itemId) => this._useInventoryItem(itemId),
      (itemId) => this._dropInventoryItem(itemId),
      (itemId) => this._inspectInventoryItem(itemId)
    );
    this.ui.setInventoryVisible(true);
  }

  _inspectInventoryItem(itemId) {
    const def = ITEM_CATALOG[itemId];
    if (!def) return;
    this.audio.playPage();
    this.ui.setInventoryVisible(false);
    this.ui.showNote(def.name, def.inspectText || def.description, () => {
      if (this.playState === PLAY_STATE.MODAL) {
        this.ui.renderInventory(
          this.inventory,
          (id) => this._useInventoryItem(id),
          (id) => this._dropInventoryItem(id),
          (id) => this._inspectInventoryItem(id)
        );
        this.ui.setInventoryVisible(true);
      } else {
        this.controls.resetTransient();
      }
    });
  }

  _openExitPuzzle() {
    const req = this.level.checkExitRequirements(this.inventory);
    if (!req.ready) {
      this.audio.playPuzzleFail();
      this.playState = PLAY_STATE.RUNNING;
      this.controls.resetTransient();
      this.ui.toast(`Exit sealed — first: ${req.missing.join(" & ")}`);
      return;
    }

    this.ui.clearCanvasDistortion();
    this.playState = PLAY_STATE.MODAL;
    this.puzzles.open(
      this.level.currentDef.puzzle,
      () => {
        this.level.unlockDoor();
        this.saveManager.markPuzzleCompleted(this.level.currentDef.puzzle.id);
        this.renderer.invalidateStaticCache();
        this.audio.playDoorUnlock();
        this.playState = PLAY_STATE.RUNNING;
        this.controls.resetTransient();
        this.saveCheckpoint(`Unlocked ${this.level.currentDef.door.label}`);

        if (this.level.floorIndex === this.level.getFloorCount() - 1) {
          const boss = this.enemies.find((e) => e.isBoss);
          if (boss) boss.setBossEnraged();
          this.audio.playEnemyWarning("keeper");
          this.audio.playJumpScare();
          this.camera.shake(6.5, 0.4);
          this.ui.toast("ARCHIVE KEEPER UNLEASHED! Sprint for the Exit Gate—or bind him at the Sanctuary Brazier!");
        } else {
          this.ui.toast(`${this.level.currentDef.door.label} unlocked! Checkpoint saved.`);
        }
      },
      () => {
        this.playState = PLAY_STATE.RUNNING;
        this.controls.resetTransient();
      }
    );
  }

  closeInventory() {
    if (this.playState !== PLAY_STATE.MODAL) return;
    this.inventory.clearRecentlyCollected();
    this.ui.setInventoryVisible(false);
    this.ui.setObjectivesVisible(false);
    this.playState = PLAY_STATE.RUNNING;
    this.controls.resetTransient();
  }

  emitNoise(x, y, radius, label = "suspicious sound", color = "224, 152, 86") {
    this.level.addSoundRipple(x, y, Math.min(135, radius * 0.4), color);
    const listeners = [];
    for (const enemy of this.enemies) {
      if (enemy.hearSound({ x, y, radius, label }, this.level)) {
        listeners.push(enemy);
      }
    }
    if (listeners.length === 1) {
      this.ui.toast(`${listeners[0].name} heard the ${label} and is investigating!`);
    } else if (listeners.length > 1) {
      this.ui.toast(`Multiple horrors heard the ${label} and converged!`);
    }
    if (listeners.length > 0 && label.includes("Brass Bell") && this.level.floorIndex === 1) {
      this._recordObjective("l2_bell_lure", 1, true);
    }
    return listeners.length > 0;
  }

  _useInventoryItem(itemId) {
    if (!this.inventory.hasItem(itemId)) return;
    const def = ITEM_CATALOG[itemId];
    if (!def) return;

    if (itemId === "battery_cell") {
      if (this.player.battery >= 99) {
        this.ui.toast("Flashlight battery is already full.");
        return;
      }
      this.inventory.removeItem("battery_cell", 1);
      this.player.rechargeBattery(45);
      this.audio.playPickup();
      this.ui.toast("Inserted Battery Cell (+45% BAT).");
      this.saveProgress();
      return;
    }

    if (itemId === "lavender_salts") {
      if (this.player.sanity >= 99) {
        this.ui.toast("Your mind is already steady.");
        return;
      }
      this.inventory.removeItem("lavender_salts", 1);
      this.player.sanity = Math.min(100, this.player.sanity + 22);
      this.audio.playPickup();
      this.ui.toast("Inhaled Lavender Salts (+22% SAN).");
      if (this.level.floorIndex === 3) {
        this._recordObjective("l4_used_salts", 1, true);
      }
      this.saveProgress();
      return;
    }

    if (def.category === "key") {
      const lockedDoor = this.level.findNearbyLockedDoor(this.player.x, this.player.y, 62);
      if (lockedDoor && lockedDoor.keyId === itemId) {
        this.inventory.removeItem(itemId, 1);
        this.level.unlockInteriorDoor(lockedDoor.col, lockedDoor.row);
        this.renderer.invalidateStaticCache();
        this.audio.playDoorUnlock();
        this.closeInventory();
        this.ui.toast(`Unlocked ${lockedDoor.label} with ${def.name}!`);
        this._recordObjective(`unlocked_door_${this.level.floorIndex + 1}`, 1, true);
        this.saveProgress();
      } else if (lockedDoor) {
        const needed = ITEM_CATALOG[lockedDoor.keyId]?.name || "matching key";
        this.audio.playClick();
        this.ui.toast(`Wrong key — ${lockedDoor.label} needs ${needed}.`);
      } else {
        this.audio.playClick();
        this.ui.toast(`Stand beside a locked door to use ${def.name}.`);
      }
      return;
    }

    if (itemId === "brass_bell") {
      this.audio.playObjectDrop();
      this.closeInventory();
      this.ui.toast("You rang the Brass Bell — sharp echo resounded!");
      this.emitNoise(this.player.x, this.player.y, 360, "ringing of the Library Brass Bell", "240, 190, 92");
      return;
    }

    if (def.category === "book") {
      if (this.inventory.markBookStudied(itemId)) {
        const bonus = def.sanityBonus || 18;
        this.player.sanity = Math.min(100, this.player.sanity + bonus);
        this.ui.toast(`Studied ${def.name} (+${bonus}% SAN).`);
        this._recordObjective(`studied_${itemId}`, 1, true);
        this.saveProgress();
      }
      this._inspectInventoryItem(itemId);
      return;
    }

    if (def.category === "note") {
      this._inspectInventoryItem(itemId);
      return;
    }

    if (def.category === "puzzle") {
      const doorPos = this.level.getDoorWorldPos();
      const nearExit = Math.hypot(doorPos.x - this.player.x, doorPos.y - this.player.y) <= TILE_SIZE * 1.4;
      if (nearExit && !this.level.doorUnlocked) {
        this.ui.setInventoryVisible(false);
        this._openExitPuzzle();
      } else {
        this._inspectInventoryItem(itemId);
      }
    }
  }

  _dropInventoryItem(itemId) {
    if (!this.inventory.hasItem(itemId)) return;
    const def = ITEM_CATALOG[itemId];
    if (!def) return;

    this.inventory.removeItem(itemId, 1);
    this.level.dropItemOnFloor(itemId, def.name, this.player.x, this.player.y);
    this.audio.playObjectDrop();
    this.closeInventory();

    const noiseRadius = itemId === "brass_bell" ? 360 : 320;
    this.ui.toast(`Dropped ${def.name} — loud clatter echoed!`);
    this.emitNoise(this.player.x, this.player.y, noiseRadius, `clatter of the ${def.name}`, "240, 190, 92");
    this.saveProgress();
  }

  _findNearbyInteractable() {
    if (this.player.hidingSpot?.kind === "locker") {
      return { type: "exit_locker", label: "Step out of Locker (ACT / HIDE)" };
    }

    const interactDist = 44;

    for (const item of this.level.items) {
      if (!item.collected && Math.hypot(item.x - this.player.x, item.y - this.player.y) <= interactDist) {
        return { type: "item", target: item, label: `Pick up ${item.name}` };
      }
    }

    for (const note of this.level.notes) {
      if (!note.read && Math.hypot(note.x - this.player.x, note.y - this.player.y) <= interactDist) {
        return { type: "note", target: note, label: `Collect ${note.title}` };
      }
    }

    for (const st of this.level.puzzleStations) {
      if (!st.solved && Math.hypot(st.x - this.player.x, st.y - this.player.y) <= interactDist + 6) {
        return { type: "puzzle_station", target: st, label: `Solve: ${st.title}` };
      }
    }

    if (this.level.currentDef?.sacrificeAltar) {
      const alt = this.level.tileToWorld(this.level.currentDef.sacrificeAltar.col, this.level.currentDef.sacrificeAltar.row);
      if (Math.hypot(alt.x - this.player.x, alt.y - this.player.y) <= interactDist + 10) {
        return {
          type: "sacrifice_altar",
          target: this.level.currentDef.sacrificeAltar,
          label: this.level.doorUnlocked
            ? "Sacrifice Your Light: Bind Keeper Forever (Ending II)"
            : "Sanctuary Brazier (Break Final Seal first)"
        };
      }
    }

    const doorPos = this.level.getDoorWorldPos();
    if (Math.hypot(doorPos.x - this.player.x, doorPos.y - this.player.y) <= TILE_SIZE * 1.2) {
      if (!this.level.doorUnlocked) {
        const req = this.level.checkExitRequirements(this.inventory);
        return {
          type: "puzzle",
          label: req.ready
            ? `Unlock ${this.level.currentDef.door.label}`
            : `Sealed: ${req.missing[0]}`
        };
      }
      const nextDef = this.level.floorDefs[this.level.floorIndex + 1];
      if (nextDef) {
        return { type: "exit", label: `Enter ${nextDef.name}` };
      }
      const hasAllBooks = this.inventory.getCollectedBooksCount() >= TOTAL_ANCIENT_BOOKS;
      return {
        type: "exit",
        label: hasAllBooks
          ? "Speak Secret Truth & Escape (Ending III)"
          : "Escape into the Rain (Ending I)"
      };
    }

    // Interactive Doors (d), Secret Passages (S), Cupboards (U), and Bookshelves (B)
    const propTile = this.level.findNearbyInteractiveTile(this.player.x, this.player.y, 50, ["d", "S", "U", "B"]);
    if (propTile) {
      if (propTile.type === "d") {
        const locked = this.level.getLockedDoorInfo(propTile.col, propTile.row);
        if (locked) {
          const hasKey = this.inventory.hasItem(locked.keyId);
          const keyName = ITEM_CATALOG[locked.keyId]?.name || "Key";
          return {
            type: "locked_door",
            target: { ...propTile, ...locked },
            label: hasKey ? `Unlock ${locked.label} (${keyName})` : `Locked: Needs ${keyName}`
          };
        }
        const isOpen = this.level.isTileOpen(propTile.col, propTile.row);
        return { type: "interior_door", target: propTile, label: isOpen ? "Close Wooden Door" : "Open Wooden Door" };
      }
      if (propTile.type === "S") {
        const isOpen = this.level.isTileOpen(propTile.col, propTile.row);
        return {
          type: "secret_passage",
          target: propTile,
          label: isOpen ? "Close Secret Bookcase" : "Pull Crimson Spine (Secret Passage)"
        };
      }
      if (propTile.type === "U") {
        const searched = this.level.isSearched(propTile.col, propTile.row);
        return { type: "cupboard", target: propTile, label: searched ? "Empty Cupboard" : "Search Cupboard" };
      }
      if (propTile.type === "B") {
        const searched = this.level.isSearched(propTile.col, propTile.row);
        return { type: "bookshelf", target: propTile, label: searched ? "Inspect Bookshelf" : "Search Bookshelf" };
      }
    }

    const hideSpot = this.level.findNearbyHideSpot(this.player.x, this.player.y, 52);
    if (hideSpot && !this.player.isHiding) {
      return {
        type: "hide_spot",
        target: hideSpot,
        label: hideSpot.kind === "locker" ? "Tap HIDE (H) to hide in Locker" : "Tap HIDE / LIGHT off to hide in Alcove"
      };
    }

    return null;
  }

  _toggleHiding() {
    if (this.player.isHiding) {
      this.player.exitHideSpot(this.level);
      this.audio.playClick();
      this.ui.toast("Stepped out of hiding.");
      return;
    }

    const spot = this.level.findNearbyHideSpot(this.player.x, this.player.y, 54);
    if (!spot) {
      this.ui.toast("Move beside a Locker or Shadowed Alcove to hide.");
      return;
    }

    let seenByAny = false;
    this.player.enterHideSpot(spot);
    for (const enemy of this.enemies) {
      const dist = Math.hypot(enemy.x - this.player.x, enemy.y - this.player.y);
      const seenByEnemy =
        enemy.state === GHOST_STATE.CHASE &&
        dist < 165 &&
        this.level.hasLineOfSight(enemy.x, enemy.y, this.player.x, this.player.y);
      if (seenByEnemy) seenByAny = true;
      enemy.notifyPlayerHid(spot, seenByEnemy);
    }
    this.audio.playClick();

    if (seenByAny) {
      this.ui.toast("Something saw you slip inside!");
    } else {
      this.ui.toast(spot.kind === "locker" ? "Hidden inside the Locker." : "Hidden in the shadows.");
      if (this.level.floorIndex === 0) {
        this._recordObjective("l1_clean_hide", 1, true);
      }
    }
  }

  _handleInteract(interactable) {
    if (!interactable) return;

    if (interactable.type === "exit_locker") {
      this.player.exitHideSpot(this.level);
      this.audio.playClick();
    } else if (interactable.type === "hide_spot") {
      this._toggleHiding();
    } else if (interactable.type === "locked_door") {
      const { col, row, keyId, label } = interactable.target;
      const keyName = ITEM_CATALOG[keyId]?.name || "Matching Key";
      if (this.inventory.hasItem(keyId)) {
        this.inventory.removeItem(keyId, 1);
        this.level.unlockInteriorDoor(col, row);
        this.renderer.invalidateStaticCache();
        this.audio.playDoorUnlock();
        this.ui.toast(`Unlocked ${label} with ${keyName}!`);
        this._recordObjective(`unlocked_door_${this.level.floorIndex + 1}`, 1, true);
        this.saveCheckpoint(`Unlocked ${label}`);
      } else {
        this.audio.playClick();
        this.ui.toast(`Locked — find the ${keyName}.`);
      }
    } else if (interactable.type === "interior_door") {
      const { col, row, x, y } = interactable.target;
      const opened = this.level.toggleTileOpen(col, row);
      this.audio.playDoorCreak();
      this.ui.toast(opened ? "Door creaked open." : "Door shut — line of sight blocked.");
      if (!opened && this.ghostDistance < 240 && this.level.floorIndex === 2) {
        this._recordObjective("l3_tactical_door_shut", 1, true);
      }
      this.emitNoise(x, y, 285, "door creaking", "214, 128, 86");
      this.saveProgress();
    } else if (interactable.type === "secret_passage") {
      const { col, row, x, y } = interactable.target;
      const opened = this.level.toggleTileOpen(col, row);
      this.audio.playPuzzleSuccess();
      this.camera.shake(2.4, 0.25);
      this.ui.toast(opened ? "A hidden passage grinds open!" : "The false bookcase slides shut.");
      if (opened) {
        const sKey = `${this.level.floorIndex}_${col}_${row}`;
        if (!this.openedSecretKeys.has(sKey)) {
          this.openedSecretKeys.add(sKey);
          if (this.level.floorIndex === 0) {
            this._recordObjective("l1_secret_opened", 1, true);
          } else if (this.level.floorIndex === 1) {
            this._recordObjective("l2_secrets_opened", 1, false);
          }
        }
      }
      this.emitNoise(x, y, 340, "grinding bookcase", "210, 72, 82");
      this.saveProgress();
    } else if (interactable.type === "cupboard") {
      const { col, row, x, y } = interactable.target;
      if (this.level.isSearched(col, row)) {
        this.audio.playClick();
        this.ui.toast("Nothing else inside the cupboard.");
        return;
      }
      this.level.markSearched(col, row);
      if ((col + row) % 2 === 0) {
        this.inventory.addItem("battery_cell", 1);
        this.audio.playPickup();
        this.level.addPickupEffect({ x, y, label: "+ Battery Cell", color: "#f0cf65" });
        this.ui.triggerCollectionAnimation();
        this.ui.toast("Found a Battery Cell inside (Added to Bag)!");
      } else {
        this.inventory.addItem("lavender_salts", 1);
        this.audio.playPickup();
        this.level.addPickupEffect({ x, y, label: "+ Lavender Salts", color: "#cfa6ff" });
        this.ui.triggerCollectionAnimation();
        this.ui.toast("Found Lavender Salts inside (Added to Bag)!");
      }
      this.emitNoise(x, y, 210, "cupboard rattling", "186, 152, 112");
      if (this.level.floorIndex === 0) {
        this._recordObjective("l1_cupboards_searched", 1, false);
      }
      this.saveProgress();
    } else if (interactable.type === "bookshelf") {
      const { col, row } = interactable.target;
      this.audio.playPage();
      if (!this.level.isSearched(col, row)) {
        this.level.markSearched(col, row);
        const whispers = [
          "Dusty folios... one shelf bears scratch marks near a crimson spine.",
          "An index ledger mentions hidden passages behind the central stacks.",
          "Torn bindings smell of ash and cold iron."
        ];
        this.ui.toast(whispers[(col + row) % whispers.length]);
      } else {
        this.ui.toast("Only rotting volumes line this shelf.");
      }
    } else if (interactable.type === "item") {
      const item = interactable.target;
      item.collected = true;
      this.audio.playPickup();
      this.inventory.addItem(item.id, 1);

      const def = ITEM_CATALOG[item.id];
      const fxColor =
        def?.category === "book"
          ? "#f2889b"
          : def?.category === "key"
            ? "#f7d469"
            : item.id === "rune_tablet"
              ? "#8fe3ff"
              : "#f0cf65";
      this.level.addPickupEffect({ x: item.x, y: item.y, label: `+ ${item.name}`, color: fxColor });
      this.ui.triggerCollectionAnimation();

      const progress = this.level.getObjectiveProgress(this.inventory);
      if (def?.category === "book") {
        this.ui.toast(`Ancient Book collected (${progress.books.collected}/${progress.books.total}): ${item.name}`);
      } else if (
        def?.category === "puzzle" &&
        item.id !== "brass_bell" &&
        progress.clues.total > 0 &&
        progress.clues.collected >= progress.clues.total
      ) {
        this.ui.toast(`All ${progress.clues.total} floor clues found — unlock ${this.level.currentDef.door.label}!`);
      } else {
        this.ui.toast(`Collected ${item.name}`);
      }
      this._recordObjective(`collected_${item.id}`, 1, true);
      this._recordObjective(`l${this.level.floorIndex + 1}_clues_count`, progress.clues.collected, true);
      this.saveProgress();
    } else if (interactable.type === "note") {
      const note = interactable.target;
      note.read = true;
      this.inventory.addItem(note.id, 1);
      this.audio.playPage();
      this.level.addPickupEffect({ x: note.x, y: note.y, label: `+ ${note.title}`, color: "#ebd8ad" });
      this.ui.triggerCollectionAnimation();
      this._recordObjective(`collected_${note.id}`, 1, true);
      this.saveProgress();
      this.ui.clearCanvasDistortion();
      this.playState = PLAY_STATE.MODAL;
      this.ui.showNote(note.title, note.body, () => {
        this.playState = PLAY_STATE.RUNNING;
        this.controls.resetTransient();
      });
    } else if (interactable.type === "puzzle_station") {
      const station = interactable.target;
      this.ui.clearCanvasDistortion();
      this.playState = PLAY_STATE.MODAL;
      this.puzzles.open(
        station,
        () => {
          this.level.markPuzzleSolved(station.id);
          this.saveManager.markPuzzleCompleted(station.id);
          this.playState = PLAY_STATE.RUNNING;
          this.controls.resetTransient();

          const reward = station.reward || {};
          if (reward.itemId) {
            this.inventory.addItem(reward.itemId, 1);
            this.level.addPickupEffect({
              x: station.x,
              y: station.y,
              label: `+ ${reward.itemName || reward.itemId}`,
              color: "#8fe3ff"
            });
            this.ui.triggerCollectionAnimation();
          }
          if (reward.battery) {
            this.player.rechargeBattery(reward.battery);
          }
          if (reward.sanity) {
            this.player.sanity = Math.min(100, this.player.sanity + reward.sanity);
          }
          this._recordObjective(`solved_${station.id}`, 1, true);
          if (station.id === "floor4_switches") {
            const boss = this.enemies.find((e) => e.isBoss);
            if (boss) {
              boss.staggerBoss(3.8);
              this.camera.shake(5.5, 0.35);
            }
          }
          this.saveCheckpoint(`Solved ${station.title}`);
          this.ui.toast(station.successText || `${station.title} solved!`);
        },
        () => {
          this.playState = PLAY_STATE.RUNNING;
          this.controls.resetTransient();
        }
      );
    } else if (interactable.type === "sacrifice_altar") {
      if (!this.level.doorUnlocked) {
        this.audio.playClick();
        this.ui.toast("Break the Final Courtyard Exit Seal before binding The Archive Keeper.");
        return;
      }
      this._triggerEnding("sacrifice");
    } else if (interactable.type === "puzzle") {
      this._openExitPuzzle();
    } else if (interactable.type === "exit") {
      const completedIdx = this.level.floorIndex;
      const prevDef = this.level.currentDef;
      this._recordObjective(`cleared_floor_${completedIdx}`, 1, true);
      this.saveManager.markLevelCleared(completedIdx);
      this.saveManager.unlockNextLevel(completedIdx, this.level.getFloorCount() - 1);

      if (completedIdx + 1 < this.level.getFloorCount()) {
        this.audio.playDoorUnlock();
        this._loadFloor(completedIdx + 1);
        this.ui.toast(prevDef.transitionText || `Unlocked ${this.level.currentDef.name}!`);
      } else {
        const booksCount = this.inventory.getCollectedBooksCount();
        this._triggerEnding(booksCount >= TOTAL_ANCIENT_BOOKS ? "secret_truth" : "normal");
      }
    }
  }

  _buildRunStats() {
    const objStats = this.objectives.getOverallStats(true);
    return {
      levelName: this.level.currentDef.name,
      booksCollected: this.inventory.getCollectedBooksCount(),
      totalBooks: TOTAL_ANCIENT_BOOKS,
      objectivesDone: objStats.done,
      objectivesTotal: objStats.total,
      puzzlesSolved: this.saveManager.getCompletedPuzzles().length
    };
  }

  _triggerEnding(endingId) {
    this._recordObjective("cleared_floor_3", 1, true);
    this.saveManager.markLevelCleared(3);
    this.saveManager.markEndingDiscovered(endingId);
    this.audio.playVictory();
    this.saveManager.clear();

    const stats = this._buildRunStats();
    stats.endingsDiscovered = this.saveManager.getDiscoveredEndings().length;
    stats.endingId = endingId;

    const messages = {
      normal:
        "You slipped beyond the iron Courtyard Gate into the midnight rain, leaving the Library's curse intact behind barred glass.",
      sacrifice:
        "Pouring your final spark into the Sanctuary Brazier, you bound The Archive Keeper in ash and chains so every trapped soul could walk free.",
      secret_truth:
        "Uniting all five Forbidden Volumes, you spoke the Architect's true name—shattering the 1894 curse forever."
    };

    this.onEndGame(true, messages[endingId] || messages.normal, stats);
  }

  fixedUpdate(fixedDt) {
    if (this.playState !== PLAY_STATE.RUNNING) return;
    this.sceneTime += fixedDt;

    this.autoSaveTimer += fixedDt;
    if (this.autoSaveTimer >= 4.0) {
      this.autoSaveTimer = 0;
      this.saveProgress();
    }

    if (this.controls.consumeHide()) {
      this._toggleHiding();
    }

    const prevBat = this.player.battery;
    const toggledLight = this.controls.consumeFlashlight();
    if (toggledLight) {
      if (this.player.battery > 0) {
        this.player.flashlightOn = !this.player.flashlightOn;
        this.audio.playClick();
      } else if (this.inventory.hasItem("battery_cell")) {
        this.inventory.removeItem("battery_cell", 1);
        this.player.rechargeBattery(45);
        this.player.flashlightOn = true;
        this.audio.playPickup();
        this.ui.toast("Used Battery Cell from Bag (+45% BAT).");
      } else {
        this.player.flashlightOn = false;
        this.audio.playClick();
        this.ui.toast("Battery depleted! Find a Battery Cell.");
      }
    }

    this.level.updateSoundRipples(fixedDt);
    this.player.update(
      fixedDt,
      this.controls,
      this.level,
      this.audio,
      this.ghostDistance,
      this.objectives.getModifiers()
    );
    if (prevBat > 20 && this.player.battery <= 20) {
      this.ui.toast("Flashlight battery low (20%)!");
    }
    let nearestDist = 999;
    let alertMessage = null;

    for (const enemy of this.enemies) {
      const res = enemy.update(fixedDt, this.player, this.level, this.audio);
      if (res.distance < nearestDist) {
        nearestDist = res.distance;
      }

      if (res.flinching && enemy.type === "student" && this.level.floorIndex === 2) {
        this._recordObjective("l3_student_flinched", 1, true);
      }

      if (res.brokenDoor) {
        this.renderer.invalidateStaticCache();
        this.audio.playDoorCreak();
        this.audio.playEnemyWarning(enemy.type);
        this.camera.shake(4.5, 0.28);
        const dp = this.level.tileToWorld(res.brokenDoor.col, res.brokenDoor.row);
        this.level.addSoundRipple(dp.x, dp.y, 130, "235, 96, 56");
        alertMessage = `${enemy.name} smashed through a wooden door!`;
        if (this.level.floorIndex === 3) {
          this._recordObjective("l4_keeper_broke_door", 1, true);
        }
      }

      if (!alertMessage) {
        if (res.stateChanged === GHOST_STATE.CHASE) {
          this.camera.shake(res.distance < 135 ? 6.5 : 4.5, 0.28);
          if (res.distance < 135) {
            this.audio.playJumpScare();
          }
          alertMessage = `${enemy.name} sees you! Break sight or hide!`;
        } else if (res.stateChanged === GHOST_STATE.INVESTIGATE) {
          alertMessage =
            res.fromState === GHOST_STATE.CHASE
              ? `${enemy.name} lost sight — checking your last known spot...`
              : `${enemy.name} heard noise and is closing in!`;
        } else if (res.stateChanged === GHOST_STATE.SEARCH && res.distance < 260) {
          alertMessage = `${enemy.name} searches the surrounding stacks...`;
        }
      }

      if (res.caughtPlayer) {
        const atk = res.attack;
        const hit = this.player.takeDamage(atk.damage, atk.sanityDrain, atk.snareDuration);
        if (hit) {
          this.audio.playJumpScare();
          this.audio.playHurt();
          this.camera.shake(atk.hitShake || 10, 0.35);
          if (atk.dimsFlashlight && this.player.flashlightOn) {
            this.player.flashlightOn = false;
            this.player.battery = Math.max(0, this.player.battery - 6);
            alertMessage = `${enemy.name}'s chill snuffed out your flashlight!`;
          } else if (atk.snareDuration > 0) {
            alertMessage = `${enemy.name}'s claws snared your stride!`;
          }
          if (this.player.health <= 0) {
            this.onEndGame(
              false,
              `${enemy.name} claimed you among the endless shelves.`,
              this._buildRunStats()
            );
            return;
          }
          this.saveProgress();
        }
      }
    }

    this.ghostDistance = nearestDist;
    if (alertMessage) {
      this.ui.toast(alertMessage);
    }
  }

  update(dt, timestamp) {
    if (this.controls.consumePause()) {
      if (this.puzzles.isOpen()) {
        this.puzzles.close();
      } else if (this.playState === PLAY_STATE.MODAL) {
        this.closeInventory();
        this.closeObjectives();
        this.ui.hideNote();
      } else {
        this.togglePause();
      }
      return;
    }

    if (this.controls.consumeInventory()) {
      if (this.playState === PLAY_STATE.RUNNING) {
        this.openInventory();
      } else if (this.playState === PLAY_STATE.MODAL && !this.puzzles.isOpen()) {
        this.closeInventory();
        this.ui.hideNote();
      }
      return;
    }

    if (this.playState !== PLAY_STATE.RUNNING) return;

    this.atmosphere.setLowPowerMode(Boolean(this.renderer.lowPowerMode));
    const fx = this.atmosphere.update(dt, this.sceneTime, this.player, this.audio, this.camera);
    this.lightMultiplier = fx.lightMultiplier;

    const sfxState = this.sanityFX.update(dt, this.sceneTime, this.player, this.level, this.audio);
    if (sfxState.triggeredWhisper && this.sceneTime - this.lastSanityToastTime > 16) {
      this.lastSanityToastTime = this.sceneTime;
      this.ui.toast(
        sfxState.triggeredWhisper === "phantom_step"
          ? "Phantom footsteps pace behind an empty shelf..."
          : "Cold whispers murmur inside your skull..."
      );
    }

    if (fx.disturbanceTriggered === "thud") {
      this.ui.toast("A heavy tome crashes down in the dark...");
    } else if (fx.disturbanceTriggered === "draft") {
      this.ui.toast("An icy draft sweeps through the stacks...");
    } else if (fx.disturbanceTriggered === "whisper") {
      this.ui.toast("Faint whispers echo between the darkened shelves...");
    }

    if (!this.player.isHiding && (this.ghostDistance < 240 || this.player.sanity < 20)) {
      const distInt = this.ghostDistance < 240 ? Math.max(0, 1 - this.ghostDistance / 240) : 0;
      const sanityInt = this.player.sanity < 20 ? 0.42 : 0;
      this.audio.updateHeartbeat(Math.max(distInt, sanityInt), timestamp);
    }

    const nearby = this._findNearbyInteractable();
    if (this.controls.consumeInteract() && nearby) {
      this._handleInteract(nearby);
    }

    const lookAhead = 22;
    const camTargetX = this.player.x + Math.cos(this.player.angle) * lookAhead;
    const camTargetY = this.player.y + Math.sin(this.player.angle) * lookAhead;

    this.camera.follow(
      camTargetX,
      camTargetY,
      dt,
      this.level.getWorldWidth(),
      this.level.getWorldHeight(),
      8.5
    );

    const canHideNearby = Boolean(this.level.findNearbyHideSpot(this.player.x, this.player.y, 52));
    const boss = this.enemies.find((e) => e.isBoss) || null;
    this.ui.updateHUD(
      this.player,
      this.level,
      this.inventory,
      this.ghostDistance,
      nearby ? nearby.label : null,
      canHideNearby,
      this.objectives,
      boss
    );
  }

  onResize() {
    this.camera.clampToBounds(this.level.getWorldWidth(), this.level.getWorldHeight());
  }

  render(renderer) {
    renderer.clear("#050408");
    const swayX = this.playState === PLAY_STATE.RUNNING ? this.sanityFX.swayX : 0;
    const swayY = this.playState === PLAY_STATE.RUNNING ? this.sanityFX.swayY : 0;
    renderer.beginWorld(this.camera, swayX, swayY);

    renderer.drawCachedStaticLevel(this.level, this.assets.getImage("tileset"));
    this.level.renderDynamic(renderer.ctx, this.sceneTime, this.camera);

    const playerSprite = this.assets.getImage("student");
    this.player.render(renderer.ctx, this.sceneTime, playerSprite);

    for (const enemy of this.enemies) {
      const dist = Math.hypot(enemy.x - this.player.x, enemy.y - this.player.y);
      const revealRadius = enemy.type === "keeper" ? 170 : 120;
      const visible =
        dist < revealRadius ||
        this.level.hasLineOfSight(this.player.x, this.player.y, enemy.x, enemy.y);
      const sprite = this.assets.getImage(enemy.spriteKey);
      enemy.render(renderer.ctx, this.sceneTime, visible, sprite);
    }

    this.atmosphere.renderWorldShadowsAndDust(renderer.ctx, this.camera, this.sceneTime);
    this.sanityFX.renderWorldIllusions(renderer.ctx, this.camera, this.sceneTime, {
      librarian: this.assets.getImage("librarian"),
      student: this.assets.getImage("forgotten_student")
    });

    renderer.endWorld();
    renderer.renderLighting({
      camera: this.camera,
      player: this.player,
      level: this.level,
      elapsed: this.sceneTime,
      ghostDistance: this.ghostDistance,
      lightMultiplier: this.lightMultiplier,
      beamJitter: this.sanityFX.beamJitter
    });
    this.atmosphere.renderFogOverlay(renderer.ctx, this.camera);
    if (this.playState === PLAY_STATE.RUNNING) {
      this.sanityFX.renderScreenDistortion(renderer.ctx, renderer.viewWidth, renderer.viewHeight, this.sceneTime);
    }
  }
}
