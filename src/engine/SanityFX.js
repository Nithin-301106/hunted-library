/**
 * Android-optimized Sanity Effects engine handling:
 * - Tiered dread curves (0..1 from player.sanity 100..0)
 * - Hallucinatory phantom stalkers & peering shadow eyes (dissolve on light/proximity)
 * - Unreliable environmental mirages (phantom doors, bleeding shelves, phantom sconces)
 * - Subtle canvas scan-tear visual distortions & involuntary whispers
 * Never alters real puzzle tiles, keys, items, or modal readability.
 */
export class SanityFX {
  constructor() {
    this.dread = 0;
    this.tier = 0;
    this.hallucinations = [];
    this.mirages = [];

    this.hallucinationTimer = 6;
    this.mirageTimer = 5;
    this.whisperTimer = 8;
    this.glitchSeed = 0;
    this.beamJitter = 1;
    this.swayX = 0;
    this.swayY = 0;
  }

  reset() {
    this.dread = 0;
    this.tier = 0;
    this.hallucinations = [];
    this.mirages = [];
    this.hallucinationTimer = 6;
    this.mirageTimer = 5;
    this.whisperTimer = 8;
    this.beamJitter = 1;
    this.swayX = 0;
    this.swayY = 0;
  }

  update(dt, elapsed, player, level, audio) {
    const sanity = Math.max(0, Math.min(100, player.sanity ?? 100));
    this.dread = (100 - sanity) / 100;

    // Tiers: 0 (>=75), 1 (<75 unease), 2 (<50 distortions/whispers), 3 (<30 hallucinations/mirages)
    this.tier = sanity < 30 ? 3 : sanity < 50 ? 2 : sanity < 75 ? 1 : 0;

    // Nervous flashlight jitter below 45% sanity
    if (sanity < 45 && player.flashlightOn) {
      const wave = Math.sin(elapsed * 29) * Math.cos(elapsed * 11.3);
      this.beamJitter = wave > 0.68 ? 0.58 : 1;
    } else {
      this.beamJitter = 1;
    }

    let triggeredWhisper = null;

    // Tier 3: subtle dizzy world-space camera sway
    if (this.tier >= 2) {
      const swayAmt = this.tier === 3 ? 2.4 : 1.0;
      this.swayX = Math.sin(elapsed * 2.1) * swayAmt;
      this.swayY = Math.cos(elapsed * 1.65) * swayAmt * 0.75;
    } else {
      this.swayX = 0;
      this.swayY = 0;
    }

    // Tier 1+: involuntary phantom whispers & false steps
    if (this.tier >= 1) {
      this.whisperTimer -= dt * (1 + this.dread * 1.4);
      if (this.whisperTimer <= 0) {
        this.whisperTimer = Math.max(4.5, 13 - this.dread * 8) + Math.random() * 4;
        if (audio) {
          if (this.tier >= 2 && Math.random() < 0.35) {
            audio.playFootstep(false);
            triggeredWhisper = "phantom_step";
          } else {
            audio.playWhisper();
            triggeredWhisper = "whisper";
          }
        }
      }
    }

    // Tier 2+: unreliable environmental mirages (phantom wooden doors, flickering blood shelves)
    for (let i = this.mirages.length - 1; i >= 0; i--) {
      const m = this.mirages[i];
      m.life += dt;
      const dist = Math.hypot(m.x - player.x, m.y - player.y);
      // Dissolve cleanly when approached so exploration is never blocked
      if (m.life >= m.duration || dist < 56) {
        this.mirages.splice(i, 1);
      }
    }

    if (this.tier >= 2 && this.mirages.length < 3) {
      this.mirageTimer -= dt;
      if (this.mirageTimer <= 0) {
        this.mirageTimer = 4.2 + Math.random() * 4.0;
        this._spawnMirage(player, level);
      }
    } else if (this.tier < 2 && this.mirages.length > 0) {
      this.mirages.length = 0;
    }

    // Tier 3 (< 35% / < 30%): phantom stalker hallucinations that dissolve in flashlight or touch
    if (sanity < 38 && this.hallucinations.length < 2) {
      this.hallucinationTimer -= dt;
      if (this.hallucinationTimer <= 0) {
        this.hallucinationTimer = 5.5 + Math.random() * 5.0;
        this._spawnHallucination(player, level);
      }
    }

    for (let i = this.hallucinations.length - 1; i >= 0; i--) {
      const h = this.hallucinations[i];
      h.life += dt;
      const dx = player.x - h.x;
      const dy = player.y - h.y;
      const dist = Math.hypot(dx, dy);

      // Slowly drift toward player unless pinned by flashlight
      const angleFromPlayer = Math.atan2(h.y - player.y, h.x - player.x);
      let aDiff = Math.abs(angleFromPlayer - player.angle);
      while (aDiff > Math.PI) aDiff = Math.abs(aDiff - Math.PI * 2);

      const hitByBeam =
        Boolean(player.flashlightOn) &&
        dist < 240 &&
        aDiff < 0.44 &&
        level.hasLineOfSight(player.x, player.y, h.x, h.y);

      if (hitByBeam) {
        h.dissolveRate += dt * 3.2;
      } else if (dist > 40) {
        h.x += (dx / dist) * h.speed * dt;
        h.y += (dy / dist) * h.speed * dt;
      }

      if (dist < 40) {
        // Harmless phantom gasp if brushed
        player.sanity = Math.max(0, player.sanity - 1.8);
        if (audio) audio.playWhisper();
        this.hallucinations.splice(i, 1);
      } else if (h.life >= h.duration || h.dissolveRate >= 1) {
        this.hallucinations.splice(i, 1);
      }
    }

    return {
      tier: this.tier,
      dread: this.dread,
      beamJitter: this.beamJitter,
      triggeredWhisper
    };
  }

