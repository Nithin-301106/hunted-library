export const GHOST_STATE = {
  PATROL: "PATROL",
  INVESTIGATE: "INVESTIGATE",
  CHASE: "CHASE",
  SEARCH: "SEARCH"
};

/**
 * The Pale Librarian AI: patrols, investigates noise, chases on line-of-sight.
 */
export class Ghost {
  constructor() {
    this.x = 0;
    this.y = 0;
    this.radius = 15;
    this.angle = 0;
    this.state = GHOST_STATE.PATROL;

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

    // Movement steering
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

  render(ctx, time, visible, spriteImg = null) {
    if (!visible) return;
    const hover = Math.sin(time * 3.5) * 3;
    const chasing = this.state === GHOST_STATE.CHASE;

    ctx.save();
    ctx.translate(this.x, this.y + hover);

    // Eerie aura
    const aura = ctx.createRadialGradient(0, 0, 4, 0, 0, 34);
    aura.addColorStop(0, chasing ? "rgba(220, 45, 70, 0.45)" : "rgba(155, 190, 235, 0.3)");
    aura.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, 34, 0, Math.PI * 2);
    ctx.fill();

    if (spriteImg) {
      ctx.drawImage(spriteImg, -18, -18, 36, 36);
      ctx.restore();
      return;
    }

    // Spectral cloak
    ctx.fillStyle = chasing ? "rgba(210, 175, 185, 0.88)" : "rgba(198, 214, 232, 0.72)";
    ctx.beginPath();
    ctx.arc(0, -3, 13, Math.PI, 0);
    ctx.lineTo(13, 14);
    ctx.lineTo(5, 10);
    ctx.lineTo(0, 15);
    ctx.lineTo(-6, 10);
    ctx.lineTo(-13, 14);
    ctx.closePath();
    ctx.fill();

    // Glowing eyes facing movement direction
    const eyeOffsetX = Math.cos(this.angle) * 4;
    const eyeOffsetY = Math.sin(this.angle) * 2 - 3;
    ctx.fillStyle = chasing ? "#ff3b52" : "#aee6ff";
    ctx.beginPath();
    ctx.arc(eyeOffsetX - 3, eyeOffsetY, 2.2, 0, Math.PI * 2);
    ctx.arc(eyeOffsetX + 3, eyeOffsetY, 2.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}
