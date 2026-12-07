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
    this.lastKnownPos = { x: 0, y: 0, vx: 0, vy: 0, valid: false };
    this.stateTimer = 0;
    this.chaseLoseTimer = 0;
    this.searchOriginAngle = 0;
    this.patrolPauseTimer = 0;
    this.stuckTimer = 0;
    this.lastPos = { x: 0, y: 0 };

    // Grid BFS pathfinding state for tracking around bookshelves & obstacles
    this.path = [];
    this.pathRecalcTimer = 0;

    this.patrolSpeed = 76;
    this.chaseSpeed = 132;
    this.sightRange = 290;
    this.fovHalfAngle = 1.15; // ~132 degree forward vision cone
    this.awarenessRadius = 92; // 360-degree close proximity detection radius
    this.hearingRange = 230;
    this.detectionMeter = 0;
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
    this.lastKnownPos = { x: this.x, y: this.y, vx: 0, vy: 0, valid: false };
    this.state = GHOST_STATE.PATROL;
    this.stateTimer = 0;
    this.chaseLoseTimer = 0;
    this.patrolPauseTimer = 0;
    this.path = [];
    this.pathRecalcTimer = 0;
    this.detectionMeter = 0;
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

  hearSound(soundEvent, level) {
    if (!soundEvent || this.state === GHOST_STATE.CHASE) return false;
    const dist = Math.hypot(soundEvent.x - this.x, soundEvent.y - this.y);
    if (dist > soundEvent.radius) return false;

    this.state = GHOST_STATE.INVESTIGATE;
    this.targetX = soundEvent.x;
    this.targetY = soundEvent.y;
    this.lastKnownPos = { x: soundEvent.x, y: soundEvent.y, vx: 0, vy: 0, valid: true };
    this.stateTimer = 5.4;
    this.patrolPauseTimer = 0;
    this.pathRecalcTimer = 0;
    if (level) {
      this._buildPath(level, soundEvent.x, soundEvent.y);
    }
    return true;
  }

  _angleDiff(a, b) {
    let diff = a - b;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    return Math.abs(diff);
  }

  _buildPath(level, destX, destY) {
    const start = level.worldToTile(this.x, this.y);
    const goal = level.worldToTile(destX, destY);
    if (start.col === goal.col && start.row === goal.row) {
      this.path = [];
      return;
    }

    const cols = level.cols;
    const rows = level.rows;
    const total = cols * rows;
    const visited = new Uint8Array(total);
    const parent = new Int16Array(total).fill(-1);
    const queue = [];

    const startIdx = start.row * cols + start.col;
    const goalIdx = goal.row * cols + goal.col;
    visited[startIdx] = 1;
    queue.push(startIdx);

    let head = 0;
    let found = false;
    const dirs = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1]
    ];

    while (head < queue.length) {
      const cur = queue[head++];
      if (cur === goalIdx) {
        found = true;
        break;
      }
      const cr = Math.floor(cur / cols);
      const cc = cur % cols;
      for (let i = 0; i < 4; i++) {
        const nc = cc + dirs[i][0];
        const nr = cr + dirs[i][1];
        if (nc < 0 || nc >= cols || nr < 0 || nr >= rows) continue;
        const nIdx = nr * cols + nc;
        if (visited[nIdx]) continue;
        if (level.isSolid(nc, nr) && nIdx !== goalIdx) continue;
        visited[nIdx] = 1;
        parent[nIdx] = cur;
        queue.push(nIdx);
      }
    }

    if (!found) {
      this.path = [];
      return;
    }

    const waypoints = [];
    let trace = goalIdx;
    while (trace !== -1 && trace !== startIdx) {
      const tr = Math.floor(trace / cols);
      const tc = trace % cols;
      waypoints.push(level.tileToWorld(tc, tr));
      trace = parent[trace];
    }
    waypoints.reverse();
    this.path = waypoints;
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

    const effectiveSight = player.flashlightOn ? this.sightRange : this.sightRange * 0.68;
    const angleToPlayer = Math.atan2(player.y - this.y, player.x - this.x);
    const inVisionCone = this._angleDiff(angleToPlayer, this.angle) <= this.fovHalfAngle;
    const inProximity = distToPlayer <= this.awarenessRadius;
    const visibleNow = hasLOS && distToPlayer <= effectiveSight && (inVisionCone || inProximity || this.state === GHOST_STATE.CHASE);

    if (visibleNow) {
      const rampRate = distToPlayer < 160 || inProximity ? 10 : 4.2;
      this.detectionMeter = Math.min(1, this.detectionMeter + rampRate * dt);
    } else {
      this.detectionMeter = Math.max(0, this.detectionMeter - 1.5 * dt);
    }

    const canSeePlayer = visibleNow && (this.detectionMeter >= 1 || this.state === GHOST_STATE.CHASE || distToPlayer < 150);
    const effectiveNoise = Math.max(player.noiseRadius || 0, player.isSprinting ? this.hearingRange : 0);
    const canHearNoise = !player.isHiding && effectiveNoise > 0 && distToPlayer <= effectiveNoise;

    if (canSeePlayer) {
      this.state = GHOST_STATE.CHASE;
      this.targetX = player.x;
      this.targetY = player.y;
      this.lastKnownPos = {
        x: player.x,
        y: player.y,
        vx: player.vx || 0,
        vy: player.vy || 0,
        valid: true
      };
      this.chaseLoseTimer = 0.85;
      this.stateTimer = 4.5;
      this.patrolPauseTimer = 0;
      if (prevState !== GHOST_STATE.CHASE) {
        audio.playGhostAlert();
        this.pathRecalcTimer = 0;
      }
    } else if (this.state === GHOST_STATE.CHASE) {
      // Brief chase persistence, then investigate the last-known location
      this.chaseLoseTimer -= dt;
      if (this.chaseLoseTimer <= 0) {
        this.state = GHOST_STATE.INVESTIGATE;
        this.stateTimer = 5.2;
        if (this.lastKnownPos.valid) {
          // Project slightly ahead along player's last travel vector if walkable
          const vLen = Math.hypot(this.lastKnownPos.vx, this.lastKnownPos.vy);
          let goalX = this.lastKnownPos.x;
          let goalY = this.lastKnownPos.y;
          if (vLen > 10) {
            const predX = goalX + (this.lastKnownPos.vx / vLen) * 28;
            const predY = goalY + (this.lastKnownPos.vy / vLen) * 28;
            const pt = level.worldToTile(predX, predY);
            if (!level.isSolid(pt.col, pt.row)) {
              goalX = predX;
              goalY = predY;
            }
          }
          this.targetX = goalX;
          this.targetY = goalY;
        }
        this.pathRecalcTimer = 0;
      } else if (Math.hypot(this.targetX - this.x, this.targetY - this.y) < 18) {
        this.state = GHOST_STATE.SEARCH;
        this.stateTimer = 3.0;
        this.searchOriginAngle = this.angle;
        this.path = [];
      }
    } else if (canHearNoise) {
      this.state = GHOST_STATE.INVESTIGATE;
      this.targetX = player.x;
      this.targetY = player.y;
      this.lastKnownPos = {
        x: player.x,
        y: player.y,
        vx: player.vx || 0,
        vy: player.vy || 0,
        valid: true
      };
      this.stateTimer = 5.0;
      this.patrolPauseTimer = 0;
      if (prevState !== GHOST_STATE.INVESTIGATE) {
        this.pathRecalcTimer = 0;
      }
    } else if (this.state === GHOST_STATE.INVESTIGATE) {
      this.stateTimer -= dt;
      if (this.stateTimer <= 0 || Math.hypot(this.targetX - this.x, this.targetY - this.y) < 18) {
        this.state = GHOST_STATE.SEARCH;
        this.stateTimer = 3.0;
        this.searchOriginAngle = this.angle;
        this.path = [];
      }
    } else if (this.state === GHOST_STATE.SEARCH) {
      this.stateTimer -= dt;
      // Scan left and right around the last-seen direction before turning fully
      const searchElapsed = 3.0 - this.stateTimer;
      this.angle = this.searchOriginAngle + Math.sin(searchElapsed * 2.8) * 1.45;
      if (this.stateTimer <= 0) {
        this.lastKnownPos.valid = false;
        this.state = GHOST_STATE.PATROL;
        this._advanceWaypoint(true);
        this.pathRecalcTimer = 0;
      }
    }

    // Movement steering & BFS path tracking
    let isMovingNow = false;
    if (this.state !== GHOST_STATE.SEARCH) {
      if (this.state === GHOST_STATE.PATROL && this.waypoints.length > 0) {
        if (this.patrolPauseTimer > 0) {
          this.patrolPauseTimer -= dt;
        } else {
          const wp = this.waypoints[this.waypointIndex];
          this.targetX = wp.x;
          this.targetY = wp.y;
          if (Math.hypot(wp.x - this.x, wp.y - this.y) < 18) {
            this.waypointIndex = (this.waypointIndex + 1) % this.waypoints.length;
            this.patrolPauseTimer = 0.75;
            this.stuckTimer = 0;
            this.path = [];
          }
        }
      }

      if (this.patrolPauseTimer <= 0) {
        const directLOS = level.hasLineOfSight(this.x, this.y, this.targetX, this.targetY);
        let moveTargetX = this.targetX;
        let moveTargetY = this.targetY;

        if (!directLOS) {
          this.pathRecalcTimer -= dt;
          if (this.pathRecalcTimer <= 0 || this.path.length === 0) {
            this._buildPath(level, this.targetX, this.targetY);
            this.pathRecalcTimer = 0.35;
          }
          if (this.path.length > 0) {
            const node = this.path[0];
            if (Math.hypot(node.x - this.x, node.y - this.y) < 14) {
              this.path.shift();
            }
            if (this.path.length > 0) {
              moveTargetX = this.path[0].x;
              moveTargetY = this.path[0].y;
            }
          }
        } else {
          this.path = [];
        }

        const speed =
          this.state === GHOST_STATE.CHASE
            ? this.chaseSpeed
            : this.state === GHOST_STATE.INVESTIGATE
              ? (this.patrolSpeed + this.chaseSpeed) * 0.52
              : this.patrolSpeed;
        const dx = moveTargetX - this.x;
        const dy = moveTargetY - this.y;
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
        if (moved < 6 * dt) {
          this.stuckTimer += dt;
          if (this.stuckTimer > 0.75) {
            this.stuckTimer = 0;
            this.path = [];
            this.state = GHOST_STATE.PATROL;
            this._advanceWaypoint(true);
          }
        } else {
          this.stuckTimer = 0;
        }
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
      stateChanged: prevState !== this.state ? this.state : null,
      fromState: prevState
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
