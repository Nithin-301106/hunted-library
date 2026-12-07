/**
 * Android-optimized HTML5 Canvas Renderer with HiDPI backing store,
 * offscreen static tilemap cache, and dynamic raycasted lighting compositing.
 */
export class Renderer {
  constructor(canvas, shellElement) {
    this.canvas = canvas;
    this.shell = shellElement;
    // alpha: false avoids blending the canvas with the page background on mobile GPUs
    this.ctx = canvas.getContext("2d", { alpha: false, desynchronized: true }) || canvas.getContext("2d");

    this.lightCanvas = document.createElement("canvas");
    this.lightCtx = this.lightCanvas.getContext("2d");

    this.staticWorldCanvas = document.createElement("canvas");
    this.staticWorldCtx = this.staticWorldCanvas.getContext("2d");
    this.staticCacheKey = "";

    this.viewWidth = 960;
    this.viewHeight = 540;
    this.dpr = 1;
    this.maxDpr = 2;
    this.flashlightRays = 24;
  }

  resize() {
    const rect = this.shell.getBoundingClientRect();
    const cssW = Math.max(320, rect.width);
    const cssH = Math.max(200, rect.height);
    const aspect = cssW / cssH;

    this.dpr = Math.min(window.devicePixelRatio || 1, this.maxDpr);
    this.viewHeight = 540;
    this.viewWidth = Math.max(480, Math.round(this.viewHeight * aspect));

    this.canvas.width = Math.round(this.viewWidth * this.dpr);
    this.canvas.height = Math.round(this.viewHeight * this.dpr);

    // Keep offscreen lighting mask at logical resolution (1x) for smooth 60fps on Android GPUs
    this.lightCanvas.width = this.viewWidth;
    this.lightCanvas.height = this.viewHeight;

    return { viewWidth: this.viewWidth, viewHeight: this.viewHeight, dpr: this.dpr };
  }

  reduceQualityForMobile() {
    this.maxDpr = 1.25;
    this.flashlightRays = 16;
    this.resize();
  }

  invalidateStaticCache() {
    this.staticCacheKey = "";
  }

  drawCachedStaticLevel(level, tilesetImg = null) {
    const cacheKey = `${level.floorIndex}_${level.doorUnlocked ? 1 : 0}_${tilesetImg ? 1 : 0}`;
    const worldW = level.getWorldWidth();
    const worldH = level.getWorldHeight();

    if (this.staticCacheKey !== cacheKey) {
      this.staticWorldCanvas.width = worldW;
      this.staticWorldCanvas.height = worldH;
      level.renderStatic(this.staticWorldCtx, tilesetImg);
      this.staticCacheKey = cacheKey;
    }

    this.ctx.drawImage(this.staticWorldCanvas, 0, 0);
  }

  clear(color = "#050408") {
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.ctx.fillStyle = color;
    this.ctx.fillRect(0, 0, this.viewWidth, this.viewHeight);
  }

  beginWorld(camera) {
    this.ctx.save();
    this.ctx.translate(-Math.round(camera.getRenderX()), -Math.round(camera.getRenderY()));
  }

  endWorld() {
    this.ctx.restore();
  }

