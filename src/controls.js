(function (global) {
  'use strict';

  const Controls = {
    moveX: 0,
    moveY: 0,
    joyX: 0,
    joyY: 0,
    keys: {},
    runHeld: false,
    touchRun: false,
    joyTouchId: null,
    mouseDragging: false,
    callbacks: {},

    init(callbacks) {
      this.callbacks = callbacks || {};
      this._bindJoystick();
      this._bindButtons();
      this._bindKeyboard();
    },

    resetInputs() {
      this.moveX = 0;
      this.moveY = 0;
      this.joyX = 0;
      this.joyY = 0;
      this.keys = {};
      this.runHeld = false;
      this.touchRun = false;
      this.joyTouchId = null;
      this.mouseDragging = false;
      const knob = document.getElementById('joystick-knob');
      if (knob) knob.style.transform = 'translate(0px, 0px)';
    },

    _bindJoystick() {
      const zone = document.getElementById('joystick-zone');
      const base = document.getElementById('joystick-base');
      const knob = document.getElementById('joystick-knob');
      if (!zone || !base || !knob) return;

      const maxDist = 38;

      const updateFromPoint = (clientX, clientY) => {
        const rect = base.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        let dx = clientX - cx;
        let dy = clientY - cy;
        const dist = Math.hypot(dx, dy);
        if (dist > maxDist) {
          dx = (dx / dist) * maxDist;
          dy = (dy / dist) * maxDist;
        }
        knob.style.transform = `translate(${dx}px, ${dy}px)`;
        if (dist < 6) {
          this.joyX = 0;
          this.joyY = 0;
        } else {
          this.joyX = dx / maxDist;
          this.joyY = dy / maxDist;
        }
      };

      const resetStick = () => {
        this.joyTouchId = null;
        this.mouseDragging = false;
        this.joyX = 0;
        this.joyY = 0;
        knob.style.transform = 'translate(0px, 0px)';
      };

      zone.addEventListener('touchstart', (e) => {
        e.preventDefault();
        if (global.HL.Audio) global.HL.Audio.unlock();
        if (this.joyTouchId === null && e.changedTouches.length > 0) {
          const t = e.changedTouches[0];
          this.joyTouchId = t.identifier;
          updateFromPoint(t.clientX, t.clientY);
        }
      }, { passive: false });

      zone.addEventListener('touchmove', (e) => {
        e.preventDefault();
        for (let i = 0; i < e.changedTouches.length; i++) {
          if (e.changedTouches[i].identifier === this.joyTouchId) {
            updateFromPoint(e.changedTouches[i].clientX, e.changedTouches[i].clientY);
            break;
          }
        }
      }, { passive: false });

      const endTouch = (e) => {
        for (let i = 0; i < e.changedTouches.length; i++) {
          if (e.changedTouches[i].identifier === this.joyTouchId) {
            resetStick();
            break;
          }
        }
      };
      zone.addEventListener('touchend', endTouch, { passive: false });
      zone.addEventListener('touchcancel', endTouch, { passive: false });

      // Mouse support for desktop testing
      zone.addEventListener('mousedown', (e) => {
        this.mouseDragging = true;
        updateFromPoint(e.clientX, e.clientY);
      });
      window.addEventListener('mousemove', (e) => {
        if (this.mouseDragging) updateFromPoint(e.clientX, e.clientY);
      });
      window.addEventListener('mouseup', () => {
        if (this.mouseDragging) resetStick();
      });
    },

    _bindButtons() {
      const runBtn = document.getElementById('btn-run');
      if (runBtn) {
        const setRun = (active, e) => {
          if (e) e.preventDefault();
          if (global.HL.Audio) global.HL.Audio.unlock();
          this.touchRun = active;
          runBtn.classList.toggle('active', active);
        };
        runBtn.addEventListener('touchstart', (e) => setRun(true, e), { passive: false });
        runBtn.addEventListener('touchend', (e) => setRun(false, e), { passive: false });
        runBtn.addEventListener('touchcancel', (e) => setRun(false, e), { passive: false });
        runBtn.addEventListener('mousedown', (e) => setRun(true, e));
        runBtn.addEventListener('mouseup', (e) => setRun(false, e));
        runBtn.addEventListener('mouseleave', () => setRun(false));
      }

      const tapMap = {
        'btn-flashlight': 'onFlashlight',
        'btn-interact': 'onInteract',
        'btn-hide': 'onHide',
        'btn-inventory': 'onInventory',
        'btn-distract': 'onDistract',
        'btn-pause': 'onPause'
      };

      Object.keys(tapMap).forEach((id) => {
        const el = document.getElementById(id);
        if (!el) return;
        const trigger = (e) => {
          if (e) e.preventDefault();
          if (global.HL.Audio) global.HL.Audio.unlock();
          el.classList.add('active');
          setTimeout(() => el.classList.remove('active'), 110);
          const fn = this.callbacks[tapMap[id]];
          if (fn) fn();
        };
        el.addEventListener('touchstart', trigger, { passive: false });
        el.addEventListener('click', (e) => {
          if (e.detail === 0) return;
          trigger(e);
        });
      });
    },

    _bindKeyboard() {
      window.addEventListener('keydown', (e) => {
        const code = e.code;
        this.keys[code] = true;
        if (code === 'ShiftLeft' || code === 'ShiftRight') this.runHeld = true;

        if (e.repeat) return;
        if (code === 'KeyF' && this.callbacks.onFlashlight) this.callbacks.onFlashlight();
        if ((code === 'KeyE' || code === 'Space') && this.callbacks.onInteract) this.callbacks.onInteract();
        if (code === 'KeyH' && this.callbacks.onHide) this.callbacks.onHide();
        if (code === 'KeyQ' && this.callbacks.onDistract) this.callbacks.onDistract();
        if ((code === 'KeyI' || code === 'Tab') && this.callbacks.onInventory) {
          e.preventDefault();
          this.callbacks.onInventory();
        }
        if ((code === 'Escape' || code === 'KeyP') && this.callbacks.onPause) this.callbacks.onPause();
      });

      window.addEventListener('keyup', (e) => {
        const code = e.code;
        this.keys[code] = false;
        if (code === 'ShiftLeft' || code === 'ShiftRight') this.runHeld = false;
      });
    },

    getMovementVector() {
      let kx = 0;
      let ky = 0;
      if (this.keys.KeyA || this.keys.ArrowLeft) kx -= 1;
      if (this.keys.KeyD || this.keys.ArrowRight) kx += 1;
      if (this.keys.KeyW || this.keys.ArrowUp) ky -= 1;
      if (this.keys.KeyS || this.keys.ArrowDown) ky += 1;

      if (kx !== 0 || ky !== 0) {
        const len = Math.hypot(kx, ky);
        return { x: kx / len, y: ky / len, running: this.runHeld || this.touchRun };
      }

      return {
        x: this.joyX,
        y: this.joyY,
        running: this.touchRun || this.runHeld
      };
    }
  };

  global.HL = global.HL || {};
  global.HL.Controls = Controls;
})(window);