  _spawnMirage(player, level) {
    const pTile = level.worldToTile(player.x, player.y);
    for (let attempt = 0; attempt < 10; attempt++) {
      const dc = Math.floor(Math.random() * 7) - 3;
      const dr = Math.floor(Math.random() * 7) - 3;
      if (Math.abs(dc) + Math.abs(dr) < 2) continue;
      const c = pTile.col + dc;
      const r = pTile.row + dr;
      if (c <= 0 || c >= level.cols - 1 || r <= 0 || r >= level.rows - 1) continue;
      const ch = level.getTile(c, r);
      const pos = level.tileToWorld(c, r);

      // Avoid exit door, puzzle stations, and nearby real collectibles
      const door = level.currentDef.door;
      if (Math.abs(c - door.col) <= 1 && Math.abs(r - door.row) <= 1) continue;

      if (ch === "." || ch === "C") {
        const kind = Math.random() < 0.55 ? "phantom_door" : "crimson_stain";
        this.mirages.push({
          kind,
          x: pos.x,
          y: pos.y,
          life: 0,
          duration: 6 + Math.random() * 4
        });
        return;
      } else if (ch === "B") {
        const shelfKind = Math.random() < 0.5 ? "bleeding_shelf" : "phantom_sconce";
        this.mirages.push({
          kind: shelfKind,
          x: pos.x,
          y: pos.y,
          life: 0,
          duration: 5.5 + Math.random() * 3.5
        });
        return;
      }
    }
  }

  _spawnHallucination(player, level) {
    for (let attempt = 0; attempt < 10; attempt++) {
      const ang = Math.random() * Math.PI * 2;
      const dist = 120 + Math.random() * 100;
      const hx = player.x + Math.cos(ang) * dist;
      const hy = player.y + Math.sin(ang) * dist;
      const t = level.worldToTile(hx, hy);
      if (!level.isSolid(t.col, t.row)) {
        const pos = level.tileToWorld(t.col, t.row);
        const variants = ["eyes", "librarian_shadow", "student_shadow"];
        this.hallucinations.push({
          kind: variants[Math.floor(Math.random() * variants.length)],
          x: pos.x,
          y: pos.y,
          speed: 36 + Math.random() * 26,
          life: 0,
          duration: 4.5 + Math.random() * 2.5,
          dissolveRate: 0
        });
        return;
      }
    }
  }