  renderLighting({ camera, player, level, elapsed }) {
    const lctx = this.lightCtx;
    const camX = Math.round(camera.getRenderX());
    const camY = Math.round(camera.getRenderY());

    lctx.globalCompositeOperation = "source-over";
    lctx.clearRect(0, 0, this.viewWidth, this.viewHeight);

    const darknessAlpha = 0.92 + (1 - player.sanity / 100) * 0.06;
    lctx.fillStyle = `rgba(4, 3, 9, ${Math.min(0.98, darknessAlpha)})`;
    lctx.fillRect(0, 0, this.viewWidth, this.viewHeight);

    lctx.globalCompositeOperation = "destination-out";

    const px = player.x - camX;
    const py = player.y - camY;

    // Close ambient aura around player
    const auraRadius = player.isHiding ? 44 : 68;
    const aura = lctx.createRadialGradient(px, py, 8, px, py, auraRadius);
    aura.addColorStop(0, "rgba(0,0,0,0.92)");
    aura.addColorStop(1, "rgba(0,0,0,0)");
    lctx.fillStyle = aura;
    lctx.beginPath();
    lctx.arc(px, py, auraRadius, 0, Math.PI * 2);
    lctx.fill();

    // Raycasted Flashlight Cone with low-battery dimming & flicker
    let conePoints = null;
    let beamIntensity = 1;
    let maxBeam = 270;

    if (player.flashlightOn && player.battery > 0) {
      const batRatio = player.battery / 100;
      maxBeam = player.battery < 25 ? 175 + (player.battery / 25) * 95 : 270;

      if (player.battery <= 22) {
        const flickerWave = Math.sin(elapsed * 31) * Math.sin(elapsed * 13.7);
        beamIntensity = flickerWave > 0.55 ? 0.35 : 0.88;
      }

      const spread = 0.44;
      const rays = this.flashlightRays;
      conePoints = [{ x: px, y: py }];

      lctx.save();
      lctx.beginPath();
      lctx.moveTo(px, py);
      for (let i = 0; i <= rays; i++) {
        const a = player.angle - spread + (spread * 2 * i) / rays;
        const hit = level.raycast(player.x, player.y, a, maxBeam);
        const hx = hit.x - camX;
        const hy = hit.y - camY;
        conePoints.push({ x: hx, y: hy });
        lctx.lineTo(hx, hy);
      }
      lctx.closePath();

      const beamGrad = lctx.createRadialGradient(px, py, 10, px, py, maxBeam);
      beamGrad.addColorStop(0, `rgba(0,0,0,${(0.98 * beamIntensity).toFixed(2)})`);
      beamGrad.addColorStop(0.65, `rgba(0,0,0,${(0.72 * beamIntensity).toFixed(2)})`);
      beamGrad.addColorStop(1, "rgba(0,0,0,0)");
      lctx.fillStyle = beamGrad;
      lctx.fill();
      lctx.restore();
    }

    // Flickering wall sconces (frustum culled for mobile performance)
    for (const s of level.sconces) {
      if (!camera.isRectVisible(s.x - 100, s.y - 100, 200, 200, 10)) continue;
      const sx = s.x - camX;
      const sy = s.y - camY;
      const r = 92 + Math.sin(elapsed * 6 + s.x) * 6;
      const grad = lctx.createRadialGradient(sx, sy, 6, sx, sy, r);
      grad.addColorStop(0, "rgba(0,0,0,0.88)");
      grad.addColorStop(1, "rgba(0,0,0,0)");
      lctx.fillStyle = grad;
      lctx.beginPath();
      lctx.arc(sx, sy, r, 0, Math.PI * 2);
      lctx.fill();
    }

    this.ctx.drawImage(this.lightCanvas, 0, 0, this.viewWidth, this.viewHeight);

    // Blood-red atmospheric sconce halos & eerie crimson haze
    const ctx = this.ctx;
    for (const s of level.sconces) {
      if (!camera.isRectVisible(s.x - 115, s.y - 115, 230, 230, 10)) continue;
      const sx = s.x - camX;
      const sy = s.y - camY;
      const r = 104 + Math.sin(elapsed * 6 + s.x) * 7;
      const crimson = ctx.createRadialGradient(sx, sy, 4, sx, sy, r);
      crimson.addColorStop(0, "rgba(175, 18, 32, 0.28)");
      crimson.addColorStop(0.55, "rgba(96, 8, 18, 0.12)");
      crimson.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = crimson;
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Subtle blood-red edge vignette across the gothic halls
    const edgeHaze = ctx.createRadialGradient(
      this.viewWidth * 0.5,
      this.viewHeight * 0.5,
      Math.min(this.viewWidth, this.viewHeight) * 0.28,
      this.viewWidth * 0.5,
      this.viewHeight * 0.5,
      Math.max(this.viewWidth, this.viewHeight) * 0.7
    );
    edgeHaze.addColorStop(0, "rgba(0, 0, 0, 0)");
    edgeHaze.addColorStop(1, "rgba(64, 4, 12, 0.22)");
    ctx.fillStyle = edgeHaze;
    ctx.fillRect(0, 0, this.viewWidth, this.viewHeight);

    // Subtle warm halogen tint inside the flashlight cone
    if (conePoints && conePoints.length > 2) {
      const ctx = this.ctx;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(conePoints[0].x, conePoints[0].y);
      for (let i = 1; i < conePoints.length; i++) {
        ctx.lineTo(conePoints[i].x, conePoints[i].y);
      }
      ctx.closePath();
      const tint = ctx.createRadialGradient(px, py, 8, px, py, maxBeam);
      tint.addColorStop(0, `rgba(255, 232, 168, ${(0.12 * beamIntensity).toFixed(3)})`);
      tint.addColorStop(0.7, `rgba(240, 198, 120, ${(0.05 * beamIntensity).toFixed(3)})`);
      tint.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = tint;
      ctx.fill();
      ctx.restore();
    }
  }
}
