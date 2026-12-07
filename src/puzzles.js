/**
 * Interactive puzzle modal system supporting:
 * - cipher (4-digit combination locks & lockers)
 * - book_sequence (chronological spine ordering)
 * - switches (coupled relay toggle switches)
 * - hidden_symbols (dust-sweep UV reveal + symbol selection)
 * - diary_decode (Caesar cipher letter dials)
 * - runes / final_combo (elemental runes + final curfew seal dials)
 * Includes progressive optional hints for every puzzle.
 */
export class PuzzleSystem {
  constructor({ modal, titleEl, descEl, bodyEl, feedbackEl, closeBtn, audio }) {
    this.modal = modal;
    this.titleEl = titleEl;
    this.descEl = descEl;
    this.bodyEl = bodyEl;
    this.feedbackEl = feedbackEl;
    this.audio = audio;

    this.activePuzzle = null;
    this.onSolve = null;
    this.onClose = null;
    this._solving = false;
    this._solveTimer = null;

    closeBtn.addEventListener("click", () => this.close());
  }

  isOpen() {
    return !this.modal.classList.contains("hidden");
  }

  open(config, onSolve, onClose) {
    if (this._solveTimer) {
      clearTimeout(this._solveTimer);
      this._solveTimer = null;
    }
    this._solving = false;
    this.activePuzzle = config;
    this.onSolve = onSolve;
    this.onClose = onClose;

    this.titleEl.textContent = config.title;
    this.descEl.textContent = config.description;
    this.feedbackEl.textContent = "";
    this.bodyEl.innerHTML = "";

    if (config.type === "cipher") {
      this._renderCipher(config);
    } else if (config.type === "book_sequence") {
      this._renderBookSequence(config);
    } else if (config.type === "switches") {
      this._renderSwitches(config);
    } else if (config.type === "hidden_symbols") {
      this._renderHiddenSymbols(config);
    } else if (config.type === "diary_decode") {
      this._renderDiaryDecode(config);
    } else if (config.type === "final_combo") {
      this._renderFinalCombo(config);
    } else if (config.type === "runes") {
      this._renderRunes(config);
    }

    this._renderOptionalHints(config);
    this.modal.classList.remove("hidden");
  }

  close(force = false) {
    if (!this.isOpen()) return;
    if (this._solving && !force) return;
    if (this._solveTimer) {
      clearTimeout(this._solveTimer);
      this._solveTimer = null;
    }
    this._solving = false;
    this.modal.classList.add("hidden");
    this.activePuzzle = null;
    if (this.onClose) {
      const cb = this.onClose;
      this.onClose = null;
      cb();
    }
  }

  _completeSolve(message) {
    if (this._solving) return;
    this._solving = true;
    this.audio.playPuzzleSuccess();
    this.feedbackEl.textContent = message;
    const solveCb = this.onSolve;
    this.onSolve = null;
    this._solveTimer = setTimeout(() => {
      this._solveTimer = null;
      this._solving = false;
      this.modal.classList.add("hidden");
      this.activePuzzle = null;
      if (solveCb) solveCb();
    }, 480);
  }

  _renderOptionalHints(config) {
    const hints = Array.isArray(config.hints) ? config.hints : [];
    if (hints.length === 0) return;

    let unlocked = 0;
    const wrap = document.createElement("div");
    wrap.className = "puzzle-hint-wrap";

    const btnRow = document.createElement("div");
    btnRow.className = "puzzle-hint-bar";

    const hintBtn = document.createElement("button");
    hintBtn.type = "button";
    hintBtn.className = "menu-btn gothic-btn small";
    hintBtn.textContent = `Show Hint (0/${hints.length})`;

    const hintBox = document.createElement("div");
    hintBox.className = "puzzle-hint-box hidden";

    hintBtn.addEventListener("click", () => {
      this.audio.playClick();
      if (unlocked < hints.length) {
        unlocked += 1;
      }
      hintBox.classList.remove("hidden");
      hintBox.innerHTML = hints
        .slice(0, unlocked)
        .map((h, i) => `<div class="puzzle-hint-line"><strong>Hint ${i + 1}:</strong> ${h}</div>`)
        .join("");
      hintBtn.textContent =
        unlocked >= hints.length
          ? `All Hints Shown (${hints.length}/${hints.length})`
          : `Next Hint (${unlocked}/${hints.length})`;
      if (unlocked >= hints.length) {
        hintBtn.disabled = true;
      }
    });

    btnRow.appendChild(hintBtn);
    wrap.append(btnRow, hintBox);
    this.bodyEl.appendChild(wrap);
  }

