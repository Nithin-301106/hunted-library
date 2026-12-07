export const GHOST_STATE = {
  PATROL: "PATROL",
  INVESTIGATE: "INVESTIGATE",
  CHASE: "CHASE",
  SEARCH: "SEARCH"
};

const DIR_ROW = {
  down: 0,
  up: 1,
  left: 2,
  right: 3
};

const MOVE_SEQUENCE = [2, 0, 3, 0];

/**
 * The Faceless Librarian enemy: patrols the stacks, investigates noise,
 * hunts on line-of-sight, and animates across 4 directions (idle & movement).
 */
export class Ghost {
  constructor() {
    this.x = 0;
    this.y = 0;
    this.radius = 15;
    this.angle = 0;
    this.facing = "down";
    this.state = GHOST_STATE.PATROL;

    this.animState = "idle";
    this.animTimer = 0;
    this.animFrame = 0;

    this.waypoints = [];
    this.waypointIndex = 0;
    this.targetX = 0;
    this.targetY = 0;
    this.stateTimer = 0;
    this.stuckTimer = 0;
    this.lastPos = { x: 0, y: 0 };

    this.patrolSpeed = 76;
    this.chaseSpeed = 132;
    this.sightRange = 290;
    this.hearingRange = 230;
    this.compromisedSpot = null;
  }

  configure(level) {
    const def = level.currentDef;
    const spawn = level.tileToWorld(def.ghostSpawn.col, def.ghostSpawn.row);
    this.x = spawn.x;
    this.y = spawn.y;
    this.lastPos = { x: this.x, y: this.y };
    this.waypoints = def.ghostWaypoints.map((w) => level.tileToWorld(w.col, w.row));
    this.waypointIndex = 0;
    this.targetX = this.waypoints[0]?.x ?? this.x;
    this.targetY = this.waypoints[0]?.y ?? this.y;
    this.state = GHOST_STATE.PATROL;
    this.stateTimer = 0;
    this.compromisedSpot = null;
    this.facing = "down";
    this.animState = "idle";
    this.animTimer = 0;
    this.animFrame = 0;
    this.patrolSpeed = def.ghostSpeed.patrol;
    this.chaseSpeed = def.ghostSpeed.chase;
  }

  notifyPlayerHid(spot, seenByGhost) {
    if (seenByGhost && spot) {
      this.compromisedSpot = { col: spot.col, row: spot.row, timer: 4.5 };
    } else {
      this.compromisedSpot = null;
      if (this.state === GHOST_STATE.CHASE || this.state === GHOST_STATE.INVESTIGATE) {
        this.state = GHOST_STATE.SEARCH;
        this.stateTimer = 2.2;
      }
    }
  }

