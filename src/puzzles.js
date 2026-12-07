(function (global) {
  'use strict';

  const PUZZLE_DEFS = {
    p1_reception_safe: {
      id: 'p1_reception_safe',
      type: 'keypad',
      title: 'Reception Safe Lock',
      desc: 'Enter the 3-digit code from the lobby clues (Clock, Candles, Lions).',
      code: '472',
      hint: 'Clock stopped at 4, 7 candles burned on the table, 2 stone lions guard the desk -> 472.',
      rewardText: 'Safe clicked open! Found Storage Room Key, Battery, and Brass Bell.'
    },
    p2_locker_code: {
      id: 'p2_locker_code',
      type: 'keypad',
      title: 'Restricted Locker Keypad',
      desc: 'Enter the 4-digit locker password found in the Storage & Restricted notes.',
      code: '3108',
      hint: 'Shelf 3, Row 1 (31) + August incident month (08) -> 3108.',
      rewardText: 'Locker opened! Recovered Ancient Book #2, Battery, and Brass Bell.'
    },
    p3_book_sequence: {
      id: 'p3_book_sequence',
      type: 'sequence',
      title: 'Forbidden Shelf Sequence',
      desc: 'Place the four tome emblems in chronological order to open the secret bookshelf.',
      options: ['Eclipse', 'Dawn', 'Void', 'Dusk'],
      answer: ['Dawn', 'Dusk', 'Eclipse', 'Void'],
      hint: 'Follow the day into darkness: Dawn -> Dusk -> Eclipse -> Void.',
      rewardText: 'Gears grind behind the shelf — a Secret Passage slid open!'
    },
    p4_basement_symbols: {
      id: 'p4_basement_symbols',
      type: 'symbols',
      title: 'Basement Hatch Symbol Seal',
      desc: 'Select the 3 hidden symbols etched around the Restricted Wing.',
      pool: ['👁️ Eye', '🔥 Flame', '👑 Crown', '💀 Skull', '🌙 Moon', '🗝️ Key'],
      answer: ['👁️ Eye', '🔥 Flame', '👑 Crown'],
      hint: 'Check the three glowing blue runes in the Restricted Wing: Eye, Flame, Crown.',
      rewardText: 'The seal shattered! Found Basement Iron Key.'
    },
    p5_lab_switches: {
      id: 'p5_lab_switches',
      type: 'world_switches',
      title: 'Three-Switch Conduit',
      desc: 'Activate Switches II -> III -> I in the Basement & Archives.',
      answer: ['sw_2', 'sw_3', 'sw_1'],
      hint: 'Archive Ledger reads: Second conduit first, Third second, First last (II -> III -> I).'
    },
    p6_lab_seal: {
      id: 'p6_lab_seal',
      type: 'symbols',
      title: 'Ancient Laboratory Vault',
      desc: 'Align the 3 Underground Archive symbols to unseal the vault.',
      pool: ['🐍 Serpent', '🌙 Moon', '🗝️ Key', '🔥 Flame', '⚖️ Scale', '👁️ Eye'],
      answer: ['🐍 Serpent', '🌙 Moon', '🗝️ Key'],
      hint: 'The three underground rune tablets show: Serpent, Moon, and Key.',
      rewardText: 'Vault unsealed! Recovered Ancient Book #4 & Librarian\'s Key.'
    },
    p7_diary_cipher: {
      id: 'p7_diary_cipher',
      type: 'keypad',
      title: "Librarian's Secret Combination",
      desc: "Decode the 4-digit year/cipher from the Librarian's Secret Diary.",
      code: '5931',
      hint: 'The diary underlines: 5 books, 9 nights, 3 locks, 1 soul -> 5931.',
      rewardText: 'Secret Escape Room unsealed! Found Ancient Book #5 & Emergency Exit Key.'
    },
    p8_exit_mechanism: {
      id: 'p8_exit_mechanism',
      type: 'sequence',
      title: 'Emergency Exit Ritual Override',
      desc: 'Insert the 5 Ancient Tomes in order (I to V) to unlock the Emergency Exit!',
      options: ['III: Ash', 'I: Shadows', 'V: Umbrae', 'II: Whispers', 'IV: Hollow'],
      answer: ['I: Shadows', 'II: Whispers', 'III: Ash', 'IV: Hollow', 'V: Umbrae'],
      hint: 'Place the five tomes from I to V: Shadows, Whispers, Ash, Hollow, Umbrae.',
      rewardText: 'EMERGENCY EXIT UNLOCKED! Run down the South-East corridor to escape!'
    }
  };

  class PuzzleManager {
    constructor() {
      this.activePuzzle = null;
      this.attempts = 0;
      this.openTime = 0;
      this.hintShown = false;
      this.currentInput = '';
      this.selectedList = [];
      this.onSolveCallback = null;
    }

    open(puzzleId, onSolve) {
      const def = PUZZLE_DEFS[puzzleId];
      if (!def || def.type === 'world_switches') return;
      this.activePuzzle = def;
      this.attempts = 0;
      this.openTime = Date.now();
      this.hintShown = false;
      this.currentInput = '';
      this.selectedList = [];
      this.onSolveCallback = onSolve;
      this._renderModal();
    }

    close() {
      this.activePuzzle = null;
      const screen = document.getElementById('screen-puzzle');
      if (screen) screen.classList.add('hidden');
    }

    _renderModal() {
      const p = this.activePuzzle;
      if (!p) return;
      const screen = document.getElementById('screen-puzzle');
      const titleEl = document.getElementById('puzzle-title');
      const descEl = document.getElementById('puzzle-desc');
      const bodyEl = document.getElementById('puzzle-body');
      const hintBox = document.getElementById('puzzle-hint-box');
      const fbEl = document.getElementById('puzzle-feedback');
      const hintBtn = document.getElementById('btn-puzzle-hint');

      titleEl.textContent = p.title;
      descEl.textContent = p.desc;
      fbEl.textContent = '';
      fbEl.style.color = '#e2e8f0';
      hintBox.classList.add('hidden');
      hintBox.textContent = p.hint;
      bodyEl.innerHTML = '';

      if (p.type === 'keypad') {
        this._buildKeypad(bodyEl, p);
      } else if (p.type === 'sequence') {
        this._buildSequence(bodyEl, p);
      } else if (p.type === 'symbols') {
        this._buildSymbols(bodyEl, p);
      }

      hintBtn.onclick = () => {
        const elapsed = (Date.now() - this.openTime) / 1000;
        if (elapsed < 6 && this.attempts < 1) {
          fbEl.textContent = 'Try at least once or inspect clues for a moment first.';
          fbEl.style.color = '#fde68a';
          return;
        }
        this.hintShown = true;
        hintBox.classList.remove('hidden');
      };

      screen.classList.remove('hidden');
    }

    _buildKeypad(container, p) {
      const display = document.createElement('div');
      display.className = 'keypad-display';
      display.textContent = '_'.repeat(p.code.length);
      container.appendChild(display);

      const grid = document.createElement('div');
      grid.className = 'keypad-grid';
      const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'CLR', '0', 'OK'];

      const refreshDisplay = () => {
        const padded = this.currentInput.padEnd(p.code.length, '_');
        display.textContent = padded;
      };

      keys.forEach((k) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'kp-btn';
        btn.textContent = k;
        btn.onclick = () => {
          if (global.HL.Audio) global.HL.Audio.playSwitch();
          if (k === 'CLR') {
            this.currentInput = '';
            refreshDisplay();
          } else if (k === 'OK') {
            this._checkAnswer(this.currentInput === p.code);
            if (this.currentInput !== p.code) {
              this.currentInput = '';
              refreshDisplay();
            }
          } else if (this.currentInput.length < p.code.length) {
            this.currentInput += k;
            refreshDisplay();
          }
        };
        grid.appendChild(btn);
      });
      container.appendChild(grid);
    }

    _buildSequence(container, p) {
      const chosenRow = document.createElement('div');
      chosenRow.className = 'puzzle-feedback';
      chosenRow.style.marginBottom = '10px';
      chosenRow.style.textAlign = 'center';
      chosenRow.textContent = 'Selected: (tap in order)';
      container.appendChild(chosenRow);

      const row = document.createElement('div');
      row.className = 'slot-row';

      const updateText = () => {
        chosenRow.textContent = this.selectedList.length
          ? 'Order: ' + this.selectedList.join(' → ')
          : 'Selected: (tap in order)';
      };

      p.options.forEach((opt) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'slot-btn';
        btn.textContent = opt;
        btn.onclick = () => {
          if (global.HL.Audio) global.HL.Audio.playSwitch();
          if (this.selectedList.includes(opt)) {
            this.selectedList = this.selectedList.filter((x) => x !== opt);
            btn.classList.remove('selected');
          } else {
            this.selectedList.push(opt);
            btn.classList.add('selected');
          }
          updateText();
          if (this.selectedList.length === p.answer.length) {
            const ok = p.answer.every((val, idx) => this.selectedList[idx] === val);
            this._checkAnswer(ok);
            if (!ok) {
              this.selectedList = [];
              row.querySelectorAll('.slot-btn').forEach((b) => b.classList.remove('selected'));
              updateText();
            }
          }
        };
        row.appendChild(btn);
      });
      container.appendChild(row);
    }

    _buildSymbols(container, p) {
      const info = document.createElement('div');
      info.style.textAlign = 'center';
      info.style.fontSize = '12px';
      info.style.marginBottom = '8px';
      info.textContent = `Pick ${p.answer.length} symbols (0/${p.answer.length})`;
      container.appendChild(info);

      const row = document.createElement('div');
      row.className = 'slot-row';

      p.pool.forEach((sym) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'slot-btn';
        btn.textContent = sym;
        btn.onclick = () => {
          if (global.HL.Audio) global.HL.Audio.playSwitch();
          if (this.selectedList.includes(sym)) {
            this.selectedList = this.selectedList.filter((x) => x !== sym);
            btn.classList.remove('selected');
          } else if (this.selectedList.length < p.answer.length) {
            this.selectedList.push(sym);
            btn.classList.add('selected');
          }
          info.textContent = `Pick ${p.answer.length} symbols (${this.selectedList.length}/${p.answer.length})`;

          if (this.selectedList.length === p.answer.length) {
            const ok = p.answer.every((req) => this.selectedList.includes(req));
            this._checkAnswer(ok);
            if (!ok) {
              this.selectedList = [];
              row.querySelectorAll('.slot-btn').forEach((b) => b.classList.remove('selected'));
              info.textContent = `Pick ${p.answer.length} symbols (0/${p.answer.length})`;
            }
          }
        };
        row.appendChild(btn);
      });
      container.appendChild(row);
    }

    _checkAnswer(isCorrect) {
      const fbEl = document.getElementById('puzzle-feedback');
      if (isCorrect) {
        if (global.HL.Audio) global.HL.Audio.playPuzzleSolve();
        fbEl.textContent = 'SOLVED!';
        fbEl.style.color = '#4ade80';
        const cb = this.onSolveCallback;
        const p = this.activePuzzle;
        setTimeout(() => {
          this.close();
          if (cb) cb(p);
        }, 380);
      } else {
        this.attempts += 1;
        if (global.HL.Audio) global.HL.Audio.playHurt();
        fbEl.textContent = this.attempts >= 2 ? 'Incorrect — try 💡 HINT if stuck!' : 'Incorrect combination!';
        fbEl.style.color = '#f87171';
      }
    }
  }

  global.HL = global.HL || {};
  global.HL.PUZZLE_DEFS = PUZZLE_DEFS;
  global.HL.PuzzleManager = PuzzleManager;
})(window);