  _renderCipher(config) {
    const code = [0, 0, 0, 0];
    const row = document.createElement("div");
    row.className = "dial-row";

    for (let i = 0; i < 4; i++) {
      const card = document.createElement("div");
      card.className = "dial-card";

      const up = document.createElement("button");
      up.type = "button";
      up.className = "dial-btn";
      up.textContent = "+";

      const val = document.createElement("div");
      val.className = "dial-val";
      val.textContent = "0";

      const down = document.createElement("button");
      down.type = "button";
      down.className = "dial-btn";
      down.textContent = "-";

      up.addEventListener("click", () => {
        code[i] = (code[i] + 1) % 10;
        val.textContent = String(code[i]);
        this.audio.playClick();
      });

      down.addEventListener("click", () => {
        code[i] = (code[i] + 9) % 10;
        val.textContent = String(code[i]);
        this.audio.playClick();
      });

      card.append(up, val, down);
      row.appendChild(card);
    }

    const actions = document.createElement("div");
    actions.className = "menu-actions";
    actions.style.marginTop = "14px";

    const submit = document.createElement("button");
    submit.type = "button";
    submit.className = "menu-btn gothic-btn primary small";
    submit.textContent = config.submitLabel || "Turn Lock";
    submit.addEventListener("click", () => {
      if (this._solving) return;
      const matches = code.every((digit, idx) => digit === config.solution[idx]);
      if (matches) {
        this._completeSolve(config.successText || "The brass tumblers click open!");
      } else {
        this.audio.playPuzzleFail();
        this.feedbackEl.textContent = config.failText || "The lock resists. Check your clues or open a hint.";
      }
    });

    actions.appendChild(submit);
    this.bodyEl.append(row, actions);
  }

  _renderBookSequence(config) {
    const books = config.books || [];
    const pickedOrder = [];
    let resetting = false;
    const list = document.createElement("div");
    list.className = "book-seq-grid";

    const cards = new Map();
    const resetSelection = () => {
      pickedOrder.length = 0;
      for (const [id, el] of cards.entries()) {
        el.classList.remove("picked");
        const badge = el.querySelector(".book-order-badge");
        if (badge) badge.textContent = "-";
        el.dataset.id = id;
      }
    };

    for (const b of books) {
      const card = document.createElement("button");
      card.type = "button";
      card.className = "book-seq-card";
      card.innerHTML = `
        <span class="book-order-badge">-</span>
        <span class="book-seq-title">${b.title}</span>
        <span class="book-seq-meta">${b.subtitle}</span>
      `;
      cards.set(b.id, card);

      card.addEventListener("click", () => {
        if (this._solving || resetting || pickedOrder.includes(b.id)) return;
        this.audio.playPage();
        pickedOrder.push(b.id);
        card.classList.add("picked");
        const badge = card.querySelector(".book-order-badge");
        if (badge) badge.textContent = String(pickedOrder.length);
        this.feedbackEl.textContent = `Shelved: ${pickedOrder.length}/${books.length}`;

        if (pickedOrder.length === config.solution.length) {
          const ok = pickedOrder.every((id, idx) => id === config.solution[idx]);
          if (ok) {
            this._completeSolve(config.successText || "The volumes click neatly into the catalog!");
          } else {
            this.audio.playPuzzleFail();
            this.feedbackEl.textContent = "Wrong sequence — a catch slides the volumes loose.";
            resetting = true;
            setTimeout(() => {
              resetting = false;
              resetSelection();
            }, 550);
          }
        }
      });

      list.appendChild(card);
    }

    const actions = document.createElement("div");
    actions.className = "menu-actions";
    actions.style.marginTop = "12px";

    const resetBtn = document.createElement("button");
    resetBtn.type = "button";
    resetBtn.className = "menu-btn gothic-btn small";
    resetBtn.textContent = "Reset Shelf";
    resetBtn.addEventListener("click", () => {
      this.audio.playClick();
      resetSelection();
      this.feedbackEl.textContent = "";
    });

    actions.appendChild(resetBtn);
    this.bodyEl.append(list, actions);
  }

