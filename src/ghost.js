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

export const ENEMY_ARCHETYPES = {
  librarian: {
    type: "librarian",
    name: "The Faceless Librarian",
    spriteKey: "librarian",
    renderSize: 40,
    radius: 15,
    patrolSpeed: 76,
    chaseSpeed: 132,
    sightRange: 290,
    fovHalfAngle: 1.15,
    awarenessRadius: 92,
    hearingScale: 1.0,
    damage: 35,
    sanityDrain: 12,
    snareDuration: 0,
    hitShake: 10,
    breakDoors: false,
    lightFlinch: false,
    darkVisionBoost: false,
    dimsFlashlight: false
  },
  crawler: {
    type: "crawler",
    name: "The Crawler",
    spriteKey: "crawler",
    renderSize: 38,
    radius: 13,
    patrolSpeed: 64,
    chaseSpeed: 158,
    sightRange: 185,
    fovHalfAngle: 0.95,
    awarenessRadius: 74,
    hearingScale: 1.45,
    damage: 24,
    sanityDrain: 16,
    snareDuration: 1.4,
    hitShake: 9,
    breakDoors: false,
    lightFlinch: false,
    darkVisionBoost: false,
    dimsFlashlight: false
  },
  student: {
    type: "student",
    name: "The Forgotten Student",
    spriteKey: "forgotten_student",
    renderSize: 40,
    radius: 14,
    patrolSpeed: 84,
    chaseSpeed: 130,
    sightRange: 260,
    fovHalfAngle: 1.05,
    awarenessRadius: 84,
    hearingScale: 0.9,
    damage: 18,
    sanityDrain: 28,
    snareDuration: 0,
    hitShake: 8,
    breakDoors: false,
    lightFlinch: true,
    darkVisionBoost: true,
    dimsFlashlight: true
  },
  keeper: {
    type: "keeper",
    name: "The Archive Keeper",
    spriteKey: "archive_keeper",
    renderSize: 46,
    radius: 16,
    patrolSpeed: 70,
    chaseSpeed: 118,
    sightRange: 325,
    fovHalfAngle: 1.32,
    awarenessRadius: 118,
    hearingScale: 1.05,
    damage: 45,
    sanityDrain: 18,
    snareDuration: 0,
    hitShake: 14,
    breakDoors: true,
    lightFlinch: false,
    darkVisionBoost: false,
    dimsFlashlight: false
  }
};

const MOVE_SEQUENCE = [2, 0, 3, 0];

/**
 * Horror enemy controller supporting multiple archetypes: The Faceless Librarian,
 * The Crawler, The Forgotten Student, and The Archive Keeper.
 */
export class Ghost {
  constructor(type = "librarian") {
    this.type = type;
    this.archetype = ENEMY_ARCHETYPES[type] || ENEMY_ARCHETYPES.librarian;
    this.name = this.archetype.name;
    this.spriteKey = this.archetype.spriteKey;
    this.renderSize = this.archetype.renderSize;

    this.x = 0;
    this.y = 0;
    this.radius = this.archetype.radius;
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

    this.patrolSpeed = this.archetype.patrolSpeed;
    this.chaseSpeed = this.archetype.chaseSpeed;
    this.sightRange = this.archetype.sightRange;
    this.fovHalfAngle = this.archetype.fovHalfAngle;
    this.awarenessRadius = this.archetype.awarenessRadius;
    this.hearingRange = 230;
    this.hearingScale = this.archetype.hearingScale;
    this.detectionMeter = 0;
    this.compromisedSpot = null;

    // Archetype-specific timers/flags
    this.lungeTimer = 0;
    this.phaseCooldown = 1.5;
    this.flinching = false;

    this.isBoss = false;
    this.bossPhase = 1;
    this.stunTimer = 0;
    this.bossStaggers = 0;
  }

