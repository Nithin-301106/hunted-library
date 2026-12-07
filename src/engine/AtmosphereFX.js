/**
 * Android-optimized atmospheric effects engine:
 * - Pre-baked offscreen fog stamps (zero per-frame gradient allocations)
 * - Fixed-size dust/ash particle pool rendered with fillRect
 * - Animated swaying shadow tendrils
 * - Occasional environmental disturbances (cold drafts, light surges, distant thuds)
 */
export class AtmosphereFX {
  constructor() {
    this.lowPower = false;
    this.worldW = 1152;
    this.worldH = 720;

    // Pre-baked fog & soft shadow stamps (zero per-frame gradient/path allocations)
    this.greyFogStamp = this._bakeRadialStamp("rgba(116, 110, 106, 0.16)", "rgba(116, 110, 106, 0.06)");
    this.crimsonFogStamp = this._bakeRadialStamp("rgba(135, 18, 30, 0.14)", "rgba(135, 18, 30, 0.05)");
    this.shadowStamp = this._bakeRadialStamp("rgba(4, 2, 6, 0.44)", "rgba(4, 2, 6, 0.18)");

    // Pre-allocated fog wisps
    this.fogWisps = Array.from({ length: 8 }, (_, i) => ({
      x: (i * 173) % 1152,
      y: ((i * 119) % 620) + 50,
      vx: 10 + (i % 3) * 5,
      vy: (i % 2 === 0 ? 1 : -1) * 2.5,
      scale: 1.5 + (i % 3) * 0.65,
      crimson: i % 3 === 0,
      phase: i * 1.1
    }));

    // Zero-GC dust particle pool with pre-computed color strings
    this.dustPool = Array.from({ length: 44 }, (_, i) => {
      const alpha = (0.18 + (i % 4) * 0.08).toFixed(2);
      const crimson = i % 6 === 0;
      return {
        x: (i * 89) % 1152,
        y: (i * 61) % 720,
        vx: ((i % 5) - 2) * 4,
        vy: -5 - (i % 4) * 2.5,
        size: i % 4 === 0 ? 2 : 1.5,
        color: crimson ? `rgba(182, 42, 54, ${alpha})` : `rgba(198, 190, 178, ${alpha})`
      };
    });

    // Animated swaying dark shadow tendrils anchored around rooms
    this.shadowTendrils = Array.from({ length: 10 }, (_, i) => ({
      x: ((i * 197 + 90) % 1040) + 56,
      y: ((i * 131 + 80) % 580) + 70,
      radius: 26 + (i % 3) * 12,
      phase: i * 0.9
    }));

    this.disturbanceTimer = 11;
    this.activeDisturbance = null;
    this.disturbanceTimeLeft = 0;
    this.gustBiasX = 0;
    this.lightMultiplier = 1;
  }

  _bakeRadialStamp(innerColor, midColor) {
    const size = 96;
    const c = document.createElement("canvas");
    c.width = size;
    c.height = size;
    const ctx = c.getContext("2d");
    const g = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
    g.addColorStop(0, innerColor);
    g.addColorStop(0.55, midColor);
    g.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
    return c;
  }

  setLowPowerMode(enabled) {
    this.lowPower = Boolean(enabled);
  }

  configureWorld(worldWidth, worldHeight) {
    this.worldW = Math.max(320, worldWidth);
    this.worldH = Math.max(240, worldHeight);

    for (let i = 0; i < this.fogWisps.length; i++) {
      this.fogWisps[i].x = this.fogWisps[i].x % this.worldW;
      this.fogWisps[i].y = this.fogWisps[i].y % this.worldH;
    }
    for (let i = 0; i < this.dustPool.length; i++) {
      this.dustPool[i].x = this.dustPool[i].x % this.worldW;
      this.dustPool[i].y = this.dustPool[i].y % this.worldH;
    }
    for (let i = 0; i < this.shadowTendrils.length; i++) {
      this.shadowTendrils[i].x = ((this.shadowTendrils[i].x - 48) % Math.max(96, this.worldW - 96)) + 48;
      this.shadowTendrils[i].y = ((this.shadowTendrils[i].y - 48) % Math.max(96, this.worldH - 96)) + 48;
    }

    this.disturbanceTimer = 9 + Math.random() * 6;
    this.activeDisturbance = null;
    this.disturbanceTimeLeft = 0;
    this.gustBiasX = 0;
    this.lightMultiplier = 1;
  }

