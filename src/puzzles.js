/**
 * Interactive puzzle modal system (Archive Cipher Lock & Forbidden Rune Seal).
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

    closeBtn.addEventListener("click", () => this.close());
  }

  isOpen() {
    return !this.modal.classList.contains("hidden");
  }

  open(config, onSolve, onClose) {
    this.activePuzzle = config;
    this.onSolve = onSolve;
    this.onClose = onClose;

    this.titleEl.textContent = config.title;
    this.descEl.textContent = config.description;
    this.feedbackEl.textContent = "";
    this.bodyEl.innerHTML = "";

    if (config.type === "cipher") {
      this._renderCipher(config);
    } else if (config.type === "runes") {
      this._renderRunes(config);
    }

    this.modal.classList.remove("hidden");
  }

  close() {
    if (!this.isOpen()) return;
    this.modal.classList.add("hidden");
    this.activePuzzle = null;
    if (this.onClose) {
      const cb = this.onClose;
      this.onClose = null;
      cb();
    }
  }

  _renderCipher(config) {
    const code = [0, 0, 0, 0];
    const row = document.createElement("div");
    row.className = "dial-row";

    const valEls = [];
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
      valEls.push(val);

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
    actions.style.marginTop = "16px";

    const submit = document.createElement("button");
    submit.type = "button";
    submit.className = "menu-btn primary";
    submit.textContent = "Turn Lock";
    submit.addEventListener("click", () => {
      const matches = code.every((digit, idx) => digit === config.solution[idx]);
      if (matches) {
        this.audio.playPuzzleSuccess();
        this.feedbackEl.textContent = "The brass tumblers click open!";
        const solveCb = this.onSolve;
        setTimeout(() => {
          this.modal.classList.add("hidden");
          this.activePuzzle = null;
          if (solveCb) solveCb();
        }, 450);
      } else {
        this.audio.playPuzzleFail();
        this.feedbackEl.textContent = "The lock resists. Check the Torn Pages in your Satchel.";
      }
    });

    actions.appendChild(submit);
    this.bodyEl.append(row, actions);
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
        if (picked.includes(rune)) return;
        this.audio.playClick();
        picked.push(rune);
        btn.classList.add("picked");
        this.feedbackEl.textContent = `Sequence: ${picked.join(" -> ")}`;

        if (picked.length === config.solution.length) {
          const ok = picked.every((r, idx) => r === config.solution[idx]);
          if (ok) {
            this.audio.playPuzzleSuccess();
            this.feedbackEl.textContent = "The Exit Seal shatters!";
            const solveCb = this.onSolve;
            setTimeout(() => {
              this.modal.classList.add("hidden");
              this.activePuzzle = null;
              if (solveCb) solveCb();
            }, 450);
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
    clearBtn.className = "menu-btn";
    clearBtn.textContent = "Reset Runes";
    clearBtn.addEventListener("click", () => {
      this.audio.playClick();
      resetPicks();
      this.feedbackEl.textContent = "";
    });

    actions.appendChild(clearBtn);
    this.bodyEl.append(grid, actions);
  }
}