  configureFromDef(level, enemyDef) {
    const type = enemyDef?.type || "librarian";
    const arch = ENEMY_ARCHETYPES[type] || ENEMY_ARCHETYPES.librarian;
    this.type = arch.type;
    this.archetype = arch;
    this.name = enemyDef?.name || arch.name;
    this.spriteKey = arch.spriteKey;
    this.renderSize = arch.renderSize;
    this.radius = arch.radius;

    const spawnCoord = enemyDef?.spawn || level.currentDef.ghostSpawn;
    const spawn = level.tileToWorld(spawnCoord.col, spawnCoord.row);
    this.x = spawn.x;
    this.y = spawn.y;
    this.lastPos = { x: this.x, y: this.y };

    const rawWaypoints = enemyDef?.waypoints || level.currentDef.ghostWaypoints || [];
    this.waypoints = rawWaypoints.map((w) => level.tileToWorld(w.col, w.row));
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
    this.lungeTimer = 0;
    this.phaseCooldown = 1.5;
    this.flinching = false;

    this.isBoss = Boolean(enemyDef?.isBoss);
    this.bossPhase = 1;
    this.stunTimer = 0;
    this.bossStaggers = 0;

    this.patrolSpeed = enemyDef?.speed?.patrol ?? arch.patrolSpeed;
    this.chaseSpeed = enemyDef?.speed?.chase ?? arch.chaseSpeed;
    this.sightRange = arch.sightRange;
    this.fovHalfAngle = arch.fovHalfAngle;
    this.awarenessRadius = arch.awarenessRadius;
    this.hearingScale = arch.hearingScale;
  }

  setBossEnraged() {
    if (!this.isBoss || this.bossPhase >= 2) return;
    this.bossPhase = 2;
    this.patrolSpeed = Math.max(this.patrolSpeed, 92);
    this.chaseSpeed = Math.max(this.chaseSpeed, 146);
    this.sightRange = 365;
    this.awarenessRadius = 155;
  }

  staggerBoss(duration = 2.8) {
    if (!this.isBoss) return;
    this.stunTimer = Math.max(this.stunTimer, duration);
    this.bossStaggers += 1;
    this.detectionMeter = 0;
    this.state = GHOST_STATE.SEARCH;
    this.stateTimer = 2.4;
    this.path = [];
  }

