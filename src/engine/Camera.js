/**
 * 2D Camera with smooth exponential damping follow, world-bounds clamping,
 * screen shake, coordinate conversion, and frustum culling.
 */
export class Camera2D {
  constructor(viewWidth = 960, viewHeight = 540) {
    this.x = 0;
    this.y = 0;
    this.viewWidth = viewWidth;
    this.viewHeight = viewHeight;
    this.zoom = 1;

    this.shakeIntensity = 0;
    this.shakeDuration = 0;
    this.shakeTimer = 0;
    this.shakeOffsetX = 0;
    this.shakeOffsetY = 0;
    this.shakeEnabled = true;
  }

  setViewport(viewWidth, viewHeight) {
    this.viewWidth = viewWidth;
    this.viewHeight = viewHeight;
  }

  snapTo(targetX, targetY, worldWidth, worldHeight) {
    this.x = targetX - this.viewWidth / 2;
    this.y = targetY - this.viewHeight / 2;
    this.clampToBounds(worldWidth, worldHeight);
  }

  follow(targetX, targetY, dt, worldWidth, worldHeight, smoothness = 9) {
    const desiredX = targetX - this.viewWidth / 2;
    const desiredY = targetY - this.viewHeight / 2;
    const factor = 1 - Math.exp(-smoothness * dt);

    this.x += (desiredX - this.x) * factor;
    this.y += (desiredY - this.y) * factor;
    this.clampToBounds(worldWidth, worldHeight);

    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
      const decay = this.shakeDuration > 0 ? this.shakeTimer / this.shakeDuration : 0;
      const mag = this.shakeIntensity * decay;
      this.shakeOffsetX = (Math.random() * 2 - 1) * mag;
      this.shakeOffsetY = (Math.random() * 2 - 1) * mag;
    } else {
      this.shakeOffsetX = 0;
      this.shakeOffsetY = 0;
    }
  }

  clampToBounds(worldWidth, worldHeight) {
    if (worldWidth <= this.viewWidth) {
      this.x = -(this.viewWidth - worldWidth) / 2;
    } else {
      this.x = Math.max(0, Math.min(this.x, worldWidth - this.viewWidth));
    }

    if (worldHeight <= this.viewHeight) {
      this.y = -(this.viewHeight - worldHeight) / 2;
    } else {
      this.y = Math.max(0, Math.min(this.y, worldHeight - this.viewHeight));
    }
  }

  shake(intensity = 6, duration = 0.25) {
    if (!this.shakeEnabled) return;
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
    this.shakeDuration = Math.max(this.shakeDuration, duration);
    this.shakeTimer = Math.max(this.shakeTimer, duration);
  }

  getRenderX() {
    return this.x + this.shakeOffsetX;
  }

  getRenderY() {
    return this.y + this.shakeOffsetY;
  }

  worldToScreen(wx, wy) {
    return {
      x: (wx - this.getRenderX()) * this.zoom,
      y: (wy - this.getRenderY()) * this.zoom
    };
  }

  screenToWorld(sx, sy) {
    return {
      x: sx / this.zoom + this.getRenderX(),
      y: sy / this.zoom + this.getRenderY()
    };
  }

  isRectVisible(wx, wy, width, height, pad = 48) {
    const rx = this.getRenderX();
    const ry = this.getRenderY();
    return (
      wx + width >= rx - pad &&
      wx <= rx + this.viewWidth + pad &&
      wy + height >= ry - pad &&
      wy <= ry + this.viewHeight + pad
    );
  }
}