  _renderSwitches(config) {
    const state = [...(config.initialState || [false, false, false, false])];
    const target = config.targetState || [true, true, true, true];
    const wiring = config.wiring || [
      [0, 1],
      [1, 2],
      [2, 3],
      [0, 3]
    ];

    const lampsRow = document.createElement("div");
    lampsRow.className = "switch-lamps-row";
    const lampEls = [];

    for (let i = 0; i < state.length; i++) {
      const lamp = document.createElement("div");
      lamp.className = "switch-lamp";
      lamp.innerHTML = `<span class="lamp-dot"></span><span>Relay ${i + 1}</span>`;
      lampsRow.appendChild(lamp);
      lampEls.push(lamp);
    }

    const switchesRow = document.createElement("div");
    switchesRow.className = "switch-btn-row";

    const syncLamps = () => {
      for (let i = 0; i < state.length; i++) {
        lampEls[i].classList.toggle("on", state[i]);
      }
    };

    for (let i = 0; i < wiring.length; i++) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "switch-lever-btn";
      const wiredLabels = wiring[i].map((idx) => idx + 1).join(" & ");
      btn.innerHTML = `<strong>Lever ${i + 1}</strong><small>Flips ${wiredLabels}</small>`;

      btn.addEventListener("click", () => {
        if (this._solving) return;
        this.audio.playClick();
        for (const targetIdx of wiring[i]) {
          state[targetIdx] = !state[targetIdx];
        }
        syncLamps();
        const litCount = state.filter(Boolean).length;
        this.feedbackEl.textContent = `Relays powered: ${litCount}/${state.length}`;

        if (state.every((v, idx) => v === target[idx])) {
          this._completeSolve(config.successText || "All four brass relays lock into full power!");
        }
      });

      switchesRow.appendChild(btn);
    }

    const actions = document.createElement("div");
    actions.className = "menu-actions";
    actions.style.marginTop = "12px";

    const resetBtn = document.createElement("button");
    resetBtn.type = "button";
    resetBtn.className = "menu-btn gothic-btn small";
    resetBtn.textContent = "Reset Relays";
    resetBtn.addEventListener("click", () => {
      this.audio.playClick();
      for (let i = 0; i < state.length; i++) {
        state[i] = Boolean((config.initialState || [])[i]);
      }
      syncLamps();
      this.feedbackEl.textContent = "";
    });

