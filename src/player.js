/**
 * Player character state, movement, stealth, stamina, sanity, and flashlight battery.
 */
export class Player {
  constructor(x = 0, y = 0) {
    this.x = x;
    this.y = y;
    this.radius = 14;
    this.angle = 0;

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
  }

  setPosition(x, y) {
    this.x = x;
    this.y = y;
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

    const walkSpeed = 128;
    const sprintSpeed = 192;
    const speed = this.isSprinting ? sprintSpeed : walkSpeed;

    if (this.isMoving) {
      const nextX = this.x + move.x * speed * dt;
      const nextY = this.y + move.y * speed * dt;
      const resolved = level.resolveCircleCollision(nextX, nextY, this.radius);
      this.x = resolved.x;
      this.y = resolved.y;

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
    } else {
      this.stepTimer = 0.08;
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

  render(ctx, time, spriteImg = null) {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.angle);

    if (this.invulnTimer > 0 && Math.floor(time * 16) % 2 === 0) {
      ctx.globalAlpha = 0.45;
    } else if (this.isHiding) {
      ctx.globalAlpha = 0.52;
    }

    if (spriteImg) {
      ctx.drawImage(spriteImg, -18, -18, 36, 36);
      ctx.restore();
      return;
    }

    // Coat / shoulders
    ctx.fillStyle = "#364559";
    ctx.beginPath();
    ctx.ellipse(0, 0, 12, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#161d26";
    ctx.lineWidth = 2;
    ctx.stroke();

    // Flashlight in hand
    ctx.fillStyle = "#a5abb5";
    ctx.fillRect(8, 5, 10, 4);
    if (this.flashlightOn) {
      ctx.fillStyle = "#ffe89e";
      ctx.beginPath();
      ctx.arc(18, 7, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Head
    ctx.fillStyle = "#d9b99b";
    ctx.beginPath();
    ctx.arc(1, 0, 8, 0, Math.PI * 2);
    ctx.fill();

    // Hair
    ctx.fillStyle = "#221a18";
    ctx.beginPath();
    ctx.arc(-1, 0, 8, Math.PI * 0.45, Math.PI * 1.55);
    ctx.fill();

    ctx.restore();
  }

  serialize() {
    return {
      x: this.x,
      y: this.y,
      angle: this.angle,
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
    if (typeof data.health === "number") this.health = data.health;
    if (typeof data.sanity === "number") this.sanity = data.sanity;
    if (typeof data.stamina === "number") this.stamina = data.stamina;
    if (typeof data.battery === "number") this.battery = data.battery;
    if (typeof data.flashlightOn === "boolean") this.flashlightOn = data.flashlightOn;
  }
}
