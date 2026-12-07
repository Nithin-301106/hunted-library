(function (global) {
  'use strict';

  function formatTime(sec) {
    const s = Math.max(0, Math.floor(sec || 0));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return String(m).padStart(2, '0') + ':' + String(r).padStart(2, '0');
  }

  const UIManager = {
    game: null,
    prevScreenForSettings: 'menu',
    noteQueue: [],
    noteCallback: null,
    cutsceneIdx: 0,
    cutsceneTimer: null,

    init(game) {
      this.game = game;
      this._bindScreens();
      this._checkOrientation();
      window.addEventListener('resize', () => this._checkOrientation());
    },

    _checkOrientation() {
      const notice = document.getElementById('rotate-notice');
      if (!notice || notice.dataset.dismissed === '1') return;
      const isPortrait = window.innerHeight > window.innerWidth && window.innerWidth < 760;
      notice.classList.toggle('hidden', !isPortrait);
    },

    _bindScreens() {
      const g = this.game;

      document.getElementById('btn-dismiss-rotate').onclick = () => {
        const notice = document.getElementById('rotate-notice');
        notice.dataset.dismissed = '1';
        notice.classList.add('hidden');
      };

      document.getElementById('btn-start-game').onclick = () => {
        global.HL.Audio.unlock();
        g.startNewGame();
      };

      document.getElementById('btn-continue-game').onclick = () => {
        global.HL.Audio.unlock();
        g.continueGame();
      };

      document.getElementById('btn-level-select').onclick = () => {
        this.renderLevelSelect();
        this.showScreen('levels');
      };

      document.getElementById('btn-instructions').onclick = () => this.showScreen('instructions');

      document.getElementById('btn-settings').onclick = () => {
        this.prevScreenForSettings = 'menu';
        this.syncSettingsInputs();
        this.showScreen('settings');
      };

      document.getElementById('btn-pause-settings').onclick = () => {
        this.prevScreenForSettings = 'pause';
        this.syncSettingsInputs();
        this.showScreen('settings');
      };

      document.querySelectorAll('.close-btn[data-back]').forEach((btn) => {
        btn.onclick = () => {
          const target = btn.getAttribute('data-back');
          if (target === 'prev') {
            this.showScreen(this.prevScreenForSettings);
          } else {
            this.showScreen(target);
          }
        };
      });

      // Settings bindings
      const bindRange = (id, key) => {
        const el = document.getElementById(id);
        el.oninput = () => {
          const val = Number(el.value);
          global.HL.Save.updateSettings({ [key]: val });
          global.HL.Audio.applySettings(global.HL.Save.getSettings());
          if (key === 'touchOpacity') {
            document.documentElement.style.setProperty('--touch-opacity', (val / 100).toFixed(2));
          }
        };
      };
      bindRange('opt-master-vol', 'masterVol');
      bindRange('opt-music-vol', 'musicVol');
      bindRange('opt-sfx-vol', 'sfxVol');
      bindRange('opt-touch-opacity', 'touchOpacity');

      document.getElementById('opt-mute').onchange = (e) => {
        global.HL.Save.updateSettings({ muted: e.target.checked });
        global.HL.Audio.applySettings(global.HL.Save.getSettings());
      };

      document.getElementById('opt-minimap').onchange = (e) => {
        global.HL.Save.updateSettings({ showMinimap: e.target.checked });
      };

      document.getElementById('btn-reset-save').onclick = () => {
        global.HL.Save.resetAll();
        this.syncSettingsInputs();
        this.refreshMenu();
        this.toast('Save data cleared.');
      };

      // Pause & Game Over
      document.getElementById('btn-resume').onclick = () => g.resumeGame();
      document.getElementById('btn-restart-checkpoint').onclick = () => g.retryCheckpoint();
      document.getElementById('btn-restart-level').onclick = () => g.restartCurrentLevel();
      document.getElementById('btn-pause-menu').onclick = () => g.returnToMenu();

      document.getElementById('btn-retry-checkpoint').onclick = () => g.retryCheckpoint();
      document.getElementById('btn-retry-level').onclick = () => g.restartCurrentLevel();
      document.getElementById('btn-gameover-menu').onclick = () => g.returnToMenu();

      // Inventory & Note & Puzzle close
      document.getElementById('btn-close-inventory').onclick = () => g.closeInventory();
      document.getElementById('btn-close-puzzle').onclick = () => g.closePuzzle();

      const closeNote = () => this._advanceNote();
      document.getElementById('btn-close-note').onclick = closeNote;
      document.getElementById('btn-note-ok').onclick = closeNote;

      // Victory
      document.getElementById('btn-victory-replay').onclick = () => g.startNewGame();
      document.getElementById('btn-victory-menu').onclick = () => g.returnToMenu();

      // Cutscene next
      document.getElementById('btn-cutscene-next').onclick = () => this._nextCutsceneSlide();
    },

    syncSettingsInputs() {
      const s = global.HL.Save.getSettings();
      document.getElementById('opt-master-vol').value = s.masterVol;
      document.getElementById('opt-music-vol').value = s.musicVol;
      document.getElementById('opt-sfx-vol').value = s.sfxVol;
      document.getElementById('opt-mute').checked = Boolean(s.muted);
      document.getElementById('opt-touch-opacity').value = s.touchOpacity;
      document.getElementById('opt-minimap').checked = s.showMinimap !== false;
      document.documentElement.style.setProperty('--touch-opacity', (s.touchOpacity / 100).toFixed(2));
    },

    refreshMenu() {
      const save = global.HL.Save;
      const contBtn = document.getElementById('btn-continue-game');
      contBtn.disabled = !save.hasActiveRun();

      const summary = document.getElementById('menu-progress-summary');
      const pct = save.getCompletionPercentage();
      if (save.hasActiveRun() || save.data.completedLevels.length > 0) {
        const lvl = save.hasActiveRun() ? save.data.activeRun.levelId : save.data.unlockedLevel;
        summary.textContent = `Unlocked Floor ${lvl}/4 • Books: ${save.data.stats.booksCollected}/5 • Completion: ${pct}%`;
        summary.classList.remove('hidden');
      } else {
        summary.classList.add('hidden');
      }
    },

    showScreen(name) {
      const screens = ['menu', 'levels', 'settings', 'instructions', 'inventory', 'puzzle', 'note', 'pause', 'gameover', 'cutscene', 'victory'];
      screens.forEach((id) => {
        const el = document.getElementById('screen-' + id);
        if (el) el.classList.toggle('hidden', id !== name);
      });
      const hud = document.getElementById('hud');
      if (hud) {
        const showHud = (name === 'hud' || name === 'inventory' || name === 'puzzle' || name === 'note');
        hud.classList.toggle('hidden', !showHud);
      }
      if (name === 'menu') this.refreshMenu();
    },

    renderLevelSelect() {
      const grid = document.getElementById('level-grid');
      grid.innerHTML = '';
      const levels = global.HL.buildLevels();
      const saveData = global.HL.Save.data;

      [1, 2, 3, 4].forEach((id) => {
        const lvl = levels[id];
        const unlocked = id <= saveData.unlockedLevel;
        const cleared = saveData.completedLevels.includes(id);

        const card = document.createElement('div');
        card.className = 'level-card' + (unlocked ? '' : ' locked');
        card.innerHTML = `
          <div class="level-meta">
            <span>${lvl.difficulty}</span>
            <span>${cleared ? '✓ CLEARED' : (unlocked ? 'UNLOCKED' : '🔒 LOCKED')}</span>
          </div>
          <h3>${lvl.name}</h3>
          <p>${lvl.subtitle}</p>
        `;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'menu-btn small' + (unlocked ? ' accent' : '');
        btn.disabled = !unlocked;
        btn.textContent = unlocked ? `ENTER FLOOR ${id}` : 'LOCKED';
        btn.onclick = () => {
          global.HL.Audio.unlock();
          this.game.startLevelFromSelect(id);
        };
        card.appendChild(btn);
        grid.appendChild(card);
      });
    },

    updateHUD(state) {
      const { player, level, inventory, ghosts, timeSurvived, timedDoorRemaining, interactPrompt } = state;

      // Hearts
      const heartsEl = document.getElementById('hud-hearts');
      let hStr = '';
      for (let i = 0; i < player.maxHp; i++) {
        hStr += i < player.hp ? '❤️' : '🖤';
      }
      heartsEl.textContent = hStr;

      // Battery & Stamina
      const batPct = Math.round(player.battery);
      const batBar = document.getElementById('hud-battery-bar');
      batBar.style.width = batPct + '%';
      batBar.style.background = batPct < 25 ? 'linear-gradient(90deg, #dc2626, #f87171)' : 'linear-gradient(90deg, #eab308, #fde047)';
      document.getElementById('hud-battery-text').textContent = player.hasFlashlight ? (batPct + '%') : 'NONE';
      document.getElementById('hud-stamina-bar').style.width = Math.round(player.stamina) + '%';

      // Books & Timer & Objective
      document.getElementById('hud-books-count').textContent = `${inventory.books.length}/5`;
      document.getElementById('hud-timer').textContent = formatTime(timeSurvived);
      document.getElementById('hud-level-name').textContent = level.name;
      document.getElementById('hud-objective').textContent = state.objectiveText || level.objectiveDefault;

      // Distraction count
      document.getElementById('distract-count').textContent = inventory.getCount('bell');

      // Flashlight button active visual
      const fBtn = document.getElementById('btn-flashlight');
      if (fBtn) fBtn.classList.toggle('active', player.flashlightOn);

      // Hiding pill
      document.getElementById('hiding-pill').classList.toggle('hidden', !player.isHiding);

      // Timed door pill
      const timedEl = document.getElementById('timed-door-pill');
      if (timedDoorRemaining > 0) {
        timedEl.textContent = `⏱️ TIMED GATE OPEN: ${Math.ceil(timedDoorRemaining)}s`;
        timedEl.classList.remove('hidden');
      } else {
        timedEl.classList.add('hidden');
      }

      // Ghost alert pill
      const ghostEl = document.getElementById('ghost-status-pill');
      let topAlert = '';
      ghosts.forEach((g) => {
        if (g.state === 'CHASE') topAlert = '👻 GHOST CHASING YOU!';
        else if (g.state === 'AMBUSH' && !topAlert) topAlert = '👁️ SOMETHING EMERGED NEARBY!';
        else if (g.state === 'DETECTION' && !topAlert) topAlert = '⚠️ GHOST SPOTTED MOVEMENT!';
        else if ((g.state === 'SEARCH' || g.state === 'INVESTIGATE') && !topAlert) topAlert = '👂 GHOST INVESTIGATING...';
      });
      if (topAlert) {
        ghostEl.textContent = topAlert;
        ghostEl.classList.remove('hidden');
      } else {
        ghostEl.classList.add('hidden');
      }

      // Context prompt
      const pEl = document.getElementById('interact-prompt');
      if (interactPrompt) {
        pEl.textContent = interactPrompt;
        pEl.classList.remove('hidden');
      } else {
        pEl.classList.add('hidden');
      }
    },

    renderInventory(inventory, player) {
      document.getElementById('inv-books-label').textContent = `${inventory.books.length}/5`;
      const grid = document.getElementById('inv-items-grid');
      grid.innerHTML = '';

      const items = inventory.getAllDisplayItems();
      if (items.length === 0) {
        grid.innerHTML = '<p style="font-size:12px;color:#94a3b8;">Backpack is empty.</p>';
      } else {
        items.forEach((item) => {
          const box = document.createElement('div');
          box.className = 'inv-item';
          box.innerHTML = `
            <div class="ico">${item.icon}</div>
            <strong>${item.name}${item.count > 1 ? ' ×' + item.count : ''}</strong>
            <div style="font-size:10px;color:#94a3b8;margin-top:3px;">${item.desc}</div>
          `;
          if (item.id === 'battery' || item.id === 'medkit') {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'menu-btn accent small';
            btn.style.marginTop = '6px';
            btn.textContent = 'USE';
            btn.onclick = () => {
              if (item.id === 'battery') {
                if (player.battery >= 99) {
                  this.toast('Flashlight battery is already full.');
                  return;
                }
                inventory.consumeItem('battery', 1);
                player.battery = Math.min(100, player.battery + 45);
                global.HL.Audio.playPickup();
                this.toast('Battery recharged (+45%).');
              } else if (item.id === 'medkit') {
                if (player.hp >= player.maxHp) {
                  this.toast('Health is already full.');
                  return;
                }
                inventory.consumeItem('medkit', 1);
                player.hp = Math.min(player.maxHp, player.hp + 1);
                global.HL.Audio.playPickup();
                this.toast('Restored +1 Heart!');
              }
              this.renderInventory(inventory, player);
            };
            box.appendChild(btn);
          }
          grid.appendChild(box);
        });
      }

      const notesEl = document.getElementById('inv-notes-list');
      notesEl.innerHTML = '';
      if (inventory.notes.length === 0) {
        notesEl.innerHTML = '<p style="font-size:12px;color:#94a3b8;">No clues or notes collected yet.</p>';
      } else {
        inventory.notes.forEach((n) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'note-item';
          btn.innerHTML = `<strong>📜 ${n.title}</strong><span>Tap to read</span>`;
          btn.onclick = () => this.showNote(n.title, n.text);
          notesEl.appendChild(btn);
        });
      }
    },

    showNote(title, text, onClose) {
      document.getElementById('note-title').textContent = title;
      document.getElementById('note-content').textContent = text;
      this.noteCallback = onClose || null;
      if (this.game.mode === 'playing') this.game.pauseForModal(true);
      document.getElementById('screen-note').classList.remove('hidden');
    },

    _advanceNote() {
      document.getElementById('screen-note').classList.add('hidden');
      if (this.game.mode === 'playing') this.game.pauseForModal(false);
      if (this.noteCallback) {
        const cb = this.noteCallback;
        this.noteCallback = null;
        cb();
      }
    },

    toast(msg) {
      const container = document.getElementById('toast-container');
      if (!container) return;
      const el = document.createElement('div');
      el.className = 'toast';
      el.textContent = msg;
      container.appendChild(el);
      setTimeout(() => {
        if (el.parentNode) el.parentNode.removeChild(el);
      }, 2800);
    },

    showGameOver(stats) {
      document.getElementById('gameover-stats').innerHTML = `
        <div class="stat-box">Ancient Books<strong>${stats.booksCount}/5</strong></div>
        <div class="stat-box">Puzzles Solved<strong>${stats.puzzlesCount}/8</strong></div>
        <div class="stat-box">Time Survived<strong>${formatTime(stats.timeSurvived)}</strong></div>
        <div class="stat-box">Deaths<strong>${stats.deaths}</strong></div>
      `;
      this.showScreen('gameover');
    },

    playEndingCutscene(stats, onDone) {
      this.cutsceneIdx = 0;
      this._endingStats = stats;
      this._endingDone = onDone;
      this.showScreen('cutscene');
      this._drawCutsceneSlide(0);
    },

    _nextCutsceneSlide() {
      this.cutsceneIdx += 1;
      if (this.cutsceneIdx >= 3) {
        this.showVictory(this._endingStats);
        if (this._endingDone) this._endingDone();
      } else {
        this._drawCutsceneSlide(this.cutsceneIdx);
      }
    },

    _drawCutsceneSlide(idx) {
      const canvas = document.getElementById('cutscene-canvas');
      const ctx = canvas.getContext('2d');
      const caption = document.getElementById('cutscene-caption');
      const btn = document.getElementById('btn-cutscene-next');
      const w = canvas.width;
      const h = canvas.height;

      ctx.fillStyle = '#050811';
      ctx.fillRect(0, 0, w, h);

      if (idx === 0) {
        // Scene 1: Escaping into moonlight with Maya
        const grad = ctx.createLinearGradient(0, 0, 0, h);
        grad.addColorStop(0, '#0b1930');
        grad.addColorStop(1, '#111827');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);

        // Full moon
        ctx.fillStyle = '#e2e8f0';
        ctx.beginPath();
        ctx.arc(520, 72, 34, 0, Math.PI * 2);
        ctx.fill();

        // Library facade & open gate
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(60, 90, 200, 190);
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(135, 190, 50, 90);

        // Ground
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(0, 280, w, 40);

        // Student + Maya running outside
        ctx.fillStyle = '#415a77';
        ctx.fillRect(320, 232, 18, 28);
        ctx.fillStyle = '#e0b596';
        ctx.fillRect(322, 214, 14, 16);

        ctx.fillStyle = '#9d4edd';
        ctx.fillRect(360, 234, 18, 26);
        ctx.fillStyle = '#e0b596';
        ctx.fillRect(362, 216, 14, 16);

        // Rain streaks
        ctx.strokeStyle = 'rgba(148,163,184,0.35)';
        for (let i = 0; i < 40; i++) {
          const rx = (i * 47) % w;
          const ry = (i * 71) % 270;
          ctx.beginPath();
          ctx.moveTo(rx, ry);
          ctx.lineTo(rx - 6, ry + 14);
          ctx.stroke();
        }
        caption.textContent = 'You burst out of the Emergency Exit into the midnight rain — Maya is waiting by the courtyard gate!';
        btn.textContent = 'NEXT ▸';
      } else if (idx === 1) {
        // Scene 2: Heavy haunted oak doors slamming shut
        ctx.fillStyle = '#090d18';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#273245';
        ctx.fillRect(160, 30, 320, 260);
        ctx.fillStyle = '#4a251d';
        ctx.fillRect(190, 55, 125, 235);
        ctx.fillRect(325, 55, 125, 235);
        // Iron chains & lock
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(190, 150);
        ctx.lineTo(450, 185);
        ctx.moveTo(190, 195);
        ctx.lineTo(450, 155);
        ctx.stroke();
        ctx.fillStyle = '#fbbf24';
        ctx.fillRect(306, 158, 28, 30);

        caption.textContent = 'Behind you, the heavy haunted library doors slam shut on their own — sealing the five ancient books inside.';
        btn.textContent = 'NEXT ▸';
      } else {
        // Scene 3: Upper window with glowing ghost eyes
        ctx.fillStyle = '#04070e';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#141d2e';
        ctx.fillRect(210, 40, 220, 240);
        ctx.fillStyle = '#060a13';
        ctx.fillRect(235, 65, 170, 190);
        // Window crossbars
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(316, 65, 8, 190);
        ctx.fillRect(235, 155, 170, 8);
        // Spectral silhouette & red eyes
        ctx.fillStyle = 'rgba(143,168,200,0.22)';
        ctx.beginPath();
        ctx.arc(320, 145, 44, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(298, 134, 12, 8);
        ctx.fillRect(330, 134, 12, 8);

        caption.textContent = 'High above in the darkened window, two crimson eyes flicker through the fog... The ghost may still be alive.';
        btn.textContent = 'VIEW VICTORY ▸';
      }
    },

    showVictory(stats) {
      const pct = global.HL.Save.getCompletionPercentage(stats);
      let rank = 'S';
      if (stats.deaths > 0 || stats.timeSurvived > 600) rank = 'A';
      if (stats.deaths >= 2 || stats.timeSurvived > 900) rank = 'B';
      if (stats.deaths >= 4) rank = 'C';

      document.getElementById('victory-stats').innerHTML = `
        <div class="stat-box">Completion Time<strong>${formatTime(stats.timeSurvived)}</strong></div>
        <div class="stat-box">Ancient Books<strong>${stats.booksCount}/5</strong></div>
        <div class="stat-box">Puzzles Solved<strong>${stats.puzzlesCount}/8</strong></div>
        <div class="stat-box">Deaths<strong>${stats.deaths}</strong></div>
        <div class="stat-box">Total Completion<strong>${pct}%</strong></div>
        <div class="stat-box">Survival Rank<strong>${rank}</strong></div>
      `;
      this.showScreen('victory');
    }
  };

  global.HL = global.HL || {};
  global.HL.UI = UIManager;
})(window);