  update(dt, player, level, audio) {
    const prevState = this.state;
    const distToPlayer = Math.hypot(player.x - this.x, player.y - this.y);

    if (this.compromisedSpot) {
      this.compromisedSpot.timer -= dt;
      if (!player.isHiding || this.compromisedSpot.timer <= 0) {
        this.compromisedSpot = null;
      }
    }

    const spotCompromised = Boolean(
      this.compromisedSpot &&
      player.hidingSpot &&
      this.compromisedSpot.col === player.hidingSpot.col &&
      this.compromisedSpot.row === player.hidingSpot.row
    );

    const hasLOS =
      (!player.isHiding || spotCompromised) &&
      level.hasLineOfSight(this.x, this.y, player.x, player.y);

    const effectiveSight = player.flashlightOn ? this.sightRange : this.sightRange * 0.65;
    const canSeePlayer = hasLOS && distToPlayer <= effectiveSight;
    const effectiveNoise = Math.max(player.noiseRadius || 0, player.isSprinting ? this.hearingRange : 0);
    const canHearNoise = !player.isHiding && effectiveNoise > 0 && distToPlayer <= effectiveNoise;

    if (canSeePlayer) {
      this.state = GHOST_STATE.CHASE;
      this.targetX = player.x;
      this.targetY = player.y;
      this.stateTimer = 3.2;
      if (prevState !== GHOST_STATE.CHASE) {
        audio.playGhostAlert();
      }
    } else if (this.state === GHOST_STATE.CHASE) {
      this.stateTimer -= dt;
      if (this.stateTimer <= 0 || Math.hypot(this.targetX - this.x, this.targetY - this.y) < 18) {
        this.state = GHOST_STATE.SEARCH;
        this.stateTimer = 2.4;
      }
    } else if (canHearNoise) {
      this.state = GHOST_STATE.INVESTIGATE;
      this.targetX = player.x;
      this.targetY = player.y;
      this.stateTimer = 4.2;
    } else if (this.state === GHOST_STATE.INVESTIGATE) {
      this.stateTimer -= dt;
      if (this.stateTimer <= 0 || Math.hypot(this.targetX - this.x, this.targetY - this.y) < 18) {
        this.state = GHOST_STATE.SEARCH;
        this.stateTimer = 2.0;
      }
    } else if (this.state === GHOST_STATE.SEARCH) {
      this.angle += 2.4 * dt;
      this.stateTimer -= dt;
      if (this.stateTimer <= 0) {
        this.state = GHOST_STATE.PATROL;
        this._advanceWaypoint(true);
      }
    }

    // Movement steering & animation state
    let isMovingNow = false;
    if (this.state !== GHOST_STATE.SEARCH) {
      if (this.state === GHOST_STATE.PATROL && this.waypoints.length > 0) {
        const wp = this.waypoints[this.waypointIndex];
        this.targetX = wp.x;
        this.targetY = wp.y;
        if (Math.hypot(wp.x - this.x, wp.y - this.y) < 16) {
          this.waypointIndex = (this.waypointIndex + 1) % this.waypoints.length;
        }
      }

      const speed =
        this.state === GHOST_STATE.CHASE
          ? this.chaseSpeed
          : this.state === GHOST_STATE.INVESTIGATE
            ? (this.patrolSpeed + this.chaseSpeed) * 0.5
            : this.patrolSpeed;
      const dx = this.targetX - this.x;
      const dy = this.targetY - this.y;
      const dist = Math.hypot(dx, dy);

      if (dist > 2) {
        const vx = (dx / dist) * speed;
        const vy = (dy / dist) * speed;
        const next = level.moveCircle(this.x, this.y, vx * dt, vy * dt, this.radius);
        this.x = next.x;
        this.y = next.y;
        this.angle = Math.atan2(dy, dx);
        isMovingNow = true;

        if (Math.abs(dx) >= Math.abs(dy)) {
          this.facing = dx >= 0 ? "right" : "left";
        } else {
          this.facing = dy >= 0 ? "down" : "up";
        }
      }

      // Corner recovery if stuck
      const moved = Math.hypot(this.x - this.lastPos.x, this.y - this.lastPos.y);
      this.lastPos = { x: this.x, y: this.y };
      if (moved < 8 * dt) {
        this.stuckTimer += dt;
        if (this.stuckTimer > 0.8) {
          this.stuckTimer = 0;
          this.state = GHOST_STATE.PATROL;
          this._advanceWaypoint(true);
        }
      } else {
        this.stuckTimer = 0;
      }
    } else {
      // Looking around during SEARCH idle state
      const lookX = Math.cos(this.angle);
      const lookY = Math.sin(this.angle);
      if (Math.abs(lookX) >= Math.abs(lookY)) {
        this.facing = lookX >= 0 ? "right" : "left";
      } else {
        this.facing = lookY >= 0 ? "down" : "up";
      }
    }

    if (isMovingNow) {
      if (this.animState !== "move") {
        this.animState = "move";
        this.animTimer = 0;
      }
      const fps = this.state === GHOST_STATE.CHASE ? 12 : this.state === GHOST_STATE.INVESTIGATE ? 8.5 : 6.5;
      this.animTimer += dt * fps;
      this.animFrame = MOVE_SEQUENCE[Math.floor(this.animTimer) % MOVE_SEQUENCE.length];
    } else {
      if (this.animState !== "idle") {
        this.animState = "idle";
        this.animTimer = 0;
      }
      this.animTimer += dt * 2.6;
      this.animFrame = Math.floor(this.animTimer) % 2;
    }

    const spotCompromisedCatch = Boolean(
      this.compromisedSpot &&
      player.hidingSpot &&
      this.compromisedSpot.col === player.hidingSpot.col &&
      this.compromisedSpot.row === player.hidingSpot.row
    );
    const catchDist = spotCompromisedCatch ? 42 : this.radius + player.radius + 3;
    const caughtPlayer = (!player.isHiding || spotCompromisedCatch) && distToPlayer < catchDist;
    return {
      caughtPlayer,
      distance: distToPlayer,
      stateChanged: prevState !== this.state ? this.state : null
    };
  }

  _advanceWaypoint(pickNearest = false) {
    if (this.waypoints.length === 0) return;
    if (pickNearest) {
      let bestIdx = 0;
      let bestDist = Infinity;
      for (let i = 0; i < this.waypoints.length; i++) {
        const d = Math.hypot(this.waypoints[i].x - this.x, this.waypoints[i].y - this.y);
        if (d < bestDist) {
          bestDist = d;
          bestIdx = i;
        }
      }
      this.waypointIndex = (bestIdx + 1) % this.waypoints.length;
    } else {
      this.waypointIndex = (this.waypointIndex + 1) % this.waypoints.length;
    }
  }

  render(ctx, time, visible, spriteSheet = null) {
    if (!visible) return;
    const hover = Math.sin(time * 3.8) * 2.5;
    const chasing = this.state === GHOST_STATE.CHASE;

    // Ground dark shadow beneath hovering gown
    ctx.save();
    ctx.fillStyle = "rgba(0, 0, 0, 0.45)";
    ctx.beginPath();
    ctx.ellipse(this.x, this.y + 13, 13, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.translate(this.x, this.y + hover);

    // Chilling crimson/ash aura
    const aura = ctx.createRadialGradient(0, 0, 4, 0, 0, chasing ? 38 : 30);
    aura.addColorStop(0, chasing ? "rgba(195, 22, 42, 0.48)" : "rgba(120, 114, 110, 0.24)");
    aura.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, chasing ? 38 : 30, 0, Math.PI * 2);
    ctx.fill();

    if (spriteSheet) {
      const row = DIR_ROW[this.facing] ?? 0;
      const col = this.animFrame;
      const prevSmooth = ctx.imageSmoothingEnabled;
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(spriteSheet, col * 16, row * 16, 16, 16, -20, -24, 40, 40);
      ctx.imageSmoothingEnabled = prevSmooth;
      ctx.restore();
      return;
    }

    // Faceless Librarian pixel-art fallback silhouette
    const bob = this.animState === "idle" ? this.animFrame : (this.animFrame >= 2 ? -1 : 0);
    ctx.fillStyle = "#181218";
    ctx.fillRect(-10, -4 + bob, 20, 18);
    ctx.fillStyle = "#76101c";
    ctx.fillRect(-4, -2 + bob, 8, 10);
    ctx.fillStyle = "#d6cec6";
    ctx.fillRect(-6, -16 + bob, 12, 11);
    ctx.fillStyle = "#1c161e";
    ctx.fillRect(-7, -19 + bob, 14, 5);
    ctx.restore();
  }
}