  configure(level) {
    const def = level.currentDef;
    const primary = Array.isArray(def.enemies) && def.enemies.length > 0
      ? def.enemies[0]
      : {
          type: "librarian",
          spawn: def.ghostSpawn,
          waypoints: def.ghostWaypoints,
          speed: def.ghostSpeed
        };
    this.configureFromDef(level, primary);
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
    const effectiveRadius = (soundEvent.radius || 0) * this.hearingScale;
    if (dist > effectiveRadius) return false;

    this.state = GHOST_STATE.INVESTIGATE;
    this.targetX = soundEvent.x;
    this.targetY = soundEvent.y;
    this.lastKnownPos = { x: soundEvent.x, y: soundEvent.y, vx: 0, vy: 0, valid: true };
    this.stateTimer = this.type === "crawler" ? 6.2 : 5.4;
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
        const isKeeperBreakableDoor =
          this.archetype.breakDoors &&
          (this.state === GHOST_STATE.CHASE || this.state === GHOST_STATE.INVESTIGATE) &&
          level.getTile(nc, nr) === "d" &&
          !level.isDoorLocked(nc, nr);
        if (level.isSolid(nc, nr) && !isKeeperBreakableDoor && nIdx !== goalIdx) continue;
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

    if (this.stunTimer > 0) {
      this.stunTimer = Math.max(0, this.stunTimer - dt);
      this.animState = "idle";
      this.animTimer += dt * 6;
      this.animFrame = Math.floor(this.animTimer) % 2;
      return {
        caughtPlayer: false,
        distance: distToPlayer,
        stateChanged: null,
        fromState: prevState,
        attack: this.archetype,
        brokenDoor: null,
        flinching: false,
        stunned: true
      };
    }

    if (this.compromisedSpot) {
      this.compromisedSpot.timer -= dt;
      if (!player.isHiding || this.compromisedSpot.timer <= 0) {
        this.compromisedSpot = null;
      }
    }

    if (this.isBoss && this.bossPhase === 2 && this.state === GHOST_STATE.PATROL && distToPlayer > 170) {
      this.state = GHOST_STATE.INVESTIGATE;
      this.targetX = player.x;
      this.targetY = player.y;
      this.stateTimer = 3.2;
      this.pathRecalcTimer = 0;
    }

    const arch = this.archetype;
    let brokenDoor = null;
    if (this.phaseCooldown > 0) {
      this.phaseCooldown = Math.max(0, this.phaseCooldown - dt);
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

    // Forgotten Student recoils in direct player flashlight beam, hunts harder in darkness
    const angleFromPlayer = Math.atan2(this.y - player.y, this.x - player.x);
    const inPlayerBeam =
      Boolean(player.flashlightOn) &&
      hasLOS &&
      distToPlayer <= 280 &&
      this._angleDiff(angleFromPlayer, player.angle) <= 0.56;
    this.flinching = Boolean(arch.lightFlinch && inPlayerBeam);

    let baseSight = this.sightRange;
    let baseAwareness = this.awarenessRadius;
    if (arch.darkVisionBoost && (!player.flashlightOn || (player.sanity ?? 100) < 50)) {
      baseSight = 305;
      baseAwareness = 108;
    }

    const effectiveSight = player.flashlightOn ? baseSight : baseSight * (arch.darkVisionBoost ? 1.0 : 0.68);
    const angleToPlayer = Math.atan2(player.y - this.y, player.x - this.x);
    const inVisionCone = this._angleDiff(angleToPlayer, this.angle) <= this.fovHalfAngle;
    const inProximity = distToPlayer <= baseAwareness;
    const visibleNow = hasLOS && distToPlayer <= effectiveSight && (inVisionCone || inProximity || this.state === GHOST_STATE.CHASE);

    if (visibleNow) {
      const rampBase = distToPlayer < 160 || inProximity ? 10 : 4.2;
      const sanityBoost = (player.sanity ?? 100) < 30 ? 1.18 : 1;
      const rampRate = (this.flinching ? rampBase * 0.45 : rampBase) * sanityBoost;
      this.detectionMeter = Math.min(1, this.detectionMeter + rampRate * dt);
    } else {
      this.detectionMeter = Math.max(0, this.detectionMeter - 1.5 * dt);
    }

    const canSeePlayer = visibleNow && (this.detectionMeter >= 1 || this.state === GHOST_STATE.CHASE || distToPlayer < 150);
    const effectiveNoise = Math.max(player.noiseRadius || 0, player.isSprinting ? this.hearingRange : 0) * this.hearingScale;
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
        audio.playGhostAlert(this.type);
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

        let speed =
          this.state === GHOST_STATE.CHASE
            ? this.chaseSpeed
            : this.state === GHOST_STATE.INVESTIGATE
              ? (this.patrolSpeed + this.chaseSpeed) * (this.type === "crawler" ? 0.68 : 0.52)
              : this.patrolSpeed;

        // Crawler lunges in erratic bursts during CHASE
        if (this.type === "crawler" && this.state === GHOST_STATE.CHASE) {
          this.lungeTimer = (this.lungeTimer + dt) % 1.5;
          speed *= this.lungeTimer < 0.65 ? 1.0 : 0.58;
        }
        // Forgotten Student recoils inside flashlight beam, phases closer in dark
        if (this.flinching) {
          speed *= 0.38;
        } else if (
          this.type === "student" &&
          this.state === GHOST_STATE.CHASE &&
          !player.flashlightOn &&
          distToPlayer > 76 &&
          distToPlayer < 240 &&
          this.phaseCooldown <= 0
        ) {
          const pAngle = Math.atan2(moveTargetY - this.y, moveTargetX - this.x);
          const stepped = level.moveCircle(this.x, this.y, Math.cos(pAngle) * 42, Math.sin(pAngle) * 42, this.radius);
          this.x = stepped.x;
          this.y = stepped.y;
          this.phaseCooldown = 4.2;
        }

        const dx = moveTargetX - this.x;
        const dy = moveTargetY - this.y;
        const dist = Math.hypot(dx, dy);

        // Archive Keeper smashes closed wooden doors blocking its pursuit
        if (
          arch.breakDoors &&
          (this.state === GHOST_STATE.CHASE || this.state === GHOST_STATE.INVESTIGATE) &&
          dist > 4
        ) {
          const probeDist = this.radius + 14;
          const probeTile = level.worldToTile(this.x + (dx / dist) * probeDist, this.y + (dy / dist) * probeDist);
          if (
            level.getTile(probeTile.col, probeTile.row) === "d" &&
            !level.isTileOpen(probeTile.col, probeTile.row) &&
            !level.isDoorLocked(probeTile.col, probeTile.row)
          ) {
            level.toggleTileOpen(probeTile.col, probeTile.row);
            brokenDoor = { col: probeTile.col, row: probeTile.row };
          }
        }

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
      fromState: prevState,
      attack: arch,
      brokenDoor,
      flinching: this.flinching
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
    const chasing = this.state === GHOST_STATE.CHASE;
    const isCrawler = this.type === "crawler";
    const isStudent = this.type === "student";
    const isKeeper = this.type === "keeper";

    const hover = isCrawler ? 0 : Math.sin(time * (isKeeper ? 2.6 : 3.8)) * (isKeeper ? 1.4 : 2.5);
    const scuttleX = isCrawler && this.animState === "move" ? Math.sin(time * 24) * 1.6 : 0;

    // Ground dark shadow beneath enemy
    ctx.save();
    if (isStudent) {
      ctx.globalAlpha = this.flinching ? 0.58 + Math.sin(time * 28) * 0.16 : 0.88;
    }
    ctx.fillStyle = "rgba(0, 0, 0, 0.45)";
    ctx.beginPath();
    ctx.ellipse(this.x + scuttleX, this.y + (isCrawler ? 10 : 13), isKeeper ? 16 : 13, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.translate(this.x + scuttleX, this.y + hover);

    // Archetype-specific eerie aura
    const isEnragedBoss = this.isBoss && this.bossPhase >= 2;
    const auraRadius = isKeeper ? (chasing || isEnragedBoss ? 52 : 38) : (chasing ? 38 : 30);
    const aura = ctx.createRadialGradient(0, 0, 4, 0, 0, auraRadius);
    if (this.stunTimer > 0) {
      aura.addColorStop(0, "rgba(132, 214, 255, 0.58)");
    } else if (isKeeper) {
      aura.addColorStop(0, chasing || isEnragedBoss ? "rgba(255, 58, 36, 0.64)" : "rgba(224, 92, 42, 0.34)");
    } else if (isStudent) {
      aura.addColorStop(0, chasing ? "rgba(116, 178, 240, 0.46)" : "rgba(92, 134, 186, 0.24)");
    } else if (isCrawler) {
      aura.addColorStop(0, chasing ? "rgba(182, 46, 38, 0.44)" : "rgba(98, 108, 72, 0.22)");
    } else {
      aura.addColorStop(0, chasing ? "rgba(195, 22, 42, 0.48)" : "rgba(120, 114, 110, 0.24)");
    }
    aura.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, auraRadius, 0, Math.PI * 2);
    ctx.fill();

    if (spriteSheet) {
      const row = DIR_ROW[this.facing] ?? 0;
      const col = this.animFrame;
      const prevSmooth = ctx.imageSmoothingEnabled;
      const half = this.renderSize / 2;
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(spriteSheet, col * 16, row * 16, 16, 16, -half, -half - 4, this.renderSize, this.renderSize);
      ctx.imageSmoothingEnabled = prevSmooth;
      ctx.restore();
      return;
    }

    // Per-archetype pixel-art fallback silhouette
    const bob = this.animState === "idle" ? this.animFrame : (this.animFrame >= 2 ? -1 : 0);
    if (isCrawler) {
      ctx.fillStyle = "#52463d";
      ctx.fillRect(-10, -2 + bob, 20, 11);
      ctx.fillStyle = "#8a1e24";
      ctx.fillRect(-5, 0 + bob, 10, 6);
      ctx.fillStyle = "#cfc3b6";
      ctx.fillRect(-4, -9 + bob, 8, 7);
    } else if (isStudent) {
      ctx.fillStyle = "#182838";
      ctx.fillRect(-9, -4 + bob, 18, 18);
      ctx.fillStyle = "#6fa8d6";
      ctx.fillRect(-3, -2 + bob, 6, 8);
      ctx.fillStyle = "#b8cce0";
      ctx.fillRect(-6, -15 + bob, 12, 10);
    } else if (isKeeper) {
      ctx.fillStyle = "#1c1210";
      ctx.fillRect(-13, -6 + bob, 26, 22);
      ctx.fillStyle = "#ff5b2e";
      ctx.fillRect(8, -2 + bob, 6, 8);
      ctx.fillStyle = "#7b5c43";
      ctx.fillRect(-8, -19 + bob, 16, 12);
    } else {
      ctx.fillStyle = "#181218";
      ctx.fillRect(-10, -4 + bob, 20, 18);
      ctx.fillStyle = "#76101c";
      ctx.fillRect(-4, -2 + bob, 8, 10);
      ctx.fillStyle = "#d6cec6";
      ctx.fillRect(-6, -16 + bob, 12, 11);
      ctx.fillStyle = "#1c161e";
      ctx.fillRect(-7, -19 + bob, 14, 5);
    }
    ctx.restore();
  }
}
