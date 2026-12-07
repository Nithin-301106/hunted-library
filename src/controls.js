/**
 * Unified Android multi-touch virtual joystick + action buttons and desktop keyboard input.
 * Supports simultaneous multi-touch (e.g. moving with left thumb while sprinting/interacting with right thumb).
 */
export class ControlsManager {
  constructor({ joystickZone, joystickBase, joystickKnob, btnFlashlight, btnHide, btnSprint, btnInteract, btnBag = null }) {
    this.joystickZone = joystickZone;
    this.joystickBase = joystickBase;
    this.joystickKnob = joystickKnob;
    this.btnFlashlight = btnFlashlight;
    this.btnHide = btnHide;
    this.btnSprint = btnSprint;
    this.btnInteract = btnInteract;
    this.btnBag = btnBag;

    this.keys = new Set();
    this.touchMove = { x: 0, y: 0 };

    // Multi-touch identifier tracking
    this.stickTouchId = null;
    this.stickMouseActive = false;
    this.stickCenter = { x: 0, y: 0 };
    this.maxRadius = 42;
    this.deadzone = 0.14;

    this.sprintTouchId = null;
    this.sprintMouseActive = false;
    this.touchSprint = false;

    this.pendingFlashlight = false;
    this.pendingHide = false;
    this.pendingInteract = false;
    this.pendingInventory = false;
    this.pendingPause = false;
    this.pendingMute = false;

    this._bindKeyboard();
    this._bindTouchControls();
    this._bindViewportGuards();
  }

  _bindViewportGuards() {
    // Prevent accidental pinch-zoom and background scroll during gameplay
    document.addEventListener(
      "touchstart",
      (e) => {
        if (e.touches.length > 1) {
          e.preventDefault();
        }
      },
      { passive: false }
    );

    document.addEventListener(
      "touchmove",
      (e) => {
        if (e.touches.length > 1) {
          e.preventDefault();
          return;
        }
        const scrollablePanel = e.target.closest?.(
          ".panel, .gothic-menu-frame, .inventory-grid, .inventory-detail, .objectives-list, .levels-grid, input[type='range']"
        );
        if (!scrollablePanel) {
          e.preventDefault();
        }
      },
      { passive: false }
    );

    let lastTapTime = 0;
    document.addEventListener(
      "touchend",
      (e) => {
        const now = performance.now();
        if (now - lastTapTime < 280 && !e.target.closest?.("button, input")) {
          e.preventDefault();
        }
        lastTapTime = now;
      },
      { passive: false }
    );

    for (const evt of ["gesturestart", "gesturechange", "gestureend"]) {
      document.addEventListener(evt, (e) => e.preventDefault(), { passive: false });
    }

    document.addEventListener("contextmenu", (e) => e.preventDefault());
    document.addEventListener("selectstart", (e) => e.preventDefault());
    document.addEventListener("dblclick", (e) => e.preventDefault(), { passive: false });
    window.addEventListener(
      "wheel",
      (e) => {
        if (e.ctrlKey) e.preventDefault();
      },
      { passive: false }
    );
  }

  _bindKeyboard() {
    window.addEventListener("keydown", (e) => {
      const target = e.target;
      if (target && target.closest && target.closest("input, textarea, select")) {
        return;
      }
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space", "Tab"].includes(e.code)) {
        e.preventDefault();
      }
      const wasDown = this.keys.has(e.code);
      this.keys.add(e.code);

      if (!wasDown) {
        if (e.code === "KeyF") this.pendingFlashlight = true;
        if (e.code === "KeyH" || e.code === "KeyC") this.pendingHide = true;
        if (e.code === "KeyE" || e.code === "Space") this.pendingInteract = true;
        if (e.code === "KeyI" || e.code === "Tab") this.pendingInventory = true;
        if (e.code === "Escape" || e.code === "KeyP") this.pendingPause = true;
        if (e.code === "KeyM") this.pendingMute = true;
      }
    });

    window.addEventListener("keyup", (e) => {
      this.keys.delete(e.code);
    });

