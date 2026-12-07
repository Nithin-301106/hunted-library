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
    this.hidingSpot = null;
    this.isMoving = false;
    this.isSprinting = false;
    this.exhausted = false;
    this.noiseRadius = 0;
    this.noiseRipples = [];
    this.invulnTimer = 0;
    this.snaredTimer = 0;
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
    this.hidingSpot = null;
    this.exhausted = false;
    this.noiseRadius = 0;
    this.noiseRipples = [];
    this.invulnTimer = 0;
    this.snaredTimer = 0;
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
    this.hidingSpot = null;
    this.isHiding = false;
  }

  enterHideSpot(spot) {
    this.hidingSpot = {
      ...spot,
      prevX: this.x,
      prevY: this.y
    };
    this.vx = 0;
    this.vy = 0;
    this.isMoving = false;
    this.isSprinting = false;
    this.noiseRadius = 0;
    this.flashlightOn = false;
    this.isHiding = true;
    this.x = spot.x;
    this.y = spot.y;
  }

  exitHideSpot(level = null) {
    if (!this.hidingSpot) {
      this.isHiding = false;
      return;
    }
    if (this.hidingSpot.kind === "locker") {
      const targetX = this.hidingSpot.prevX ?? this.x;
      const targetY = this.hidingSpot.prevY ?? this.y;
      if (level) {
        const resolved = level.resolveCircleCollision(targetX, targetY, this.radius);
        this.x = resolved.x;
        this.y = resolved.y;
      } else {
        this.x = targetX;
        this.y = targetY;
      }
    }
    this.hidingSpot = null;
    this.isHiding = false;
  }

  rechargeBattery(amount) {
    this.battery = Math.min(100, this.battery + amount);
  }

  takeDamage(amount, sanityLoss = 12, snareDuration = 0) {
    if (this.invulnTimer > 0) return false;
    this.health = Math.max(0, this.health - amount);
    this.sanity = Math.max(0, this.sanity - sanityLoss);
    this.invulnTimer = 1.35;
    if (snareDuration > 0) {
      this.snaredTimer = Math.max(this.snaredTimer, snareDuration);
    }
    return true;
  }

  update(dt, controls, level, audio, ghostDistance, modifiers = null) {
    if (this.invulnTimer > 0) {
      this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    }
    if (this.snaredTimer > 0) {
      this.snaredTimer = Math.max(0, this.snaredTimer - dt);
    }

    const move = controls.getMovement();
    const moveMag = Math.hypot(move.x, move.y);

    // Handle active hiding spot state
    if (this.hidingSpot) {
      if (this.flashlightOn) {
        this.exitHideSpot(level);
      } else if (this.hidingSpot.kind === "alcove" && moveMag > 0.35) {
        this.exitHideSpot(level);
      } else {
        this.isMoving = false;
        this.isSprinting = false;
        this.noiseRadius = 0;
        this.vx = 0;
        this.vy = 0;
        this.isHiding = true;
        this.stamina = Math.min(100, this.stamina + 20 * dt);
        this.animState = "idle";
        this.animTimer += dt * 1.6;
        this.animFrame = Math.floor(this.animTimer) % 2;
        return;
      }
    }

    this.isMoving = moveMag > 0.05;

    const canSprint = !this.exhausted && this.stamina > 0.5;
    this.isSprinting = controls.isSprinting() && this.isMoving && canSprint;

    if (this.isSprinting) {
      const stmScale = modifiers?.staminaEfficiency ? 0.85 : 1;
      this.stamina = Math.max(0, this.stamina - 28 * stmScale * dt);
      if (this.stamina <= 0) {
        this.exhausted = true;
        this.isSprinting = false;
      }
    } else {
      const regenRate = this.isMoving ? 13 : 22;
      this.stamina = Math.min(100, this.stamina + regenRate * dt);
      if (this.exhausted && this.stamina >= 25) {
        this.exhausted = false;
      }
    }

    // Update sound ripples
    for (let i = this.noiseRipples.length - 1; i >= 0; i--) {
      const rp = this.noiseRipples[i];
      rp.radius += rp.speed * dt;
      rp.alpha -= 1.6 * dt;
      if (rp.alpha <= 0) {
        this.noiseRipples.splice(i, 1);
      }
    }

    const walkSpeed = 132;
    const sprintSpeed = 196;
    const snareMult = this.snaredTimer > 0 ? 0.58 : 1;
    const speed = (this.isSprinting ? sprintSpeed : walkSpeed) * snareMult;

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
      const tileUnder = level.worldToTile(this.x, this.y);
      const onCarpet = level.getTile(tileUnder.col, tileUnder.row) === "C";
      const baseNoise = this.isSprinting ? (onCarpet ? 260 : 320) : (onCarpet ? 55 : 85);
      const quietMult = this.isSprinting && modifiers?.quietFootsteps ? 0.8 : 1;
      this.noiseRadius = baseNoise * quietMult;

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
        if (this.isSprinting) {
          this.noiseRipples.push({
            x: this.x,
            y: this.y + 10,
            radius: 10,
            speed: 145,
            alpha: 0.55
          });
        }
        this.stepTimer = this.isSprinting ? 0.25 : 0.42;
      }

      // Walking animation cycle
      if (this.animState !== "walk") {
        this.animState = "walk";
        this.animTimer = 0;
      }
      this.animTimer += dt * (this.isSprinting ? 12 : 8);
      this.animFrame = WALK_SEQUENCE[Math.floor(this.animTimer) % WALK_SEQUENCE.length];
    } else {
      this.noiseRadius = 0;
      this.stepTimer = 0.08;
      if (this.animState !== "idle") {
        this.animState = "idle";
        this.animTimer = 0;
      }
      this.animTimer += dt * 2.2;
      this.animFrame = Math.floor(this.animTimer) % 2;
    }

    // Check stealth hiding alcove (also auto-hides when standing still/dark inside an alcove)
    this.isHiding = Boolean(this.hidingSpot) || (level.isInsideAlcove(this.x, this.y) && !this.flashlightOn);

    // Flashlight battery drain
    if (this.flashlightOn) {
      const batScale = modifiers?.batteryEfficiency ? 0.85 : 1;
      this.battery = Math.max(0, this.battery - 1.65 * batScale * dt);
      if (this.battery <= 0) {
        this.flashlightOn = false;
        audio.playClick();
      }
    }

    // Sanity dynamics
    const nearLight = level.sconces.some((s) => Math.hypot(s.x - this.x, s.y - this.y) < 110);
    const sanityMult = Math.max(0.65, 1 - (modifiers?.sanityShieldLevel || 0) * 0.14);
    if (ghostDistance < 190 && !this.isHiding) {
      this.sanity = Math.max(0, this.sanity - 7.5 * sanityMult * dt);
    } else if (!this.flashlightOn && !nearLight && !this.isHiding) {
      this.sanity = Math.max(0, this.sanity - 2.4 * sanityMult * dt);
    } else if (nearLight || this.flashlightOn) {
      this.sanity = Math.min(100, this.sanity + 2.8 * dt);
    }
  }

  render(ctx, time, spriteSheet = null) {
    ctx.save();

    if (this.invulnTimer > 0 && Math.floor(time * 16) % 2 === 0) {
      ctx.globalAlpha = 0.45;
    } else if (this.hidingSpot?.kind === "locker") {
      ctx.globalAlpha = 0.18;
    } else if (this.isHiding) {
      ctx.globalAlpha = 0.48;
    }

    // Running footstep noise ripples
    for (const rp of this.noiseRipples) {
      ctx.save();
      ctx.strokeStyle = `rgba(210, 82, 92, ${Math.max(0, rp.alpha)})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(rp.x, rp.y, rp.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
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