    actions.appendChild(resetBtn);
    syncLamps();
    this.bodyEl.append(lampsRow, switchesRow, actions);
  }

  _renderHiddenSymbols(config) {
    const tiles = config.tiles || [];
    const targetIds = new Set(config.solution || []);
    const revealed = new Set();
    const selected = new Set();

    const grid = document.createElement("div");
    grid.className = "symbol-grid";

    for (const t of tiles) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "symbol-tile dusty";
      btn.innerHTML = `
        <span class="symbol-glyph">?</span>
        <span class="symbol-label">Wipe Dust</span>
      `;

      btn.addEventListener("click", () => {
        if (!revealed.has(t.id)) {
          revealed.add(t.id);
          this.audio.playPage();
          btn.classList.remove("dusty");
          btn.classList.add("revealed");
          btn.querySelector(".symbol-glyph").textContent = t.glyph;
          btn.querySelector(".symbol-label").textContent = t.label;
          this.feedbackEl.textContent = `Revealed ${t.label}. Tap again to attune it.`;
          return;
        }

        this.audio.playClick();
        if (selected.has(t.id)) {
          selected.delete(t.id);
          btn.classList.remove("selected");
        } else {
          selected.add(t.id);
          btn.classList.add("selected");
        }
        this.feedbackEl.textContent = `Selected: ${selected.size}/${targetIds.size} sigils`;
      });

      grid.appendChild(btn);
    }

    const actions = document.createElement("div");
    actions.className = "menu-actions";
    actions.style.marginTop = "12px";

    const submit = document.createElement("button");
    submit.type = "button";
    submit.className = "menu-btn gothic-btn primary small";
    submit.textContent = "Align Sigils";
    submit.addEventListener("click", () => {
      if (this._solving) return;
      const ok =
        selected.size === targetIds.size &&
        Array.from(selected).every((id) => targetIds.has(id));
      if (ok) {
        this._completeSolve(config.successText || "The hidden UV symbols resonate in unison!");
      } else {
        this.audio.playPuzzleFail();
        this.feedbackEl.textContent = "Those markings stay inert. Wipe every plate and check the riddle.";
      }
    });

    actions.appendChild(submit);
    this.bodyEl.append(grid, actions);
  }

  _renderDiaryDecode(config) {
    const cipherText = config.cipherText || "X P E U D";
    const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    const targetWord = (config.solution || "UMBRA").toUpperCase();
    const cipherLetters = cipherText.replace(/\s+/g, "").toUpperCase().split("");
    const indices = targetWord.split("").map((_, idx) => {
      const ch = cipherLetters[idx] || "A";
      const found = alphabet.indexOf(ch);
      return found >= 0 ? found : 0;
    });

    const cipherBanner = document.createElement("div");
    cipherBanner.className = "diary-cipher-box";
    cipherBanner.innerHTML = `
      <div class="diary-cipher-label">${config.cipherRule || "Encrypted Entry"}</div>
      <div class="diary-cipher-code">${cipherText}</div>
    `;

    const row = document.createElement("div");
    row.className = "dial-row";

    for (let i = 0; i < targetWord.length; i++) {
      const card = document.createElement("div");
      card.className = "dial-card compact-dial";

      const up = document.createElement("button");
      up.type = "button";
      up.className = "dial-btn";
      up.textContent = "+";

      const val = document.createElement("div");
      val.className = "dial-val";
      val.textContent = alphabet[indices[i]];

      const down = document.createElement("button");
      down.type = "button";
      down.className = "dial-btn";
      down.textContent = "-";

      up.addEventListener("click", () => {
        indices[i] = (indices[i] + 1) % alphabet.length;
        val.textContent = alphabet[indices[i]];
        this.audio.playClick();
      });

      down.addEventListener("click", () => {
        indices[i] = (indices[i] + alphabet.length - 1) % alphabet.length;
        val.textContent = alphabet[indices[i]];
        this.audio.playClick();
      });

      card.append(up, val, down);
      row.appendChild(card);
    }

    const actions = document.createElement("div");
    actions.className = "menu-actions";
    actions.style.marginTop = "12px";

    const submit = document.createElement("button");
    submit.type = "button";
    submit.className = "menu-btn gothic-btn primary small";
    submit.textContent = "Decode Word";
    submit.addEventListener("click", () => {
      if (this._solving) return;
      const decoded = indices.map((idx) => alphabet[idx]).join("");
      if (decoded === targetWord) {
        this._completeSolve(config.successText || `Decoded "${targetWord}" — hidden diary clasp springs open!`);
      } else {
        this.audio.playPuzzleFail();
        this.feedbackEl.textContent = `"${decoded}" does not match the cipher shift.`;
      }
    });

    actions.appendChild(submit);
    this.bodyEl.append(cipherBanner, row, actions);
  }

  _renderRunes(config) {
    const picked = [];
    const grid = document.createElement("div");
    grid.className = "rune-grid";

    const buttons = new Map();
    const runes = ["AETHER", "IGNIS", "AQUA", "UMBRA"];

    const resetPicks = () => {
      picked.length = 0;
      for (const btn of buttons.values()) {
        btn.classList.remove("picked");
      }
    };

    for (const rune of runes) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "rune-btn";
      btn.textContent = rune;
      buttons.set(rune, btn);

      btn.addEventListener("click", () => {
        if (this._solving) return;
        if (picked.includes(rune)) return;
        this.audio.playClick();
        picked.push(rune);
        btn.classList.add("picked");
        this.feedbackEl.textContent = `Sequence: ${picked.join(" -> ")}`;

        if (picked.length === config.solution.length) {
          const ok = picked.every((r, idx) => r === config.solution[idx]);
          if (ok) {
            this._completeSolve(config.successText || "The Exit Seal shatters!");
          } else {
            this.audio.playPuzzleFail();
            this.feedbackEl.textContent = "Wrong order! Check the Ashen Rune Tablet in your Satchel.";
            setTimeout(resetPicks, 550);
          }
        }
      });

      grid.appendChild(btn);
    }

    const actions = document.createElement("div");
    actions.className = "menu-actions";
    actions.style.marginTop = "14px";

    const clearBtn = document.createElement("button");
    clearBtn.type = "button";
    clearBtn.className = "menu-btn gothic-btn small";
    clearBtn.textContent = "Reset Runes";
    clearBtn.addEventListener("click", () => {
      this.audio.playClick();
      resetPicks();
      this.feedbackEl.textContent = "";
    });

    actions.appendChild(clearBtn);
    this.bodyEl.append(grid, actions);
  }

  _renderFinalCombo(config) {
    const pickedRunes = [];
    const runeSol = config.runeSolution || ["IGNIS", "UMBRA", "AQUA", "AETHER"];
    const dialSol = config.dialSolution || [5, 4, 1];
    const dials = [0, 0, 0];

    const stageLabel1 = document.createElement("div");
    stageLabel1.className = "combo-stage-title";
    stageLabel1.textContent = "1. Elemental Rune Order";

    const grid = document.createElement("div");
    grid.className = "rune-grid";
    const runeButtons = new Map();

    const resetRunes = () => {
      pickedRunes.length = 0;
      for (const b of runeButtons.values()) b.classList.remove("picked");
    };

    for (const rune of ["AETHER", "IGNIS", "AQUA", "UMBRA"]) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "rune-btn";
      btn.textContent = rune;
      runeButtons.set(rune, btn);

      btn.addEventListener("click", () => {
        if (this._solving) return;
        if (pickedRunes.includes(rune)) return;
        this.audio.playClick();
        pickedRunes.push(rune);
        btn.classList.add("picked");
        this.feedbackEl.textContent = `Runes: ${pickedRunes.join(" -> ")}`;
      });

      grid.appendChild(btn);
    }

    const stageLabel2 = document.createElement("div");
    stageLabel2.className = "combo-stage-title";
    stageLabel2.textContent = "2. Curfew Gate Seal (Books • Wings • Exit)";

    const dialRow = document.createElement("div");
    dialRow.className = "dial-row";
    for (let i = 0; i < dialSol.length; i++) {
      const card = document.createElement("div");
      card.className = "dial-card compact-dial";

      const up = document.createElement("button");
      up.type = "button";
      up.className = "dial-btn";
      up.textContent = "+";

      const val = document.createElement("div");
      val.className = "dial-val";
      val.textContent = "0";

      const down = document.createElement("button");
      down.type = "button";
      down.className = "dial-btn";
      down.textContent = "-";

      up.addEventListener("click", () => {
        dials[i] = (dials[i] + 1) % 10;
        val.textContent = String(dials[i]);
        this.audio.playClick();
      });

      down.addEventListener("click", () => {
        dials[i] = (dials[i] + 9) % 10;
        val.textContent = String(dials[i]);
        this.audio.playClick();
      });

      card.append(up, val, down);
      dialRow.appendChild(card);
    }

    const actions = document.createElement("div");
    actions.className = "menu-actions";
    actions.style.marginTop = "12px";

    const resetBtn = document.createElement("button");
    resetBtn.type = "button";
    resetBtn.className = "menu-btn gothic-btn small";
    resetBtn.textContent = "Reset Runes";
    resetBtn.addEventListener("click", () => {
      this.audio.playClick();
      resetRunes();
      this.feedbackEl.textContent = "";
    });

    const submit = document.createElement("button");
    submit.type = "button";
    submit.className = "menu-btn gothic-btn primary small";
    submit.textContent = "Break Exit Seal";
    submit.addEventListener("click", () => {
      if (this._solving) return;
      const runesOk =
        pickedRunes.length === runeSol.length &&
        pickedRunes.every((r, idx) => r === runeSol[idx]);
      const dialsOk = dials.every((v, idx) => v === dialSol[idx]);

      if (runesOk && dialsOk) {
        this._completeSolve(config.successText || "The Obsidian Seal shatters open into the midnight rain!");
      } else {
        this.audio.playPuzzleFail();
        if (!runesOk) {
          this.feedbackEl.textContent = "Rune order incomplete or incorrect — resetting runes.";
          setTimeout(resetRunes, 450);
        } else {
          this.feedbackEl.textContent = "Runes glow true, but the 3-digit Gate Seal resists.";
        }
      }
    });

    actions.append(resetBtn, submit);
    this.bodyEl.append(stageLabel1, grid, stageLabel2, dialRow, actions);
  }
}