    window.addEventListener("blur", () => {
      this.keys.clear();
      this._resetStick();
      this._resetSprint();
    });
  }

  _bindTouchControls() {
    // Bottom-left responsive virtual joystick (floating origin within zone + multi-touch ID tracking)
    this.joystickZone.addEventListener(
      "touchstart",
      (e) => {
        e.preventDefault();
        if (this.stickTouchId !== null) return;
        const touch = e.changedTouches[0];
        this.stickTouchId = touch.identifier;
        this._beginStickAt(touch.clientX, touch.clientY);
      },
      { passive: false }
    );

    this.joystickZone.addEventListener(
      "touchmove",
      (e) => {
        e.preventDefault();
        if (this.stickTouchId === null) return;
        for (const touch of e.changedTouches) {
          if (touch.identifier === this.stickTouchId) {
            this._updateStick(touch.clientX, touch.clientY);
            break;
          }
        }
      },
      { passive: false }
    );

    const endStick = (e) => {
      if (this.stickTouchId === null) return;
      for (const touch of e.changedTouches) {
        if (touch.identifier === this.stickTouchId) {
          this._resetStick();
          break;
        }
      }
    };
    this.joystickZone.addEventListener("touchend", endStick, { passive: false });
    this.joystickZone.addEventListener("touchcancel", endStick, { passive: false });

    // Mouse drag fallback for desktop / Chrome DevTools touch simulation
    this.joystickZone.addEventListener("mousedown", (e) => {
      if (e.button !== 0) return;
      this.stickMouseActive = true;
      this._beginStickAt(e.clientX, e.clientY);
    });
    window.addEventListener("mousemove", (e) => {
      if (this.stickMouseActive) {
        this._updateStick(e.clientX, e.clientY);
      }
    });
    window.addEventListener("mouseup", () => {
      if (this.stickMouseActive) {
        this.stickMouseActive = false;
        this._resetStick();
      }
      if (this.sprintMouseActive) {
        this.sprintMouseActive = false;
        this._resetSprint();
      }
    });

    // Multi-touch Action Buttons
    this._bindTapButton(this.btnFlashlight, () => {
      this.pendingFlashlight = true;
    });

    if (this.btnHide) {
      this._bindTapButton(this.btnHide, () => {
        this.pendingHide = true;
      });
    }

    this._bindTapButton(this.btnInteract, () => {
      this.pendingInteract = true;
    });

    if (this.btnBag) {
      this._bindTapButton(this.btnBag, () => {
        this.pendingInventory = true;
      });
    }

    // Sprint hold button with dedicated touch identifier
    this.btnSprint.addEventListener(
      "touchstart",
      (e) => {
        e.preventDefault();
        if (this.sprintTouchId === null && e.changedTouches.length > 0) {
          this.sprintTouchId = e.changedTouches[0].identifier;
        }
        this.touchSprint = true;
        this.btnSprint.classList.add("active");
      },
      { passive: false }
    );

    const endSprint = (e) => {
      e.preventDefault();
      if (this.sprintTouchId === null) {
        this._resetSprint();
        return;
      }
      for (const touch of e.changedTouches) {
        if (touch.identifier === this.sprintTouchId) {
          this._resetSprint();
          break;
        }
      }
    };
    this.btnSprint.addEventListener("touchend", endSprint, { passive: false });
    this.btnSprint.addEventListener("touchcancel", endSprint, { passive: false });

    this.btnSprint.addEventListener("mousedown", (e) => {
      if (e.button !== 0) return;
      this.sprintMouseActive = true;
      this.touchSprint = true;
      this.btnSprint.classList.add("active");
    });
  }

  _bindTapButton(btn, onTap) {
    let activeTouchId = null;

    btn.addEventListener(
      "touchstart",
      (e) => {
        e.preventDefault();
        if (activeTouchId === null && e.changedTouches.length > 0) {
          activeTouchId = e.changedTouches[0].identifier;
          btn.classList.add("active");
          onTap();
        }
      },
      { passive: false }
    );

    const release = (e) => {
      e.preventDefault();
      if (activeTouchId === null) {
        btn.classList.remove("active");
        return;
      }
      for (const touch of e.changedTouches) {
        if (touch.identifier === activeTouchId) {
          activeTouchId = null;
          btn.classList.remove("active");
          break;
        }
      }
    };
    btn.addEventListener("touchend", release, { passive: false });
    btn.addEventListener("touchcancel", release, { passive: false });
    btn.addEventListener("click", (e) => {
      if (e.detail > 0) onTap();
    });
  }

  _beginStickAt(clientX, clientY) {
    const rect = this.joystickZone.getBoundingClientRect();
    const baseSize = this.joystickBase ? this.joystickBase.offsetWidth : rect.width * 0.72;
    this.maxRadius = Math.max(28, Math.min(54, baseSize * 0.44));

    // Anchor floating base near thumb touch point while keeping it inside the zone
    const pad = baseSize / 2 + 4;
    const minX = rect.left + pad;
    const maxX = rect.right - pad;
    const minY = rect.top + pad;
    const maxY = rect.bottom - pad;

    const clampedCx = maxX >= minX ? Math.max(minX, Math.min(clientX, maxX)) : rect.left + rect.width / 2;
    const clampedCy = maxY >= minY ? Math.max(minY, Math.min(clientY, maxY)) : rect.top + rect.height / 2;

    this.stickCenter = { x: clampedCx, y: clampedCy };

    if (this.joystickBase) {
      const offsetX = clampedCx - (rect.left + rect.width / 2);
      const offsetY = clampedCy - (rect.top + rect.height / 2);
      this.joystickBase.style.transform = `translate(${offsetX.toFixed(1)}px, ${offsetY.toFixed(1)}px)`;
      this.joystickBase.classList.add("active");
    }

    this._updateStick(clientX, clientY);
  }

  _updateStick(clientX, clientY) {
    const dx = clientX - this.stickCenter.x;
    const dy = clientY - this.stickCenter.y;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(dist, this.maxRadius);
    const angle = Math.atan2(dy, dx);

    const knobX = Math.cos(angle) * clamped;
    const knobY = Math.sin(angle) * clamped;
    this.joystickKnob.style.transform = `translate(${knobX.toFixed(1)}px, ${knobY.toFixed(1)}px)`;

    const norm = clamped / this.maxRadius;
    if (norm < this.deadzone) {
      this.touchMove.x = 0;
      this.touchMove.y = 0;
    } else {
      // Smooth continuous analog ramp from deadzone edge (0) to outer edge (1)
      const scaled = (norm - this.deadzone) / (1 - this.deadzone);
      this.touchMove.x = Math.cos(angle) * scaled;
      this.touchMove.y = Math.sin(angle) * scaled;
    }
  }

  _resetStick() {
    this.stickTouchId = null;
    this.touchMove.x = 0;
    this.touchMove.y = 0;
    this.joystickKnob.style.transform = "translate(0px, 0px)";
    if (this.joystickBase) {
      this.joystickBase.style.transform = "translate(0px, 0px)";
      this.joystickBase.classList.remove("active");
    }
  }

  _resetSprint() {
    this.sprintTouchId = null;
    this.touchSprint = false;
    this.btnSprint.classList.remove("active");
  }

  getMovement() {
    let x = this.touchMove.x;
    let y = this.touchMove.y;

    if (this.keys.has("KeyA") || this.keys.has("ArrowLeft")) x -= 1;
    if (this.keys.has("KeyD") || this.keys.has("ArrowRight")) x += 1;
    if (this.keys.has("KeyW") || this.keys.has("ArrowUp")) y -= 1;
    if (this.keys.has("KeyS") || this.keys.has("ArrowDown")) y += 1;

    const len = Math.hypot(x, y);
    if (len > 1) {
      x /= len;
      y /= len;
    }
    return { x, y };
  }

  isSprinting() {
    return this.touchSprint || this.keys.has("ShiftLeft") || this.keys.has("ShiftRight");
  }

  consumeFlashlight() {
    const v = this.pendingFlashlight;
    this.pendingFlashlight = false;
    return v;
  }

  consumeHide() {
    const v = this.pendingHide;
    this.pendingHide = false;
    return v;
  }

  consumeInteract() {
    const v = this.pendingInteract;
    this.pendingInteract = false;
    return v;
  }

  consumeInventory() {
    const v = this.pendingInventory;
    this.pendingInventory = false;
    return v;
  }

  consumePause() {
    const v = this.pendingPause;
    this.pendingPause = false;
    return v;
  }

  consumeMute() {
    const v = this.pendingMute;
    this.pendingMute = false;
    return v;
  }

  resetTransient() {
    this.pendingFlashlight = false;
    this.pendingHide = false;
    this.pendingInteract = false;
    this.pendingInventory = false;
    this.pendingPause = false;
    this.pendingMute = false;
    this._resetStick();
    this._resetSprint();
  }
}
