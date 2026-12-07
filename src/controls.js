/**
 * Unified Android multi-touch virtual joystick + action buttons and desktop keyboard input.
 */
export class ControlsManager {
  constructor({ joystickZone, joystickKnob, btnFlashlight, btnSprint, btnInteract }) {
    this.joystickZone = joystickZone;
    this.joystickKnob = joystickKnob;
    this.btnFlashlight = btnFlashlight;
    this.btnSprint = btnSprint;
    this.btnInteract = btnInteract;

    this.keys = new Set();
    this.touchMove = { x: 0, y: 0 };
    this.stickTouchId = null;
    this.stickCenter = { x: 0, y: 0 };
    this.maxRadius = 40;

    this.touchSprint = false;
    this.pendingFlashlight = false;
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
        const scrollablePanel = e.target.closest?.(".panel");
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
        if (now - lastTapTime < 280 && !e.target.closest?.("button")) {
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
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space", "Tab"].includes(e.code)) {
        e.preventDefault();
      }
      const wasDown = this.keys.has(e.code);
      this.keys.add(e.code);

      if (!wasDown) {
        if (e.code === "KeyF") this.pendingFlashlight = true;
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
      this.touchSprint = false;
      this.btnSprint.classList.remove("active");
    });
  }

  _bindTouchControls() {
    this.joystickZone.addEventListener(
      "touchstart",
      (e) => {
        e.preventDefault();
        if (this.stickTouchId !== null) return;
        const touch = e.changedTouches[0];
        this.stickTouchId = touch.identifier;
        const rect = this.joystickZone.getBoundingClientRect();
        this.maxRadius = Math.max(28, Math.min(52, rect.width * 0.34));
        this.stickCenter = {
          x: rect.left + rect.width / 2,
          y: rect.top + rect.height / 2
        };
        this._updateStick(touch.clientX, touch.clientY);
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

    // Action Buttons
    this._bindTapButton(this.btnFlashlight, () => {
      this.pendingFlashlight = true;
    });

    this._bindTapButton(this.btnInteract, () => {
      this.pendingInteract = true;
    });

    this.btnSprint.addEventListener(
      "touchstart",
      (e) => {
        e.preventDefault();
        this.touchSprint = true;
        this.btnSprint.classList.add("active");
      },
      { passive: false }
    );
    const endSprint = (e) => {
      e.preventDefault();
      this.touchSprint = false;
      this.btnSprint.classList.remove("active");
    };
    this.btnSprint.addEventListener("touchend", endSprint, { passive: false });
    this.btnSprint.addEventListener("touchcancel", endSprint, { passive: false });
    this.btnSprint.addEventListener("mousedown", () => {
      this.touchSprint = true;
      this.btnSprint.classList.add("active");
    });
    window.addEventListener("mouseup", () => {
      if (this.touchSprint) {
        this.touchSprint = false;
        this.btnSprint.classList.remove("active");
      }
    });
  }

  _bindTapButton(btn, onTap) {
    btn.addEventListener(
      "touchstart",
      (e) => {
        e.preventDefault();
        btn.classList.add("active");
        onTap();
      },
      { passive: false }
    );
    const release = (e) => {
      e.preventDefault();
      btn.classList.remove("active");
    };
    btn.addEventListener("touchend", release, { passive: false });
    btn.addEventListener("touchcancel", release, { passive: false });
    btn.addEventListener("click", (e) => {
      if (e.detail > 0) onTap();
    });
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
    if (norm < 0.14) {
      this.touchMove.x = 0;
      this.touchMove.y = 0;
    } else {
      this.touchMove.x = Math.cos(angle) * norm;
      this.touchMove.y = Math.sin(angle) * norm;
    }
  }

  _resetStick() {
    this.stickTouchId = null;
    this.touchMove.x = 0;
    this.touchMove.y = 0;
    this.joystickKnob.style.transform = "translate(0px, 0px)";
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
    this.pendingInteract = false;
    this.pendingInventory = false;
    this.pendingPause = false;
    this.pendingMute = false;
  }
}