  update(dt, elapsed, player, audio, camera) {
    // Update drifting fog wisps
    const fogCount = this.lowPower ? 4 : this.fogWisps.length;
    for (let i = 0; i < fogCount; i++) {
      const f = this.fogWisps[i];
      f.x += (f.vx + this.gustBiasX * 0.55) * dt;
      f.y += (f.vy + Math.sin(elapsed * 0.5 + f.phase) * 3) * dt;
      if (f.x > this.worldW + 140) f.x = -140;
      if (f.x < -140) f.x = this.worldW + 140;
      if (f.y > this.worldH + 80) f.y = -80;
      if (f.y < -80) f.y = this.worldH + 80;
    }

    // Update dust pool
    const dustCount = this.lowPower ? 20 : this.dustPool.length;
    for (let i = 0; i < dustCount; i++) {
      const p = this.dustPool[i];
      p.x += (p.vx + this.gustBiasX) * dt;
      p.y += p.vy * dt;
      if (p.x > this.worldW) p.x = 0;
      if (p.x < 0) p.x = this.worldW;
      if (p.y < 0) p.y = this.worldH;
      if (p.y > this.worldH) p.y = 0;
    }

    // Update active environmental disturbance
    let triggered = null;
    if (this.disturbanceTimeLeft > 0) {
      this.disturbanceTimeLeft -= dt;
      if (this.activeDisturbance === "flicker") {
        const wave = Math.sin(elapsed * 38) * Math.cos(elapsed * 17);
        this.lightMultiplier = wave > 0.2 ? 0.28 : 1.08;
      }
      if (this.disturbanceTimeLeft <= 0) {
        this.activeDisturbance = null;
        this.gustBiasX = 0;
        this.lightMultiplier = 1;
      }
    } else {
      this.disturbanceTimer -= dt;
      if (this.disturbanceTimer <= 0) {
        this.disturbanceTimer = 14 + Math.random() * 11;
        const kinds = ["draft", "flicker", "thud", "whisper"];
        const kind = kinds[Math.floor(Math.random() * kinds.length)];
        this.activeDisturbance = kind;
        triggered = kind;

        if (kind === "draft") {
          this.disturbanceTimeLeft = 1.9;
          this.gustBiasX = Math.random() < 0.5 ? 48 : -48;
          if (camera) camera.shake(1.6, 0.35);
          if (audio) audio.playDisturbance("draft");
        } else if (kind === "flicker") {
          this.disturbanceTimeLeft = 1.6;
          if (audio) audio.playDisturbance("flicker");
        } else if (kind === "whisper") {
          this.disturbanceTimeLeft = 1.8;
          if (audio) audio.playDisturbance("whisper");
        } else {
          this.disturbanceTimeLeft = 0.9;
          if (camera) camera.shake(3.4, 0.3);
          if (audio) audio.playDisturbance("thud");
          // Scatter dust near player on ceiling/shelf thud
          const burstCount = Math.min(8, dustCount);
          for (let i = 0; i < burstCount; i++) {
            const p = this.dustPool[i];
            p.x = player.x + (Math.random() - 0.5) * 180;
            p.y = player.y + (Math.random() - 0.5) * 120;
          }
        }
      }
    }

    return {
      disturbanceTriggered: triggered,
      lightMultiplier: this.lightMultiplier
    };
  }

  renderWorldShadowsAndDust(ctx, camera, elapsed) {
    // Animated creeping shadows in world space using pre-baked stamp (frustum-culled)
    const tendrilCount = this.lowPower ? 5 : this.shadowTendrils.length;
    for (let i = 0; i < tendrilCount; i++) {
      const t = this.shadowTendrils[i];
      const diam = (t.radius + 6) * 2;
      if (!camera.isRectVisible(t.x - t.radius - 10, t.y - t.radius - 10, diam + 20, diam + 20, 4)) continue;
      const swayX = Math.sin(elapsed * 1.4 + t.phase) * 7;
      const swayY = Math.cos(elapsed * 1.1 + t.phase) * 5;
      const pulse = 1 + Math.sin(elapsed * 2 + t.phase) * 0.14;
      const w = diam * pulse;
      const h = w * 0.72;
      ctx.drawImage(this.shadowStamp, t.x + swayX - w / 2, t.y + swayY - h / 2, w, h);
    }

    // Dust & ash particles using pre-computed colors + fillRect (zero GC allocations)
    const dustCount = this.lowPower ? 20 : this.dustPool.length;
    for (let i = 0; i < dustCount; i++) {
      const p = this.dustPool[i];
      if (!camera.isRectVisible(p.x - 4, p.y - 4, 8, 8, 4)) continue;
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x, p.y, p.size, p.size);
    }
  }

  renderFogOverlay(ctx, camera) {
    // Soft pre-baked fog wisps drawn over lighting for gothic depth
    const fogCount = this.lowPower ? 4 : this.fogWisps.length;
    const camX = Math.round(camera.getRenderX());
    const camY = Math.round(camera.getRenderY());

    for (let i = 0; i < fogCount; i++) {
      const f = this.fogWisps[i];
      const size = 96 * f.scale;
      const half = size / 2;
      if (!camera.isRectVisible(f.x - half, f.y - half, size, size, 12)) continue;
      const stamp = f.crimson ? this.crimsonFogStamp : this.greyFogStamp;
      ctx.drawImage(stamp, f.x - camX - half, f.y - camY - half, size, size);
    }
  }
}
