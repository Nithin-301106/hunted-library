const DIR_ROW = {
  down: 0,
  up: 1,
  left: 2,
  right: 3
};

const WALK_SEQUENCE = [2, 0, 3, 0];

/**
 * Playable student character: movement, 4-direction facing, idle/walk pixel-art animation,
 * stealth hiding, stamina, sanity, and flashlight battery.
 */
export class Player {
  constructor(x = 0, y = 0) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.radius = 14;
    this.angle = 0;
    this.facing = "right";

    this.health = 100;
    this.sanity = 100;
    this.stamina = 100;
    this.battery = 100;

    this.flashlightOn = true;
    this.isHiding = false;
    this.isMoving = false;
    this.isSprinting = false;
    this.invulnTimer = 0;
    this.stepTimer = 0;

    this.animState = "idle";
    this.animTimer = 0;
    this.animFrame = 0;
  }

  resetStats() {
    this.health = 100;
    this.sanity = 100;
    this.stamina = 100;
    this.battery = 100;
    this.flashlightOn = true;
    this.isHiding = false;
    this.invulnTimer = 0;
    this.stepTimer = 0;
    this.facing = "right";
    this.animState = "idle";
    this.animTimer = 0;
    this.animFrame = 0;
  }

  setPosition(x, y) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
  }

  rechargeBattery(amount) {
    this.battery = Math.min(100, this.battery + amount);
  }

  takeDamage(amount) {
    if (this.invulnTimer > 0) return false;
    this.health = Math.max(0, this.health - amount);
    this.sanity = Math.max(0, this.sanity - 12);
    this.invulnTimer = 1.35;
    return true;
  }

  update(dt, controls, level, audio, ghostDistance) {
    if (this.invulnTimer > 0) {
      this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    }

    if (controls.consumeFlashlight()) {
      if (this.battery > 0) {
        this.flashlightOn = !this.flashlightOn;
        audio.playClick();
      } else {
        this.flashlightOn = false;
      }
    }

    const move = controls.getMovement();
    const moveMag = Math.hypot(move.x, move.y);
    this.isMoving = moveMag > 0.05;

    const wantsSprint = controls.isSprinting() && this.isMoving && this.stamina > 2;
    this.isSprinting = wantsSprint;

    if (this.isSprinting) {
      this.stamina = Math.max(0, this.stamina - 28 * dt);
    } else {
      this.stamina = Math.min(100, this.stamina + 18 * dt);
    }

    const walkSpeed = 132;
    const sprintSpeed = 196;
    const speed = this.isSprinting ? sprintSpeed : walkSpeed;

    const targetVx = this.isMoving ? move.x * speed : 0;
    const targetVy = this.isMoving ? move.y * speed : 0;
    const accelRate = this.isMoving ? 18 : 22;
    const blend = Math.min(1, accelRate * dt);

    this.vx += (targetVx - this.vx) * blend;
    this.vy += (targetVy - this.vy) * blend;

    if (Math.hypot(this.vx, this.vy) > 1) {
      const moved = level.moveCircle(this.x, this.y, this.vx * dt, this.vy * dt, this.radius);
      this.x = moved.x;
      this.y = moved.y;
      if (moved.blockedX) this.vx = 0;
      if (moved.blockedY) this.vy = 0;
    } else {
      this.vx = 0;
      this.vy = 0;
    }

    if (this.isMoving) {
      // Update 4-direction cardinal sprite facing
      if (Math.abs(move.x) >= Math.abs(move.y)) {
        this.facing = move.x >= 0 ? "right" : "left";
      } else {
        this.facing = move.y >= 0 ? "down" : "up";
      }

      // Smooth 360-degree flashlight aim angle
      const targetAngle = Math.atan2(move.y, move.x);
      let diff = targetAngle - this.angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.angle += diff * Math.min(1, dt * 14);

      this.stepTimer -= dt;
      if (this.stepTimer <= 0) {
        audio.playFootstep(this.isSprinting);
        this.stepTimer = this.isSprinting ? 0.26 : 0.42;
      }

      // Walking animation cycle
      if (this.animState !== "walk") {
        this.animState = "walk";
        this.animTimer = 0;
      }
      this.animTimer += dt * (this.isSprinting ? 12 : 8);
      this.animFrame = WALK_SEQUENCE[Math.floor(this.animTimer) % WALK_SEQUENCE.length];
    } else {
      this.stepTimer = 0.08;
      if (this.animState !== "idle") {
        this.animState = "idle";
        this.animTimer = 0;
      }
      this.animTimer += dt * 2.2;
      this.animFrame = Math.floor(this.animTimer) % 2;
    }

    // Check stealth hiding alcove
    this.isHiding = level.isInsideAlcove(this.x, this.y) && !this.flashlightOn;

    // Flashlight battery drain
    if (this.flashlightOn) {
      this.battery = Math.max(0, this.battery - 1.65 * dt);
      if (this.battery <= 0) {
        this.flashlightOn = false;
        audio.playClick();
      }
    }

    // Sanity dynamics
    const nearLight = level.sconces.some((s) => Math.hypot(s.x - this.x, s.y - this.y) < 110);
    if (ghostDistance < 190 && !this.isHiding) {
      this.sanity = Math.max(0, this.sanity - 7.5 * dt);
    } else if (!this.flashlightOn && !nearLight && !this.isHiding) {
      this.sanity = Math.max(0, this.sanity - 2.4 * dt);
    } else if (nearLight || this.flashlightOn) {
      this.sanity = Math.min(100, this.sanity + 2.8 * dt);
    }
  }

  render(ctx, time, spriteSheet = null) {
    ctx.save();

    if (this.invulnTimer > 0 && Math.floor(time * 16) % 2 === 0) {
      ctx.globalAlpha = 0.45;
    } else if (this.isHiding) {
      ctx.globalAlpha = 0.52;
    }

    // Ground contact shadow
    ctx.fillStyle = "rgba(0, 0, 0, 0.42)";
    ctx.beginPath();
    ctx.ellipse(this.x, this.y + 11, 11, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    if (spriteSheet) {
      const row = DIR_ROW[this.facing] ?? 0;
      const col = this.animFrame;
      const prevSmooth = ctx.imageSmoothingEnabled;
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(
        spriteSheet,
        col * 16,
        row * 16,
        16,
        16,
        Math.round(this.x - 18),
        Math.round(this.y - 22),
        36,
        36
      );
      ctx.imageSmoothingEnabled = prevSmooth;

      // Subtle flashlight lens spark aligned to facing
      if (this.flashlightOn && this.battery > 0) {
        const sparkOffset = {
          down: { x: 10, y: 2 },
          up: { x: 9, y: -4 },
          left: { x: -12, y: -1 },
          right: { x: 12, y: -1 }
        }[this.facing];
        ctx.fillStyle = "#ffe89e";
        ctx.beginPath();
        ctx.arc(this.x + sparkOffset.x, this.y + sparkOffset.y, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
      return;
    }

    // Procedural pixel-art fallback if sprite sheet hasn't loaded
    ctx.translate(Math.round(this.x), Math.round(this.y));
    const bobY = this.animState === "idle" ? this.animFrame : (this.animFrame >= 2 ? -1 : 0);
    ctx.fillStyle = "#252c3b";
    ctx.fillRect(-8, -4 + bobY, 16, 12);
    ctx.fillStyle = "#981a28";
    ctx.fillRect(-2, -3 + bobY, 4, 6);
    ctx.fillStyle = "#dfc0a5";
    ctx.fillRect(-6, -14 + bobY, 12, 10);
    ctx.fillStyle = "#201923";
    ctx.fillRect(-7, -16 + bobY, 14, 5);
    ctx.restore();
  }

  serialize() {
    return {
      x: this.x,
      y: this.y,
      angle: this.angle,
      facing: this.facing,
      health: this.health,
      sanity: this.sanity,
      stamina: this.stamina,
      battery: this.battery,
      flashlightOn: this.flashlightOn
    };
  }

  deserialize(data) {
    if (!data) return;
    if (typeof data.x === "number") this.x = data.x;
    if (typeof data.y === "number") this.y = data.y;
    if (typeof data.angle === "number") this.angle = data.angle;
    if (typeof data.facing === "string" && DIR_ROW[data.facing] !== undefined) {
      this.facing = data.facing;
    }
    if (typeof data.health === "number") this.health = data.health;
    if (typeof data.sanity === "number") this.sanity = data.sanity;
    if (typeof data.stamina === "number") this.stamina = data.stamina;
    if (typeof data.battery === "number") this.battery = data.battery;
    if (typeof data.flashlightOn === "boolean") this.flashlightOn = data.flashlightOn;
  }
}
