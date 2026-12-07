(function (global) {
  'use strict';

  const STATES = {
    PATROL: 'PATROL',
    INVESTIGATE: 'INVESTIGATE',
    DETECTION: 'DETECTION',
    CHASE: 'CHASE',
    SEARCH: 'SEARCH',
    LOST: 'LOST',
    AMBUSH: 'AMBUSH'
  };

  class GhostAI {
    constructor(config) {
      this.id = config.id || 'ghost_main';
      this.x = config.x;
      this.y = config.y;
      this.spawnX = config.x;
      this.spawnY = config.y;
      this.radius = 10;
      this.waypoints = config.waypoints || [{ x: config.x, y: config.y }];
      this.ambushPoints = config.ambushPoints || [];
      this.wpIndex = 0;

      this.patrolSpeed = config.patrolSpeed || 52;
      this.chaseSpeed = config.chaseSpeed || 96;
      this.visionRange = config.visionRange || 160;
      this.hearingRange = config.hearingRange || 175;
      this.canAmbush = Boolean(config.canAmbush);

      this.state = STATES.PATROL;
      this.stateTimer = 0;
      this.detectProgress = 0;
      this.lastKnownPos = null;
      this.investigatePos = null;
      this.searchSpots = [];
      this.searchTimer = 0;
      this.ambushCooldown = config.ambushCooldown || 18;
      this.pathRecalcTimer = 0;
      this.nextStep = null;
      this.animTimer = 0;
      this.animFrame = 0;
      this.facingAngle = 0;
      this.warnedThisSight = false;
      this.alpha = 0.92;
    }

    reset() {
      this.x = this.spawnX;
      this.y = this.spawnY;
      this.state = STATES.PATROL;
      this.stateTimer = 0;
      this.detectProgress = 0;
      this.lastKnownPos = null;
      this.investigatePos = null;
      this.searchSpots = [];
      this.warnedThisSight = false;
      this.alpha = 0.92;
    }

    hearNoise(nx, ny, strength) {
      const dist = Math.hypot(nx - this.x, ny - this.y);
      const effectiveRange = this.hearingRange * (0.6 + strength * 0.9);
      if (dist <= effectiveRange && this.state !== STATES.CHASE) {
        this.investigatePos = { x: nx, y: ny };
        if (this.state === STATES.PATROL || this.state === STATES.LOST) {
          this.state = STATES.INVESTIGATE;
          this.stateTimer = 5.5;
        }
      }
    }

    _canSeePlayer(player, level, worldState) {
      if (player.isHiding) {
        // Ghost only spots hiding player if already chasing right next to them (< 34px)
        const dHide = Math.hypot(player.x - this.x, player.y - this.y);
        if (this.state === STATES.CHASE && dHide < 36) return true;
        return false;
      }

      const dist = Math.hypot(player.x - this.x, player.y - this.y);
      const lightBonus = player.flashlightOn ? 58 : 0;
      const effectiveVision = this.visionRange + lightBonus;
      if (dist > effectiveVision) return false;

      return global.HL.Collision.hasLineOfSight(this.x, this.y, player.x, player.y, level, worldState);
    }

    _moveToward(tx, ty, speed, dt, level, worldState) {
      const Collision = global.HL.Collision;
      const dist = Math.hypot(tx - this.x, ty - this.y);
      if (dist < 4) return true;

      this.pathRecalcTimer -= dt;
      if (!this.nextStep || this.pathRecalcTimer <= 0) {
        this.pathRecalcTimer = 0.25;
        if (Collision.hasLineOfSight(this.x, this.y, tx, ty, level, worldState)) {
          this.nextStep = { x: tx, y: ty };
        } else {
          this.nextStep = Collision.findNextStepBFS(this.x, this.y, tx, ty, level, worldState, 480) || { x: tx, y: ty };
        }
      }

      const dx = this.nextStep.x - this.x;
      const dy = this.nextStep.y - this.y;
      const stepDist = Math.hypot(dx, dy);
      if (stepDist > 1) {
        const vx = (dx / stepDist) * speed * dt;
        const vy = (dy / stepDist) * speed * dt;
        Collision.moveEntity(this, vx, vy, level, worldState, true);
        this.facingAngle = Math.atan2(dy, dx);
      }
      return Math.hypot(tx - this.x, ty - this.y) < 14;
    }

    update(dt, player, level, worldState, distractions, audio, onCatchPlayer) {
      this.animTimer += dt * 6;
      this.animFrame = Math.floor(this.animTimer) % 4;
      this.alpha = this.state === STATES.AMBUSH ? 0.65 : 0.92;

      // 1. Check active distractions (brass bells)
      if (distractions && distractions.length > 0) {
        for (let i = 0; i < distractions.length; i++) {
          const d = distractions[i];
          const dist = Math.hypot(d.x - this.x, d.y - this.y);
          if (dist < this.hearingRange * 1.65 && this.state !== STATES.CHASE) {
            this.investigatePos = { x: d.x, y: d.y };
            this.state = STATES.INVESTIGATE;
            this.stateTimer = 5.0;
          }
        }
      }

      // 2. Hear running player footsteps
      if (player.noiseLevel > 0.5) {
        this.hearNoise(player.x, player.y, player.noiseLevel);
      }

      const seesPlayer = this._canSeePlayer(player, level, worldState);
      const distToPlayer = Math.hypot(player.x - this.x, player.y - this.y);

      // Instant catch check if close and not safely hidden
      if (!player.isHiding && distToPlayer < 21) {
        if (onCatchPlayer) onCatchPlayer(this);
        return;
      }

      // Ambush trigger in Levels 3 & 4 when patrolling far from player
      if (this.canAmbush && this.state === STATES.PATROL && this.ambushPoints.length > 0) {
        this.ambushCooldown -= dt;
        if (this.ambushCooldown <= 0 && distToPlayer > 220) {
          let bestPt = null;
          let bestScore = Infinity;
          for (let i = 0; i < this.ambushPoints.length; i++) {
            const p = this.ambushPoints[i];
            const pd = Math.hypot(p.x - player.x, p.y - player.y);
            if (pd > 110 && pd < 230 && pd < bestScore) {
              bestScore = pd;
              bestPt = p;
            }
          }
          if (bestPt) {
            this.x = bestPt.x;
            this.y = bestPt.y;
            this.state = STATES.AMBUSH;
            this.stateTimer = 3.2;
            this.ambushCooldown = 20;
            this.nextStep = null;
            if (audio) audio.playGhostWarn();
          } else {
            this.ambushCooldown = 6;
          }
        }
      }

      switch (this.state) {
        case STATES.PATROL: {
          this.warnedThisSight = false;
          if (seesPlayer) {
            this.state = STATES.DETECTION;
            this.detectProgress = 0.25;
            this.lastKnownPos = { x: player.x, y: player.y };
            if (audio) audio.playGhostWarn();
            break;
          }
          const wp = this.waypoints[this.wpIndex];
          if (wp) {
            const reached = this._moveToward(wp.x, wp.y, this.patrolSpeed, dt, level, worldState);
            if (reached) {
              this.wpIndex = (this.wpIndex + 1) % this.waypoints.length;
              this.nextStep = null;
            }
          }
          break;
        }

        case STATES.AMBUSH: {
          this.stateTimer -= dt;
          if (seesPlayer) {
            this.state = STATES.CHASE;
            this.lastKnownPos = { x: player.x, y: player.y };
            if (audio) audio.playGhostWarn();
            break;
          }
          // Stalk silently toward player's general direction
          this._moveToward(player.x, player.y, this.patrolSpeed * 1.1, dt, level, worldState);
          if (this.stateTimer <= 0) {
            this.state = STATES.PATROL;
          }
          break;
        }

        case STATES.INVESTIGATE: {
          if (seesPlayer) {
            this.state = STATES.DETECTION;
            this.detectProgress = 0.45;
            this.lastKnownPos = { x: player.x, y: player.y };
            if (audio) audio.playGhostWarn();
            break;
          }
          this.stateTimer -= dt;
          if (this.investigatePos) {
            const reached = this._moveToward(this.investigatePos.x, this.investigatePos.y, this.patrolSpeed * 1.2, dt, level, worldState);
            if (reached || this.stateTimer <= 0) {
              this.lastKnownPos = this.investigatePos;
              this._enterSearch(level);
            }
          } else {
            this.state = STATES.PATROL;
          }
          break;
        }

        case STATES.DETECTION: {
          if (seesPlayer) {
            this.lastKnownPos = { x: player.x, y: player.y };
            const fillRate = distToPlayer < 95 ? 2.8 : 1.5;
            this.detectProgress += fillRate * dt;
            this._moveToward(player.x, player.y, this.patrolSpeed * 0.9, dt, level, worldState);
            if (this.detectProgress >= 1.0) {
              this.state = STATES.CHASE;
              this.warnedThisSight = true;
            }
          } else {
            this.detectProgress -= 0.9 * dt;
            if (this.detectProgress <= 0) {
              this._enterSearch(level);
            }
          }
          break;
        }

        case STATES.CHASE: {
          if (seesPlayer) {
            this.lastKnownPos = { x: player.x, y: player.y };
            this.stateTimer = 2.6;
            this._moveToward(player.x, player.y, this.chaseSpeed, dt, level, worldState);
          } else {
            this.stateTimer -= dt;
            if (this.lastKnownPos) {
              const reached = this._moveToward(this.lastKnownPos.x, this.lastKnownPos.y, this.chaseSpeed * 0.92, dt, level, worldState);
              if (reached || this.stateTimer <= 0) {
                this._enterSearch(level);
              }
            } else {
              this._enterSearch(level);
            }
          }
          break;
        }

        case STATES.SEARCH: {
          if (seesPlayer) {
            this.state = STATES.CHASE;
            this.lastKnownPos = { x: player.x, y: player.y };
            if (audio && !this.warnedThisSight) {
              audio.playGhostWarn();
              this.warnedThisSight = true;
            }
            break;
          }
          this.searchTimer -= dt;
          if (this.searchSpots.length > 0) {
            const target = this.searchSpots[0];
            const arrived = this._moveToward(target.x, target.y, this.patrolSpeed * 1.15, dt, level, worldState);
            if (arrived) {
              this.searchSpots.shift();
              this.nextStep = null;
            }
          }
          if (this.searchTimer <= 0 || this.searchSpots.length === 0) {
            this.state = STATES.LOST;
            this.stateTimer = 1.6;
          }
          break;
        }

        case STATES.LOST: {
          if (seesPlayer) {
            this.state = STATES.DETECTION;
            this.detectProgress = 0.4;
            break;
          }
          this.stateTimer -= dt;
          if (this.stateTimer <= 0) {
            this.state = STATES.PATROL;
            this.nextStep = null;
          }
          break;
        }
      }
    }

    _enterSearch(level) {
      this.state = STATES.SEARCH;
      this.searchTimer = 4.5;
      this.searchSpots = [];
      const base = this.lastKnownPos || { x: this.x, y: this.y };
      this.searchSpots.push({ x: base.x, y: base.y });
      // Intelligently search nearby hiding spots (shelves / cupboards) near last known pos
      if (level && level.hideSpots) {
        level.hideSpots.forEach((h) => {
          if (Math.hypot(h.x - base.x, h.y - base.y) < 120) {
            this.searchSpots.push({ x: h.x, y: h.y });
          }
        });
      }
    }
  }

  global.HL = global.HL || {};
  global.HL.GhostAI = GhostAI;
  global.HL.GHOST_STATES = STATES;
})(window);
