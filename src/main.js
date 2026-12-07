(function (global) {
  'use strict';

  const T = 32;

  const Game = {
    canvas: null,
    ctx: null,
    lightCanvas: null,
    lightCtx: null,
    viewW: 640,
    viewH: 360,
    cameraX: 0,
    cameraY: 0,

    mode: 'menu', // menu | playing | paused | modal | gameover | victory
    modalPause: false,
    lastTime: 0,

    levels: null,
    currentLevel: null,
    player: null,
    ghosts: [],
    inventory: null,
    puzzles: null,

    // World dynamic state
    worldState: {
      openTiles: {},
      collectedIds: {},
      solvedPuzzles: {},
      discoveredRunes: {},
      switchSequence: [],
      timedGateTimer: 0,
      timedGateTile: null
    },

    // Active distractions & particles
    distractions: [],
    particles: [],
    flickerSeeds: [],

    // Run stats
    stats: {
      booksCount: 0,
      puzzlesCount: 0,
      timeSurvived: 0,
      deaths: 0
    },
    trapCooldown: 0,
    objectiveText: '',
    nearbyTarget: null,
    screenShake: 0,
    damageFlash: 0,

    // Loaded sprite assets
    sprites: {
      char: null,
      ghost: null,
      tiles: null,
      items: null
    },

    init() {
      this.canvas = document.getElementById('game-canvas');
      this.ctx = this.canvas.getContext('2d');
      this.lightCanvas = document.createElement('canvas');
      this.lightCtx = this.lightCanvas.getContext('2d');

      global.HL.Save.init();
      global.HL.Audio.init(global.HL.Save.getSettings());

      this.inventory = new global.HL.InventoryManager();
      this.puzzles = new global.HL.PuzzleManager();
      this.levels = global.HL.buildLevels();

      this._loadAssets();
      this._initParticles();

      global.HL.UI.init(this);
      global.HL.UI.syncSettingsInputs();
      global.HL.UI.refreshMenu();
      global.HL.UI.showScreen('menu');

      global.HL.Controls.init({
        onFlashlight: () => {
          if (this.mode === 'playing' && !this.modalPause && this.player) {
            this.player.toggleFlashlight(global.HL.Audio, global.HL.UI);
          }
        },
        onInteract: () => {
          if (this.mode === 'playing' && !this.modalPause) {
            this.interact();
          }
        },
        onHide: () => {
          if (this.mode === 'playing' && !this.modalPause) {
            this.toggleHide();
          }
        },
        onInventory: () => {
          if (this.mode === 'playing') {
            this.openInventory();
          } else if (this.mode === 'inventory') {
            this.closeInventory();
          }
        },
        onDistract: () => {
          if (this.mode === 'playing' && !this.modalPause) {
            this.useDistraction();
          }
        },
        onPause: () => {
          if (this.mode === 'playing' && !this.modalPause) {
            this.pauseGame();
          } else if (this.mode === 'paused') {
            this.resumeGame();
          }
        }
      });

      this._resizeCanvas();
      window.addEventListener('resize', () => this._resizeCanvas());

      this.lastTime = performance.now();
      requestAnimationFrame((t) => this._loop(t));
    },

    _loadAssets() {
      const loadImg = (src, key) => {
        const img = new Image();
        img.onload = () => { this.sprites[key] = img; };
        img.src = src;
      };
      loadImg('assets/characters/student_spritesheet.png', 'char');
      loadImg('assets/enemies/ghost_spritesheet.png', 'ghost');
      loadImg('assets/environments/tileset.png', 'tiles');
      loadImg('assets/objects/items.png', 'items');
    },

    _initParticles() {
      this.particles = [];
      for (let i = 0; i < 45; i++) {
        this.particles.push({
          x: Math.random() * 900,
          y: Math.random() * 580,
          vx: (Math.random() - 0.5) * 14,
          vy: -4 - Math.random() * 10,
          size: Math.random() < 0.7 ? 1.5 : 2.5,
          alpha: 0.15 + Math.random() * 0.35
        });
      }
    },

    _resizeCanvas() {
      const w = window.innerWidth || 800;
      const h = window.innerHeight || 450;
      const aspect = w / Math.max(1, h);
      this.viewH = 360;
      this.viewW = Math.max(480, Math.min(820, Math.round(this.viewH * aspect)));
      this.canvas.width = this.viewW;
      this.canvas.height = this.viewH;
      this.lightCanvas.width = this.viewW;
      this.lightCanvas.height = this.viewH;
      this.ctx.imageSmoothingEnabled = false;
    },

    // =====================================================
    // GAME FLOW: NEW / CONTINUE / LEVEL LOAD / CHECKPOINT
    // =====================================================
    startNewGame() {
      global.HL.Save.clearActiveRun();
      this.inventory.reset();
      this.stats = { booksCount: 0, puzzlesCount: 0, timeSurvived: 0, deaths: 0 };
      this._loadLevel(1, null, true);
    },

    continueGame() {
      const run = global.HL.Save.data.activeRun;
      if (!run) {
        this.startNewGame();
        return;
      }
      this.inventory.restore(run.inventory);
      this.stats = Object.assign({ booksCount: 0, puzzlesCount: 0, timeSurvived: 0, deaths: 0 }, run.stats || {});
      this._loadLevel(run.levelId, run, false);
    },

    startLevelFromSelect(levelId) {
      this.inventory.reset();
      // Grant prerequisite gear when jumping directly to later unlocked levels
      if (levelId >= 2) {
        this.inventory.addItem('flashlight', 1);
        this.inventory.addBook({ id: 'book_1', title: 'I: Tome of Shadows' });
      }
      if (levelId >= 3) {
        this.inventory.addBook({ id: 'book_2', title: 'II: Codex of Whispers' });
        this.inventory.addBook({ id: 'book_3', title: 'III: Grimoire of Ash' });
      }
      if (levelId >= 4) {
        this.inventory.addBook({ id: 'book_4', title: 'IV: Chronicle of the Hollow' });
      }
      this.stats = {
        booksCount: this.inventory.books.length,
        puzzlesCount: levelId === 1 ? 0 : (levelId === 2 ? 1 : (levelId === 3 ? 4 : 6)),
        timeSurvived: 0,
        deaths: 0
      };
      this._loadLevel(levelId, null, true);
    },

    _loadLevel(levelId, savedRun, showIntroNote) {
      this.levels = global.HL.buildLevels();
      this.currentLevel = this.levels[levelId];
      const lvl = this.currentLevel;

      this.worldState = {
        openTiles: (savedRun && savedRun.worldState && savedRun.worldState.openTiles) ? Object.assign({}, savedRun.worldState.openTiles) : {},
        collectedIds: (savedRun && savedRun.worldState && savedRun.worldState.collectedIds) ? Object.assign({}, savedRun.worldState.collectedIds) : {},
        solvedPuzzles: (savedRun && savedRun.worldState && savedRun.worldState.solvedPuzzles) ? Object.assign({}, savedRun.worldState.solvedPuzzles) : {},
        discoveredRunes: (savedRun && savedRun.worldState && savedRun.worldState.discoveredRunes) ? Object.assign({}, savedRun.worldState.discoveredRunes) : {},
        switchSequence: [],
        timedGateTimer: 0,
        timedGateTile: null
      };

      const spawnPos = (savedRun && savedRun.player)
        ? { x: savedRun.player.x, y: savedRun.player.y }
        : lvl.spawn;

      this.player = new global.HL.Player(spawnPos.x, spawnPos.y);
      this.player.hasFlashlight = this.inventory.hasItem('flashlight');
      if (savedRun && savedRun.player) {
        this.player.hp = savedRun.player.hp || 3;
        this.player.battery = savedRun.player.battery != null ? savedRun.player.battery : 100;
      } else {
        this.player.battery = 100;
        this.player.hp = 3;
      }

      this.ghosts = lvl.ghosts.map((cfg) => new global.HL.GhostAI(cfg));
      this.distractions = [];
      this.objectiveText = lvl.objectiveDefault;
      this.modalPause = false;
      this.mode = 'playing';
      global.HL.Controls.resetInputs();
      global.HL.UI.showScreen('hud');
      this._saveCheckpoint();

      if (showIntroNote && lvl.introNote) {
        global.HL.UI.showNote(lvl.introNote.title, lvl.introNote.text);
      }
    },

    _saveCheckpoint() {
      if (!this.currentLevel || !this.player) return;
      const runState = {
        levelId: this.currentLevel.id,
        player: {
          x: this.player.isHiding && this.player.preHidePos ? this.player.preHidePos.x : this.player.x,
          y: this.player.isHiding && this.player.preHidePos ? this.player.preHidePos.y : this.player.y,
          hp: this.player.hp,
          battery: this.player.battery
        },
        inventory: this.inventory.serialize(),
        worldState: {
          openTiles: this.worldState.openTiles,
          collectedIds: this.worldState.collectedIds,
          solvedPuzzles: this.worldState.solvedPuzzles,
          discoveredRunes: this.worldState.discoveredRunes
        },
        stats: {
          booksCount: this.inventory.books.length,
          puzzlesCount: Object.keys(this.worldState.solvedPuzzles).length + this._basePuzzlesBeforeLevel(this.currentLevel.id),
          timeSurvived: this.stats.timeSurvived,
          deaths: this.stats.deaths
        }
      };
      this.stats.booksCount = runState.stats.booksCount;
      this.stats.puzzlesCount = Math.max(this.stats.puzzlesCount, runState.stats.puzzlesCount);
      global.HL.Save.saveRun(runState);
    },

    _basePuzzlesBeforeLevel(lvlId) {
      if (lvlId === 2) return 1;
      if (lvlId === 3) return 4;
      if (lvlId === 4) return 6;
      return 0;
    },

    pauseGame() {
      if (this.mode !== 'playing') return;
      this.mode = 'paused';
      global.HL.Controls.resetInputs();
      global.HL.UI.showScreen('pause');
    },

    resumeGame() {
      if (this.mode !== 'paused') return;
      this.mode = 'playing';
      this.modalPause = false;
      global.HL.UI.showScreen('hud');
    },

    pauseForModal(isPaused) {
      this.modalPause = isPaused;
      if (isPaused) global.HL.Controls.resetInputs();
    },

    openInventory() {
      if (this.mode !== 'playing') return;
      this.mode = 'inventory';
      this.modalPause = true;
      global.HL.Controls.resetInputs();
      global.HL.UI.renderInventory(this.inventory, this.player);
      global.HL.UI.showScreen('inventory');
    },

    closeInventory() {
      if (this.mode !== 'inventory') return;
      this.mode = 'playing';
      this.modalPause = false;
      global.HL.UI.showScreen('hud');
    },

    closePuzzle() {
      this.puzzles.close();
      this.modalPause = false;
    },

    retryCheckpoint() {
      const run = global.HL.Save.data.activeRun;
      if (run) {
        this.inventory.restore(run.inventory);
        this._loadLevel(run.levelId, run, false);
        this.player.hp = 3;
      } else {
        this.restartCurrentLevel();
      }
    },

    restartCurrentLevel() {
      const id = this.currentLevel ? this.currentLevel.id : 1;
      this.startLevelFromSelect(id);
    },

    returnToMenu() {
      this.mode = 'menu';
      this.modalPause = false;
      global.HL.Controls.resetInputs();
      global.HL.UI.showScreen('menu');
    },

    // =====================================================
    // PLAYER ACTIONS: INTERACT, HIDE, DISTRACTION
    // =====================================================
    _findNearestTarget() {
      const lvl = this.currentLevel;
      const p = this.player;
      let best = null;
      let bestDist = 42;

      // Check interactables
      for (let i = 0; i < lvl.interactables.length; i++) {
        const obj = lvl.interactables[i];
        if (this.worldState.collectedIds[obj.id]) continue;
        if (obj.kind === 'puzzle' && this.worldState.solvedPuzzles[obj.puzzleId]) continue;
        if (obj.kind === 'door' && this.worldState.openTiles[obj.tx + ',' + obj.ty]) continue;

        const ox = obj.tx * T + T / 2;
        const oy = obj.ty * T + T / 2;
        const d = Math.hypot(p.x - ox, p.y - oy);
        if (d < bestDist) {
          bestDist = d;
          best = obj;
        }
      }

      // Check exit door
      const ex = lvl.exitTile.tx * T + T / 2;
      const ey = lvl.exitTile.ty * T + T / 2;
      const ed = Math.hypot(p.x - ex, p.y - ey);
      if (ed < 44 && ed < bestDist) {
        best = { kind: 'exit', name: 'Exit / Next Floor Door', tx: lvl.exitTile.tx, ty: lvl.exitTile.ty };
      }

      return best;
    },

    _findNearestHideSpot() {
      const lvl = this.currentLevel;
      const p = this.player;
      let best = null;
      let bestDist = 44;
      for (let i = 0; i < lvl.hideSpots.length; i++) {
        const h = lvl.hideSpots[i];
        const d = Math.hypot(p.x - h.x, p.y - h.y);
        if (d < bestDist) {
          bestDist = d;
          best = h;
        }
      }
      return best;
    },

    toggleHide() {
      const p = this.player;
      if (p.isHiding) {
        p.exitHideSpot();
        global.HL.Audio.playDoorCreak();
        global.HL.UI.toast('Stepped out of hiding.');
        return;
      }
      const spot = this._findNearestHideSpot();
      if (!spot) {
        global.HL.UI.toast('Move next to a blue-curtain shelf or cupboard to hide.');
        return;
      }
      p.enterHideSpot(spot);
      global.HL.Audio.playDoorCreak();
      global.HL.UI.toast(`Hiding inside ${spot.kind}. Stay still!`);
    },

    useDistraction() {
      if (!this.inventory.consumeItem('bell', 1)) {
        global.HL.UI.toast('No Brass Bells left!');
        return;
      }
      const p = this.player;
      const tx = p.x + Math.cos(p.facingAngle) * 48;
      const ty = p.y + Math.sin(p.facingAngle) * 48;
      this.distractions.push({ x: tx, y: ty, timer: 4.5 });
      global.HL.Audio.playBell();
      global.HL.UI.toast('🔔 Brass Bell rang! Ghost lured away.');
    },

    interact() {
      if (this.player.isHiding) {
        this.toggleHide();
        return;
      }
      const target = this._findNearestTarget();
      if (!target) {
        global.HL.UI.toast('Nothing close enough to use.');
        return;
      }

      if (target.kind === 'item') {
        this.worldState.collectedIds[target.id] = true;
        this.inventory.addItem(target.itemId, 1);
        if (target.itemId === 'flashlight') {
          this.player.hasFlashlight = true;
          this.player.flashlightOn = true;
        }
        global.HL.Audio.playPickup();
        global.HL.UI.toast(`Collected ${target.icon || ''} ${target.name}!`);
        this._saveCheckpoint();
      } else if (target.kind === 'book') {
        this.worldState.collectedIds[target.id] = true;
        this.inventory.addBook({ id: target.bookId, title: target.bookTitle });
        global.HL.Audio.playPuzzleSolve();
        global.HL.UI.toast(`📕 Ancient Book Recovered: ${target.bookTitle} (${this.inventory.books.length}/5)`);
        this._saveCheckpoint();
      } else if (target.kind === 'note') {
        this.inventory.addNote({ id: target.id, title: target.title, text: target.text });
        global.HL.Audio.playPickup();
        global.HL.UI.showNote(target.title, target.text);
        this._saveCheckpoint();
      } else if (target.kind === 'rune') {
        this.worldState.collectedIds[target.id] = true;
        this.worldState.discoveredRunes[target.runeId] = true;
        this.inventory.addRune(target.runeId);
        global.HL.Audio.playPickup();
        global.HL.UI.toast(`✨ Discovered Hidden Symbol: ${target.name}`);
        this._saveCheckpoint();
      } else if (target.kind === 'door') {
        if (target.requiresSwitchPuzzle && !this.worldState.solvedPuzzles.p5_lab_switches) {
          global.HL.Audio.playSwitch();
          global.HL.UI.toast('Locked! Activate Basement Switches in order: II → III → I.');
          return;
        }
        this.worldState.openTiles[target.tx + ',' + target.ty] = true;
        global.HL.Audio.playDoorCreak();
        global.HL.UI.toast(`Opened ${target.name}.`);
      } else if (target.kind === 'timed_lever') {
        const key = target.targetTile.tx + ',' + target.targetTile.ty;
        this.worldState.openTiles[key] = true;
        this.worldState.timedGateTimer = target.duration || 15;
        this.worldState.timedGateTile = key;
        global.HL.Audio.playSwitch();
        global.HL.UI.toast(`⏱️ Timed Archive Gate opened for ${this.worldState.timedGateTimer}s! Sprint East!`);
      } else if (target.kind === 'switch') {
        this._handleWorldSwitch(target);
      } else if (target.kind === 'puzzle') {
        this.pauseForModal(true);
        this.puzzles.open(target.puzzleId, (solvedDef) => {
          this.pauseForModal(false);
          this._onPuzzleSolved(target, solvedDef);
        });
      } else if (target.kind === 'exit') {
        this._tryLevelExit();
      }
    },

    _handleWorldSwitch(target) {
      if (this.worldState.solvedPuzzles.p5_lab_switches) {
        global.HL.UI.toast('Conduit switches are already locked active.');
        return;
      }
      const expected = ['sw_2', 'sw_3', 'sw_1'];
      const seq = this.worldState.switchSequence;
      if (seq.includes(target.switchId)) {
        global.HL.UI.toast(`${target.label} is already pulled.`);
        return;
      }
      const nextIdx = seq.length;
      if (expected[nextIdx] === target.switchId) {
        seq.push(target.switchId);
        global.HL.Audio.playSwitch();
        if (seq.length === expected.length) {
          this.worldState.solvedPuzzles.p5_lab_switches = true;
          this.stats.puzzlesCount += 1;
          // Unlock both Lab doors automatically
          this.worldState.openTiles['18,3'] = true;
          this.worldState.openTiles['21,5'] = true;
          global.HL.Audio.playPuzzleSolve();
          global.HL.UI.toast('⚡ Conduit complete! Secret Laboratory doors unlocked!');
          this._saveCheckpoint();
        } else {
          global.HL.UI.toast(`⚡ ${target.label} activated (${seq.length}/3)!`);
        }
      } else {
        this.worldState.switchSequence = [];
        global.HL.Audio.playHurt();
        global.HL.UI.toast('❌ Wrong switch order! Conduit reset. Hint: II → III → I.');
      }
    },

    _onPuzzleSolved(target, solvedDef) {
      this.worldState.solvedPuzzles[solvedDef.id] = true;
      this.stats.puzzlesCount += 1;

      if (target.opensTiles) {
        target.opensTiles.forEach((t) => {
          this.worldState.openTiles[t.tx + ',' + t.ty] = true;
        });
        global.HL.Audio.playDoorCreak();
      }

      if (target.rewards) {
        target.rewards.forEach((r) => {
          if (r.kind === 'item') this.inventory.addItem(r.itemId, 1);
          if (r.kind === 'book') this.inventory.addBook({ id: r.bookId, title: r.bookTitle });
        });
      }

      global.HL.UI.toast(solvedDef.rewardText || `Solved ${solvedDef.title}!`);
      this._saveCheckpoint();
    },

    _tryLevelExit() {
      const lvl = this.currentLevel;
      const req = lvl.exitRequires || {};
      if (req.item && !this.inventory.hasItem(req.item)) {
        const itemName = global.HL.ITEM_DEFS[req.item] ? global.HL.ITEM_DEFS[req.item].name : req.item;
        global.HL.Audio.playSwitch();
        global.HL.UI.toast(`Locked! Requires ${itemName}.`);
        return;
      }
      if (req.booksMin && this.inventory.books.length < req.booksMin) {
        global.HL.Audio.playSwitch();
        global.HL.UI.toast(`You need ${req.booksMin} Ancient Books before leaving (${this.inventory.books.length}/${req.booksMin}).`);
        return;
      }
      if (req.puzzleSolved && !this.worldState.solvedPuzzles[req.puzzleSolved]) {
        global.HL.Audio.playSwitch();
        global.HL.UI.toast('Activate the Emergency Exit Mechanism in the Secret Escape Room first!');
        return;
      }

      global.HL.Audio.playDoorCreak();
      global.HL.Save.markLevelCompleted(lvl.id, {
        booksCollected: this.inventory.books.length,
        puzzlesSolved: this.stats.puzzlesCount,
        timeSurvived: this.stats.timeSurvived,
        deaths: this.stats.deaths
      });

      if (lvl.id < 4) {
        global.HL.UI.toast(`Floor ${lvl.id} Cleared!`);
        this._loadLevel(lvl.id + 1, null, true);
      } else {
        // Trigger Cinematic Final Escape Sequence & Victory!
        this.mode = 'victory';
        global.HL.Controls.resetInputs();
        global.HL.Audio.playVictory();
        global.HL.Save.clearActiveRun();
        global.HL.UI.playEndingCutscene({
          booksCount: this.inventory.books.length,
          puzzlesCount: Math.max(8, this.stats.puzzlesCount),
          timeSurvived: this.stats.timeSurvived,
          deaths: this.stats.deaths
        });
      }
    },

    // =====================================================
    // MAIN UPDATE & RENDER LOOP
    // =====================================================
    _loop(now) {
      const dt = Math.min(0.05, (now - this.lastTime) / 1000);
      this.lastTime = now;

      if (this.mode === 'playing' && !this.modalPause) {
        this._updatePlaying(dt);
      } else {
        global.HL.Audio.updateAmbience(dt, 0, false);
      }

      this._render(now / 1000);
      requestAnimationFrame((t) => this._loop(t));
    },

    _updatePlaying(dt) {
      this.stats.timeSurvived += dt;
      if (this.screenShake > 0) this.screenShake = Math.max(0, this.screenShake - dt * 18);
      if (this.damageFlash > 0) this.damageFlash = Math.max(0, this.damageFlash - dt * 2.2);
      if (this.trapCooldown > 0) this.trapCooldown = Math.max(0, this.trapCooldown - dt);

      // Timed door countdown
      if (this.worldState.timedGateTimer > 0) {
        this.worldState.timedGateTimer -= dt;
        if (this.worldState.timedGateTimer <= 0 && this.worldState.timedGateTile) {
          delete this.worldState.openTiles[this.worldState.timedGateTile];
          this.worldState.timedGateTimer = 0;
          global.HL.Audio.playDoorCreak();
          global.HL.UI.toast('⏱️ The Timed Archive Gate slammed shut!');
        }
      }

      // Distractions decay
      for (let i = this.distractions.length - 1; i >= 0; i--) {
        this.distractions[i].timer -= dt;
        if (this.distractions[i].timer <= 0) this.distractions.splice(i, 1);
      }

      // Player movement
      const inputVec = global.HL.Controls.getMovementVector();
      this.player.update(dt, inputVec, this.currentLevel, this.worldState, global.HL.Audio, this.currentLevel.batteryDrainMult);

      // Floor traps check (Level 3)
      if (!this.player.isHiding && this.trapCooldown <= 0) {
        const ptx = Math.floor(this.player.x / T);
        const pty = Math.floor(this.player.y / T);
        if (this.currentLevel.grid[pty] && this.currentLevel.grid[pty][ptx] === 11) {
          this.trapCooldown = 2.6;
          this._damagePlayer(1, 'Stepped on a rusted floor trap!');
          this.ghosts.forEach((g) => g.hearNoise(this.player.x, this.player.y, 1.3));
        }
      }

      // Update ghosts & compute danger proximity
      let nearestDist = 999;
      let anyChasing = false;
      for (let i = 0; i < this.ghosts.length; i++) {
        const g = this.ghosts[i];
        g.update(dt, this.player, this.currentLevel, this.worldState, this.distractions, global.HL.Audio, () => {
          this._damagePlayer(1, 'The ghost slashed you in the dark!');
        });
        const d = Math.hypot(g.x - this.player.x, g.y - this.player.y);
        if (d < nearestDist) nearestDist = d;
        if (g.state === 'CHASE') anyChasing = true;
      }

      const danger = anyChasing ? 1.0 : Math.max(0, Math.min(1, 1 - (nearestDist - 40) / 210));
      global.HL.Audio.updateAmbience(dt, danger, true);

      // Update floating dust particles
      for (let i = 0; i < this.particles.length; i++) {
        const pt = this.particles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        if (pt.y < 0) pt.y = this.currentLevel.height * T;
        if (pt.x < 0) pt.x = this.currentLevel.width * T;
        if (pt.x > this.currentLevel.width * T) pt.x = 0;
      }

      // Camera smooth follow
      const worldW = this.currentLevel.width * T;
      const worldH = this.currentLevel.height * T;
      const targetCamX = Math.max(0, Math.min(worldW - this.viewW, this.player.x - this.viewW / 2));
      const targetCamY = Math.max(0, Math.min(worldH - this.viewH, this.player.y - this.viewH / 2));
      this.cameraX += (targetCamX - this.cameraX) * Math.min(1, dt * 8);
      this.cameraY += (targetCamY - this.cameraY) * Math.min(1, dt * 8);

      // Context prompt
      this.nearbyTarget = this._findNearestTarget();
      let prompt = '';
      if (this.player.isHiding) {
        prompt = 'Tap HIDE or USE to step out';
      } else if (this.nearbyTarget) {
        prompt = '✋ USE: ' + (this.nearbyTarget.name || this.nearbyTarget.title || this.nearbyTarget.bookTitle || this.nearbyTarget.label || 'Interact');
      } else {
        const hs = this._findNearestHideSpot();
        if (hs) prompt = `🚪 HIDE inside ${hs.kind}`;
      }

      global.HL.UI.updateHUD({
        player: this.player,
        level: this.currentLevel,
        inventory: this.inventory,
        ghosts: this.ghosts,
        timeSurvived: this.stats.timeSurvived,
        timedDoorRemaining: this.worldState.timedGateTimer,
        interactPrompt: prompt
      });
    },

    _damagePlayer(amount, msg) {
      if (!this.player.takeDamage(amount)) return;
      this.screenShake = 8;
      this.damageFlash = 1;
      if (this.player.hp <= 0) {
        this.stats.deaths += 1;
        this.mode = 'gameover';
        global.HL.Controls.resetInputs();
        global.HL.Audio.playJumpScare();
        setTimeout(() => global.HL.Audio.playDefeat(), 450);
        global.HL.UI.showGameOver({
          booksCount: this.inventory.books.length,
          puzzlesCount: this.stats.puzzlesCount,
          timeSurvived: this.stats.timeSurvived,
          deaths: this.stats.deaths
        });
      } else {
        global.HL.Audio.playHurt();
        global.HL.UI.toast(`💔 ${msg} (${this.player.hp} lives left)`);
      }
    },

    // =====================================================
    // RENDERING PIPELINE
    // =====================================================
    _render(timeSec) {
      const ctx = this.ctx;
      if (this.mode === 'menu' || !this.currentLevel) {
        this._renderMenuBackdrop(ctx, timeSec);
        return;
      }

      ctx.fillStyle = '#050810';
      ctx.fillRect(0, 0, this.viewW, this.viewH);

      ctx.save();
      const shakeX = this.screenShake > 0 ? (Math.random() - 0.5) * this.screenShake : 0;
      const shakeY = this.screenShake > 0 ? (Math.random() - 0.5) * this.screenShake : 0;
      ctx.translate(-Math.round(this.cameraX + shakeX), -Math.round(this.cameraY + shakeY));

      this._drawTiles(ctx, timeSec);
      this._drawInteractables(ctx, timeSec);
      this._drawDistractions(ctx, timeSec);
      this._drawPlayer(ctx);
      this._drawGhosts(ctx, timeSec);
      this._drawParticles(ctx);

      ctx.restore();

      // Dynamic darkness & flashlight lighting overlay
      this._renderLighting(ctx, timeSec);

      // Damage crimson vignette
      if (this.damageFlash > 0) {
        ctx.fillStyle = `rgba(220, 38, 38, ${(this.damageFlash * 0.42).toFixed(2)})`;
        ctx.fillRect(0, 0, this.viewW, this.viewH);
      }

      // Optional compact minimap radar
      if (global.HL.Save.getSettings().showMinimap !== false && this.mode === 'playing') {
        this._renderMinimap(ctx);
      }
    },

    _renderMenuBackdrop(ctx, t) {
      const g = ctx.createLinearGradient(0, 0, 0, this.viewH);
      g.addColorStop(0, '#050914');
      g.addColorStop(1, '#0d182e');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, this.viewW, this.viewH);

      // Bookshelf silhouettes
      ctx.fillStyle = '#09101f';
      for (let x = 20; x < this.viewW; x += 90) {
        ctx.fillRect(x, 40, 56, this.viewH - 40);
      }
      // Subtle floating ghost silhouette & particles
      const gx = this.viewW * 0.78 + Math.sin(t * 0.9) * 18;
      const gy = this.viewH * 0.45 + Math.cos(t * 1.3) * 12;
      ctx.fillStyle = 'rgba(143, 168, 200, 0.16)';
      ctx.beginPath();
      ctx.arc(gx, gy, 28, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(239, 68, 68, 0.75)';
      ctx.fillRect(gx - 9, gy - 4, 5, 4);
      ctx.fillRect(gx + 4, gy - 4, 5, 4);

      ctx.fillStyle = 'rgba(148, 197, 255, 0.25)';
      for (let i = 0; i < 24; i++) {
        const px = ((i * 53 + t * 14) % this.viewW);
        const py = ((i * 37 + Math.sin(t + i) * 15) % this.viewH);
        ctx.fillRect(px, py, 2, 2);
      }
    },

    _drawTiles(ctx, timeSec) {
      const lvl = this.currentLevel;
      const startTx = Math.max(0, Math.floor(this.cameraX / T));
      const endTx = Math.min(lvl.width - 1, Math.ceil((this.cameraX + this.viewW) / T));
      const startTy = Math.max(0, Math.floor(this.cameraY / T));
      const endTy = Math.min(lvl.height - 1, Math.ceil((this.cameraY + this.viewH) / T));

      const tilesImg = this.sprites.tiles;

      for (let ty = startTy; ty <= endTy; ty++) {
        for (let tx = startTx; tx <= endTx; tx++) {
          const tile = lvl.grid[ty][tx];
          const px = tx * T;
          const py = ty * T;
          const key = tx + ',' + ty;
          const isOpen = Boolean(this.worldState.openTiles[key]);

          if (tilesImg && tilesImg.complete && tile <= 12) {
            let drawIdx = tile;
            if ((tile === 8 || tile === 12) && isOpen) drawIdx = 9;
            const sx = (drawIdx % 8) * 32;
            const sy = Math.floor(drawIdx / 8) * 32;
            ctx.drawImage(tilesImg, sx, sy, 32, 32, px, py, T, T);
          } else {
            this._drawFallbackTile(ctx, tile, px, py, isOpen);
          }

          // Secret bookshelf & Timed gate custom overlays
          if (tile === 13) {
            if (isOpen) {
              ctx.fillStyle = '#18202c';
              ctx.fillRect(px, py, T, T);
              ctx.fillStyle = 'rgba(56, 189, 248, 0.2)';
              ctx.fillRect(px + 2, py + 2, T - 4, T - 4);
            } else {
              this._drawFallbackTile(ctx, 5, px, py, false);
              ctx.fillStyle = 'rgba(168, 85, 247, 0.25)';
              ctx.fillRect(px + 4, py + 4, T - 8, 4);
            }
          } else if (tile === 14) {
            if (isOpen) {
              ctx.fillStyle = '#18202c';
              ctx.fillRect(px, py, T, T);
            } else {
              ctx.fillStyle = '#334155';
              ctx.fillRect(px, py, T, T);
              ctx.fillStyle = '#f59e0b';
              for (let bx = 4; bx < 28; bx += 7) {
                ctx.fillRect(px + bx, py + 2, 3, T - 4);
              }
            }
          } else if (tile === 11) {
            // Subtle floor trap glint
            const glint = 0.4 + 0.35 * Math.sin(timeSec * 4 + tx);
            ctx.fillStyle = `rgba(225, 29, 72, ${glint.toFixed(2)})`;
            ctx.fillRect(px + 8, py + 8, 4, 4);
            ctx.fillRect(px + 20, py + 20, 4, 4);
          }
        }
      }
    },

    _drawFallbackTile(ctx, tile, px, py, isOpen) {
      if (tile === 0) {
        ctx.fillStyle = '#1a202c';
        ctx.fillRect(px, py, T, T);
      } else if (tile === 1) {
        ctx.fillStyle = '#2d1e33';
        ctx.fillRect(px, py, T, T);
      } else if (tile === 2) {
        ctx.fillStyle = '#181f29';
        ctx.fillRect(px, py, T, T);
      } else if (tile === 3) {
        ctx.fillStyle = '#14242b';
        ctx.fillRect(px, py, T, T);
      } else if (tile === 4) {
        ctx.fillStyle = '#273245';
        ctx.fillRect(px, py, T, T);
        ctx.fillStyle = '#1b2433';
        ctx.fillRect(px, py + 22, T, 10);
      } else if (tile === 5) {
        ctx.fillStyle = '#362419';
        ctx.fillRect(px, py, T, T);
        ctx.fillStyle = '#7a2e2e';
        ctx.fillRect(px + 4, py + 6, 24, 7);
        ctx.fillStyle = '#3c4f76';
        ctx.fillRect(px + 4, py + 17, 24, 7);
      } else if (tile === 6) {
        ctx.fillStyle = '#111827';
        ctx.fillRect(px, py, T, T);
        ctx.fillStyle = '#3b82f6';
        ctx.fillRect(px + 13, py + 6, 6, 16);
      } else if (tile === 7) {
        ctx.fillStyle = '#3b281e';
        ctx.fillRect(px, py, T, T);
        ctx.fillStyle = '#fbbf24';
        ctx.fillRect(px + 14, py + 14, 4, 4);
      } else if (tile === 8) {
        ctx.fillStyle = isOpen ? '#1a202c' : '#6b2d2b';
        ctx.fillRect(px, py, T, T);
      } else if (tile === 10) {
        ctx.fillStyle = '#1a202c';
        ctx.fillRect(px, py, T, T);
        ctx.fillStyle = '#5c4033';
        ctx.fillRect(px + 3, py + 6, 26, 20);
      } else if (tile === 12) {
        ctx.fillStyle = '#166534';
        ctx.fillRect(px + 2, py + 2, T - 4, T - 4);
      }
    },

    _drawInteractables(ctx, t) {
      const itemsImg = this.sprites.items;
      const lvl = this.currentLevel;

      for (let i = 0; i < lvl.interactables.length; i++) {
        const obj = lvl.interactables[i];
        if (this.worldState.collectedIds[obj.id]) continue;
        if (obj.kind === 'puzzle' && this.worldState.solvedPuzzles[obj.puzzleId]) continue;
        if (obj.kind === 'door') continue;

        const px = obj.tx * T + 4;
        const py = obj.ty * T + 4 + Math.sin(t * 3 + i) * 1.5;

        // Subtle highlight aura
        ctx.fillStyle = obj.kind === 'book' ? 'rgba(168, 85, 247, 0.25)' : 'rgba(56, 189, 248, 0.18)';
        ctx.beginPath();
        ctx.arc(obj.tx * T + 16, obj.ty * T + 16, 12, 0, Math.PI * 2);
        ctx.fill();

        if (itemsImg && itemsImg.complete && obj.spriteIdx != null) {
          ctx.drawImage(itemsImg, obj.spriteIdx * 24, 0, 24, 24, px, py, 24, 24);
        } else {
          ctx.fillStyle = obj.kind === 'book' ? '#a855f7' : '#38bdf8';
          ctx.fillRect(px + 4, py + 4, 16, 16);
        }
      }
    },

    _drawDistractions(ctx, t) {
      for (let i = 0; i < this.distractions.length; i++) {
        const d = this.distractions[i];
        const ring = ((t * 4) % 1) * 34;
        ctx.strokeStyle = `rgba(251, 191, 36, ${(1 - ring / 34) * 0.7})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(d.x, d.y, ring, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = '#fbbf24';
        ctx.beginPath();
        ctx.arc(d.x, d.y, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    },

    _drawPlayer(ctx) {
      const p = this.player;
      if (p.invulnTimer > 0 && Math.floor(p.invulnTimer * 12) % 2 === 0) return;

      ctx.save();
      if (p.isHiding) ctx.globalAlpha = 0.55;

      const img = this.sprites.char;
      if (img && img.complete) {
        const sx = p.animFrame * 32;
        const sy = p.dir * 32;
        ctx.drawImage(img, sx, sy, 32, 32, Math.round(p.x - 16), Math.round(p.y - 16), 32, 32);
      } else {
        ctx.fillStyle = '#415a77';
        ctx.fillRect(p.x - 8, p.y - 8, 16, 16);
        ctx.fillStyle = '#e0b596';
        ctx.fillRect(p.x - 6, p.y - 12, 12, 8);
      }
      ctx.restore();
    },

    _drawGhosts(ctx, t) {
      const img = this.sprites.ghost;
      for (let i = 0; i < this.ghosts.length; i++) {
        const g = this.ghosts[i];
        let stateRow = 0;
        if (g.state === 'DETECTION' || g.state === 'INVESTIGATE' || g.state === 'SEARCH') stateRow = 1;
        else if (g.state === 'CHASE') stateRow = 2;
        else if (g.state === 'AMBUSH') stateRow = 3;

        ctx.save();
        ctx.globalAlpha = g.alpha;
        const bob = Math.sin(t * 5 + i) * 2;
        if (img && img.complete) {
          ctx.drawImage(img, g.animFrame * 32, stateRow * 32, 32, 32, Math.round(g.x - 16), Math.round(g.y - 16 + bob), 32, 32);
        } else {
          ctx.fillStyle = stateRow === 2 ? '#ef4444' : '#8fa8c8';
          ctx.beginPath();
          ctx.arc(g.x, g.y + bob, 11, 0, Math.PI * 2);
          ctx.fill();
        }

        // State indicator icon above ghost
        if (g.state === 'CHASE' || g.state === 'DETECTION') {
          ctx.fillStyle = g.state === 'CHASE' ? '#ef4444' : '#facc15';
          ctx.font = 'bold 13px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(g.state === 'CHASE' ? '!!' : '!', g.x, g.y - 18);
        } else if (g.state === 'SEARCH' || g.state === 'INVESTIGATE') {
          ctx.fillStyle = '#93c5fd';
          ctx.font = 'bold 12px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('?', g.x, g.y - 18);
        }
        ctx.restore();
      }
    },

    _drawParticles(ctx) {
      ctx.fillStyle = 'rgba(186, 230, 253, 0.25)';
      for (let i = 0; i < this.particles.length; i++) {
        const pt = this.particles[i];
        ctx.fillRect(pt.x, pt.y, pt.size, pt.size);
      }
    },

    _renderLighting(ctx, timeSec) {
      const lctx = this.lightCtx;
      const lvl = this.currentLevel;
      const p = this.player;

      lctx.globalCompositeOperation = 'source-over';
      lctx.clearRect(0, 0, this.viewW, this.viewH);
      lctx.fillStyle = `rgba(3, 6, 14, ${lvl.ambientDarkness})`;
      lctx.fillRect(0, 0, this.viewW, this.viewH);

      lctx.globalCompositeOperation = 'destination-out';

      const px = p.x - this.cameraX;
      const py = p.y - this.cameraY;

      // Player close ambient vision
      const ambRad = p.isHiding ? 44 : 62;
      const ambGrad = lctx.createRadialGradient(px, py, 6, px, py, ambRad);
      ambGrad.addColorStop(0, 'rgba(255,255,255,0.92)');
      ambGrad.addColorStop(1, 'rgba(255,255,255,0)');
      lctx.fillStyle = ambGrad;
      lctx.beginPath();
      lctx.arc(px, py, ambRad, 0, Math.PI * 2);
      lctx.fill();

      // Dynamic Flashlight Cone
      if (p.hasFlashlight && p.flashlightOn && p.battery > 0) {
        const flicker = p.battery < 18 && Math.sin(timeSec * 29) > 0.5 ? 0.4 : 1.0;
        const coneLen = 195;
        const spread = 0.44;
        const coneGrad = lctx.createRadialGradient(px, py, 8, px, py, coneLen);
        coneGrad.addColorStop(0, `rgba(255,255,255,${0.98 * flicker})`);
        coneGrad.addColorStop(0.65, `rgba(255,255,255,${0.7 * flicker})`);
        coneGrad.addColorStop(1, 'rgba(255,255,255,0)');
        lctx.fillStyle = coneGrad;
        lctx.beginPath();
        lctx.moveTo(px, py);
        lctx.arc(px, py, coneLen, p.facingAngle - spread, p.facingAngle + spread);
        lctx.closePath();
        lctx.fill();
      }

      // Faint eerie glow on ghosts & exit door so player has tense visual cues
      const ex = lvl.exitTile.tx * T + 16 - this.cameraX;
      const ey = lvl.exitTile.ty * T + 16 - this.cameraY;
      const exGrad = lctx.createRadialGradient(ex, ey, 4, ex, ey, 46);
      exGrad.addColorStop(0, 'rgba(255,255,255,0.45)');
      exGrad.addColorStop(1, 'rgba(255,255,255,0)');
      lctx.fillStyle = exGrad;
      lctx.beginPath();
      lctx.arc(ex, ey, 46, 0, Math.PI * 2);
      lctx.fill();

      // Flickering wall sconces / interactables
      lvl.interactables.forEach((obj, idx) => {
        if (this.worldState.collectedIds[obj.id]) return;
        if (obj.kind === 'book' || obj.kind === 'rune' || obj.kind === 'puzzle') {
          const ix = obj.tx * T + 16 - this.cameraX;
          const iy = obj.ty * T + 16 - this.cameraY;
          const flick = 24 + Math.sin(timeSec * 7 + idx * 3) * 4;
          const ig = lctx.createRadialGradient(ix, iy, 2, ix, iy, flick);
          ig.addColorStop(0, 'rgba(255,255,255,0.42)');
          ig.addColorStop(1, 'rgba(255,255,255,0)');
          lctx.fillStyle = ig;
          lctx.beginPath();
          lctx.arc(ix, iy, flick, 0, Math.PI * 2);
          lctx.fill();
        }
      });

      ctx.drawImage(this.lightCanvas, 0, 0);

      // Subtle warm flashlight tint
      if (p.hasFlashlight && p.flashlightOn && p.battery > 0) {
        ctx.save();
        ctx.fillStyle = 'rgba(253, 224, 71, 0.06)';
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.arc(px, py, 180, p.facingAngle - 0.42, p.facingAngle + 0.42);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    },

    _renderMinimap(ctx) {
      const lvl = this.currentLevel;
      const scale = 3;
      const mw = lvl.width * scale;
      const mh = lvl.height * scale;
      const mx = this.viewW - mw - 12;
      const my = 54;

      ctx.save();
      ctx.fillStyle = 'rgba(5, 10, 20, 0.75)';
      ctx.fillRect(mx - 2, my - 2, mw + 4, mh + 4);
      ctx.strokeStyle = 'rgba(100, 160, 220, 0.35)';
      ctx.strokeRect(mx - 2, my - 2, mw + 4, mh + 4);

      for (let ty = 0; ty < lvl.height; ty++) {
        for (let tx = 0; tx < lvl.width; tx++) {
          const tile = lvl.grid[ty][tx];
          if (tile === 4 || tile === 5) {
            ctx.fillStyle = '#334155';
            ctx.fillRect(mx + tx * scale, my + ty * scale, scale, scale);
          } else if (tile === 12) {
            ctx.fillStyle = '#22c55e';
            ctx.fillRect(mx + tx * scale, my + ty * scale, scale, scale);
          }
        }
      }

      // Player dot
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(mx + Math.floor(this.player.x / T) * scale, my + Math.floor(this.player.y / T) * scale, scale + 1, scale + 1);

      // Nearby ghost blip when close
      this.ghosts.forEach((g) => {
        if (Math.hypot(g.x - this.player.x, g.y - this.player.y) < 220) {
          ctx.fillStyle = '#ef4444';
          ctx.fillRect(mx + Math.floor(g.x / T) * scale, my + Math.floor(g.y / T) * scale, scale + 1, scale + 1);
        }
      });
      ctx.restore();
    }
  };

  global.HL = global.HL || {};
  global.HL.Game = Game;

  window.addEventListener('DOMContentLoaded', () => {
    Game.init();
  });
})(window);
