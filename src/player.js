(function (global) {
  'use strict';

  class Player {
    constructor(x, y) {
      this.x = x || 96;
      this.y = y || 96;
      this.radius = 9;
      this.dir = 0; // 0:down, 1:up, 2:left, 3:right
      this.facingAngle = Math.PI / 2;
      this.walkSpeed = 88;
      this.runSpeed = 148;
      this.hp = 3;
      this.maxHp = 3;
      this.stamina = 100;
      this.battery = 100;
      this.hasFlashlight = false;
      this.flashlightOn = false;
      this.isHiding = false;
      this.hideSpot = null;
      this.preHidePos = null;
      this.invulnTimer = 0;
      this.noiseLevel = 0; // 0..1
      this.animTimer = 0;
      this.animFrame = 0;
      this.state = 'idle'; // idle | walk | run | hide
      this.stepAccum = 0;
      this.exhausted = false;
    }

    setPosition(x, y) {
      this.x = x;
      this.y = y;
      this.isHiding = false;
      this.hideSpot = null;
      this.preHidePos = null;
    }

    toggleFlashlight(audio, ui) {
      if (!this.hasFlashlight) {
        if (ui) ui.toast('You need to find a flashlight first!');
        return false;
      }
      if (!this.flashlightOn && this.battery <= 0) {
        if (ui) ui.toast('Flashlight battery depleted! Use a Battery in Bag.');
        return false;
      }
      this.flashlightOn = !this.flashlightOn;
      if (audio) audio.playSwitch();
      return true;
    }

    update(dt, inputVec, level, worldState, audio, batteryDrainMult) {
      if (this.invulnTimer > 0) {
        this.invulnTimer = Math.max(0, this.invulnTimer - dt);
      }

      // Battery drain
      if (this.hasFlashlight && this.flashlightOn) {
        const drain = (1.55 * (batteryDrainMult || 1)) * dt;
        this.battery = Math.max(0, this.battery - drain);
        if (this.battery <= 0) {
          this.flashlightOn = false;
          if (audio) audio.playSwitch();
        }
      }

      if (this.isHiding) {
        this.state = 'hide';
        this.animFrame = 3;
        this.noiseLevel = 0;
        this.stamina = Math.min(100, this.stamina + 26 * dt);
        return;
      }

      const mag = Math.hypot(inputVec.x, inputVec.y);
      const moving = mag > 0.12;
      let canRun = inputVec.running && moving && !this.exhausted && this.stamina > 2;

      if (canRun) {
        this.stamina = Math.max(0, this.stamina - 34 * dt);
        if (this.stamina <= 0) this.exhausted = true;
      } else {
        this.stamina = Math.min(100, this.stamina + (moving ? 14 : 24) * dt);
        if (this.exhausted && this.stamina >= 25) this.exhausted = false;
      }

      if (moving) {
        const speed = canRun ? this.runSpeed : this.walkSpeed;
        const nx = (inputVec.x / mag) * speed * dt;
        const ny = (inputVec.y / mag) * speed * dt;
        global.HL.Collision.moveEntity(this, nx, ny, level, worldState, false);

        // Update facing direction
        this.facingAngle = Math.atan2(inputVec.y, inputVec.x);
        if (Math.abs(inputVec.x) > Math.abs(inputVec.y)) {
          this.dir = inputVec.x < 0 ? 2 : 3;
        } else {
          this.dir = inputVec.y < 0 ? 1 : 0;
        }

        this.state = canRun ? 'run' : 'walk';
        this.noiseLevel = canRun ? 1.0 : 0.22;

        this.animTimer += dt * (canRun ? 11 : 7);
        this.animFrame = (Math.floor(this.animTimer) % 2) + 1;

        this.stepAccum += dt * (canRun ? 3.4 : 2.0);
        if (this.stepAccum >= 1) {
          this.stepAccum = 0;
          if (audio) audio.playFootstep(canRun);
        }
      } else {
        this.state = 'idle';
        this.animFrame = 0;
        this.noiseLevel = 0;
        this.stepAccum = 0.65;
      }
    }

    takeDamage(amount) {
      if (this.invulnTimer > 0) return false;
      this.hp = Math.max(0, this.hp - (amount || 1));
      this.invulnTimer = 2.2;
      if (this.isHiding) {
        this.isHiding = false;
      }
      return true;
    }

    enterHideSpot(spot) {
      this.preHidePos = { x: this.x, y: this.y };
      this.x = spot.x;
      this.y = spot.y;
      this.isHiding = true;
      this.hideSpot = spot;
      this.flashlightOn = false;
      this.noiseLevel = 0;
    }

    exitHideSpot() {
      if (!this.isHiding) return;
      if (this.preHidePos) {
        this.x = this.preHidePos.x;
        this.y = this.preHidePos.y;
      }
      this.isHiding = false;
      this.hideSpot = null;
      this.preHidePos = null;
    }
  }

  global.HL = global.HL || {};
  global.HL.Player = Player;
})(window);
