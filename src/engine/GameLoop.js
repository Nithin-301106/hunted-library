/**
 * Stable requestAnimationFrame game loop with clamped delta-time,
 * fixed-timestep physics accumulator, visibility pause, and Android FPS telemetry.
 */
export class GameLoop {
  constructor({ onFixedUpdate, onUpdate, onRender, fixedStep = 1 / 60, maxDt = 0.05 }) {
    this.onFixedUpdate = onFixedUpdate;
    this.onUpdate = onUpdate;
    this.onRender = onRender;

    this.fixedStep = fixedStep;
    this.maxDt = maxDt;

    this.running = false;
    this.pausedByVisibility = false;
    this.rafId = null;
    this.lastTime = 0;
    this.accumulator = 0;
    this.elapsed = 0;

    // Android performance telemetry
    this.fps = 60;
    this.frameTimeMs = 16.6;
    this._fpsFrames = 0;
    this._fpsTimer = 0;
    this.lowPerfStrikes = 0;
    this.onPerformanceDrop = null;

    this._boundTick = (ts) => this._tick(ts);
    this._bindVisibility();
  }

  _bindVisibility() {
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        this.pausedByVisibility = true;
      } else {
        this.pausedByVisibility = false;
        this.lastTime = performance.now();
        this.accumulator = 0;
      }
    });
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.lastTime = performance.now();
    this.accumulator = 0;
    this.rafId = requestAnimationFrame(this._boundTick);
  }

  stop() {
    this.running = false;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  _tick(timestamp) {
    if (!this.running) return;
    this.rafId = requestAnimationFrame(this._boundTick);

    if (this.pausedByVisibility) {
      this.lastTime = timestamp;
      return;
    }

    const rawDt = (timestamp - this.lastTime) / 1000;
    this.lastTime = timestamp;
    const dt = Math.max(0, Math.min(this.maxDt, rawDt));

    this.elapsed += dt;
    this.frameTimeMs = rawDt * 1000;
    this._fpsFrames++;
    this._fpsTimer += rawDt;

    if (this._fpsTimer >= 1.0) {
      this.fps = Math.round(this._fpsFrames / this._fpsTimer);
      this._fpsFrames = 0;
      this._fpsTimer = 0;

      if (this.fps < 36) {
        this.lowPerfStrikes++;
        if (this.lowPerfStrikes >= 3 && this.onPerformanceDrop) {
          this.onPerformanceDrop(this.fps);
          this.lowPerfStrikes = 0;
        }
      } else {
        this.lowPerfStrikes = Math.max(0, this.lowPerfStrikes - 1);
      }
    }

    if (this.onFixedUpdate) {
      this.accumulator += dt;
      let steps = 0;
      while (this.accumulator >= this.fixedStep && steps < 4) {
        this.onFixedUpdate(this.fixedStep);
        this.accumulator -= this.fixedStep;
        steps++;
      }
    }

    if (this.onUpdate) {
      this.onUpdate(dt, timestamp);
    }

    if (this.onRender) {
      const alpha = this.fixedStep > 0 ? this.accumulator / this.fixedStep : 1;
      this.onRender(alpha, this.elapsed);
    }
  }
}