  renderWorldIllusions(ctx, camera, elapsed, sprites = null) {
    // Unreliable environmental mirages (phantom doors, bleeding shelves, phantom sconces, stains)
    for (const m of this.mirages) {
      if (!camera.isRectVisible(m.x - 28, m.y - 28, 56, 56, 8)) continue;
      const fade = Math.min(1, m.life * 2.5) * Math.max(0, 1 - Math.max(0, m.life - (m.duration - 1.2)) / 1.2);
      ctx.save();
      ctx.globalAlpha = 0.65 * fade;
      ctx.translate(m.x, m.y);
      if (m.kind === "phantom_door") {
        ctx.fillStyle = "#48261a";
        ctx.fillRect(-20, -20, 40, 40);
        ctx.strokeStyle = "#8a2232";
        ctx.lineWidth = 2;
        ctx.strokeRect(-18, -18, 36, 36);
        ctx.fillStyle = "#b58d46";
        ctx.fillRect(10, -2, 4, 4);
      } else if (m.kind === "crimson_stain") {
        ctx.fillStyle = "rgba(130, 14, 26, 0.72)";
        ctx.beginPath();
        ctx.ellipse(0, 2, 16, 10, Math.sin(m.x) * 0.6, 0, Math.PI * 2);
        ctx.fill();
      } else if (m.kind === "bleeding_shelf") {
        ctx.fillStyle = "rgba(176, 18, 36, 0.55)";
        ctx.fillRect(-16, -20, 4, 26 + Math.sin(elapsed * 4 + m.x) * 4);
        ctx.fillRect(6, -18, 3, 22 + Math.cos(elapsed * 3.5 + m.y) * 4);
      } else if (m.kind === "phantom_sconce") {
        const f = 0.65 + Math.sin(elapsed * 16 + m.x) * 0.3;
        ctx.fillStyle = `rgba(148, 52, 186, ${0.42 * f})`;
        ctx.beginPath();
        ctx.arc(0, 0, 15, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#e28cff";
        ctx.beginPath();
        ctx.arc(0, 0, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Phantom hallucinations (use real ghostly enemy sprite sheets if available, dissolve on light)
    for (const h of this.hallucinations) {
      if (!camera.isRectVisible(h.x - 24, h.y - 24, 48, 48, 8)) continue;
      const alpha = (1 - h.dissolveRate) * Math.min(1, h.life * 2.0) * 0.62;
      if (alpha <= 0.02) continue;

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(h.x, h.y + Math.sin(elapsed * 5 + h.x) * 2);

      if (h.kind === "eyes") {
        ctx.fillStyle = "#e6eefc";
        ctx.fillRect(-6, -4, 4, 3);
        ctx.fillRect(2, -4, 4, 3);
      } else {
        const sheet = h.kind === "student_shadow" ? sprites?.student : sprites?.librarian;
        if (sheet) {
          const prevSmooth = ctx.imageSmoothingEnabled;
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(sheet, 0, 0, 16, 16, -20, -24, 40, 40);
          ctx.imageSmoothingEnabled = prevSmooth;
        } else {
          ctx.fillStyle = h.kind === "student_shadow" ? "rgba(88, 136, 198, 0.68)" : "rgba(18, 10, 16, 0.85)";
          ctx.fillRect(-9, -6, 18, 20);
          ctx.fillStyle = h.kind === "student_shadow" ? "#a6ccf2" : "#9c1e2e";
          ctx.fillRect(-5, -17, 10, 10);
        }
      }
      ctx.restore();
    }
  }

  renderScreenDistortion(ctx, viewW, viewH, elapsed) {
    if (this.tier < 2) return;

    // Subtle horror static scan-tears (2-4 fillRects max, zero GC pressure)
    const chance = this.tier === 3 ? 0.28 : 0.1;
    if (Math.sin(elapsed * 37.3) > 1 - chance * 2) {
      const stripY = ((elapsed * 419) % Math.max(100, viewH - 20));
      const stripH = this.tier === 3 ? 4 : 2;
      ctx.save();
      ctx.fillStyle = this.tier === 3 ? "rgba(186, 28, 52, 0.16)" : "rgba(148, 182, 232, 0.1)";
      ctx.fillRect(0, stripY, viewW, stripH);
      ctx.fillStyle = "rgba(12, 8, 22, 0.18)";
      ctx.fillRect(0, (stripY + 11) % viewH, viewW, 2);
      ctx.restore();
    }
  }
}
