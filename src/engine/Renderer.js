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

    const isMobileEnv =
      (typeof navigator !== "undefined" && /Android|Mobi/i.test(navigator.userAgent)) ||
      (typeof window !== "undefined" && Boolean(window.matchMedia?.("(pointer: coarse)")?.matches));

    this.viewWidth = 960;
    this.viewHeight = 540;
    this.dpr = 1;
    this.isMobileEnv = isMobileEnv;
    this.maxDpr = isMobileEnv ? 1.5 : 2;
    this.lowPowerMode = isMobileEnv;
    this.lightScale = isMobileEnv ? 0.65 : 1;
    this.flashlightRays = isMobileEnv ? 22 : 28;
    this.auraRays = isMobileEnv ? 22 : 28;
    this.sconceRays = isMobileEnv ? 12 : 16;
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

    // Scale offscreen lighting mask (1x desktop, 0.55x-0.65x Android) for smooth 60fps fillrate
    this.lightWidth = Math.max(240, Math.round(this.viewWidth * this.lightScale));
    this.lightHeight = Math.max(135, Math.round(this.viewHeight * this.lightScale));
    this.lightCanvas.width = this.lightWidth;
    this.lightCanvas.height = this.lightHeight;

    return { viewWidth: this.viewWidth, viewHeight: this.viewHeight, dpr: this.dpr };
  }

  reduceQualityForMobile() {
    this.maxDpr = 1.25;
    this.lightScale = 0.5;
    this.flashlightRays = 18;
    this.auraRays = 18;
    this.sconceRays = 10;
    this.lowPowerMode = true;
    this.resize();
  }

  invalidateStaticCache() {
    this.staticCacheKey = "";
  }

  drawCachedStaticLevel(level, tilesetImg = null) {
    const cacheKey = `${level.floorIndex}_${level.staticVersion}_${tilesetImg ? 1 : 0}`;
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

  beginWorld(camera, swayX = 0, swayY = 0) {
    this.ctx.save();
    this.ctx.translate(-Math.round(camera.getRenderX() + swayX), -Math.round(camera.getRenderY() + swayY));
  }

  endWorld() {
    this.ctx.restore();
  }

  _tracePolygon(ctx, level, worldX, worldY, camX, camY, startAngle, endAngle, rays, maxDist) {
    const points = [{ x: worldX - camX, y: worldY - camY }];
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (let i = 0; i <= rays; i++) {
      const a = startAngle + ((endAngle - startAngle) * i) / rays;
      const hit = level.raycast(worldX, worldY, a, maxDist);
      const hx = hit.x - camX;
      const hy = hit.y - camY;
      points.push({ x: hx, y: hy });
      ctx.lineTo(hx, hy);
    }
    ctx.closePath();
    return points;
  }

  renderLighting({ camera, player, level, elapsed, ghostDistance = 999, lightMultiplier = 1, beamJitter = 1 }) {
    const lctx = this.lightCtx;
    const camX = Math.round(camera.getRenderX());
    const camY = Math.round(camera.getRenderY());
    const ls = this.lightScale;

    lctx.setTransform(ls, 0, 0, ls, 0, 0);
    lctx.globalCompositeOperation = "source-over";
    lctx.clearRect(0, 0, this.viewWidth, this.viewHeight);

    // Deep pitch-black darkness overlay across unlit environment
    const darknessAlpha = 0.93 + (1 - player.sanity / 100) * 0.05;
    lctx.fillStyle = `rgba(3, 2, 7, ${Math.min(0.985, darknessAlpha)})`;
    lctx.fillRect(0, 0, this.viewWidth, this.viewHeight);

    lctx.globalCompositeOperation = "destination-out";

    const px = player.x - camX;
    const py = player.y - camY;

    // Shadow-casted close ambient aura around player (blocked by walls & tall bookshelves)
    const auraRadius = player.isHiding ? 44 : 70;
    lctx.save();
    this._tracePolygon(lctx, level, player.x, player.y, camX, camY, 0, Math.PI * 2, this.auraRays, auraRadius);
    const aura = lctx.createRadialGradient(px, py, 6, px, py, auraRadius);
    aura.addColorStop(0, "rgba(0,0,0,0.92)");
    aura.addColorStop(0.6, "rgba(0,0,0,0.45)");
    aura.addColorStop(1, "rgba(0,0,0,0)");
    lctx.fillStyle = aura;
    lctx.fill();
    lctx.restore();

    // Raycasted Flashlight Cone with shadow casting, low-battery & ghost-proximity flicker
    let conePoints = null;
    let beamIntensity = 1;
    let effectiveBeam = 1;
    let maxBeam = 275;

    if (player.flashlightOn && player.battery > 0) {
      maxBeam = player.battery < 25 ? 175 + (player.battery / 25) * 100 : 275;

      if (player.battery <= 22) {
        const lowWave = Math.sin(elapsed * 31) * Math.sin(elapsed * 13.7);
        beamIntensity = lowWave > 0.52 ? 0.32 : 0.88;
      } else if (ghostDistance < 170 && !player.isHiding) {
        const fearWave = Math.sin(elapsed * 43) * Math.cos(elapsed * 19);
        if (fearWave > 0.72) beamIntensity = 0.55;
      }

      const spread = 0.44 - Math.max(0, (50 - player.sanity) / 50) * 0.06;
      lctx.save();
      conePoints = this._tracePolygon(
        lctx,
        level,
        player.x,
        player.y,
        camX,
        camY,
        player.angle - spread,
        player.angle + spread,
        this.flashlightRays,
        maxBeam
      );

      const beamGrad = lctx.createRadialGradient(px, py, 10, px, py, maxBeam);
      effectiveBeam = Math.min(1, beamIntensity * lightMultiplier * beamJitter);
      beamGrad.addColorStop(0, `rgba(0,0,0,${(0.99 * effectiveBeam).toFixed(2)})`);
      beamGrad.addColorStop(0.65, `rgba(0,0,0,${(0.75 * effectiveBeam).toFixed(2)})`);
      beamGrad.addColorStop(1, "rgba(0,0,0,0)");
      lctx.fillStyle = beamGrad;
      lctx.fill();
      lctx.restore();
    }

    // Shadow-casted flickering crimson wall sconces
    const visibleSconces = [];
    for (const s of level.sconces) {
      if (!camera.isRectVisible(s.x - 115, s.y - 115, 230, 230, 12)) continue;
      const flicker =
        (0.88 +
          0.07 * Math.sin(elapsed * 9.5 + s.x) +
          0.05 * Math.sin(elapsed * 23.3 + s.y)) *
        lightMultiplier;
      const radius = 94 * Math.max(0.35, flicker);
      const sx = s.x - camX;
      const sy = s.y - camY;

      lctx.save();
      const poly = this._tracePolygon(lctx, level, s.x, s.y, camX, camY, 0, Math.PI * 2, this.sconceRays, radius);
      const grad = lctx.createRadialGradient(sx, sy, 5, sx, sy, radius);
      grad.addColorStop(0, "rgba(0,0,0,0.88)");
      grad.addColorStop(0.6, "rgba(0,0,0,0.42)");
      grad.addColorStop(1, "rgba(0,0,0,0)");
      lctx.fillStyle = grad;
      lctx.fill();
      lctx.restore();

      visibleSconces.push({ sx, sy, radius, flicker, poly });
    }

    const prevSmooth = this.ctx.imageSmoothingEnabled;
    this.ctx.imageSmoothingEnabled = true;
    this.ctx.drawImage(this.lightCanvas, 0, 0, this.viewWidth, this.viewHeight);
    this.ctx.imageSmoothingEnabled = prevSmooth;

    // Blood-red atmospheric sconce halos clipped to their shadow polygons
    const ctx = this.ctx;
    for (const sc of visibleSconces) {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(sc.poly[0].x, sc.poly[0].y);
      for (let i = 1; i < sc.poly.length; i++) {
        ctx.lineTo(sc.poly[i].x, sc.poly[i].y);
      }
      ctx.closePath();

      const crimson = ctx.createRadialGradient(sc.sx, sc.sy, 4, sc.sx, sc.sy, sc.radius * 1.1);
      crimson.addColorStop(0, `rgba(182, 18, 34, ${(0.3 * sc.flicker).toFixed(3)})`);
      crimson.addColorStop(0.55, `rgba(98, 8, 18, ${(0.13 * sc.flicker).toFixed(3)})`);
      crimson.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = crimson;
      ctx.fill();
      ctx.restore();
    }

    // Oppressive peripheral darkness & blood-red gothic edge vignette
    const sanityTighten = 0.24 + (player.sanity / 100) * 0.08;
    const edgeHaze = ctx.createRadialGradient(
      this.viewWidth * 0.5,
      this.viewHeight * 0.5,
      Math.min(this.viewWidth, this.viewHeight) * sanityTighten,
      this.viewWidth * 0.5,
      this.viewHeight * 0.5,
      Math.max(this.viewWidth, this.viewHeight) * 0.72
    );
    edgeHaze.addColorStop(0, "rgba(0, 0, 0, 0)");
    edgeHaze.addColorStop(0.7, "rgba(42, 3, 9, 0.16)");
    edgeHaze.addColorStop(1, "rgba(6, 1, 4, 0.52)");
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
      tint.addColorStop(0, `rgba(255, 232, 168, ${(0.12 * effectiveBeam).toFixed(3)})`);
      tint.addColorStop(0.7, `rgba(240, 198, 120, ${(0.05 * effectiveBeam).toFixed(3)})`);
      tint.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = tint;
      ctx.fill();
      ctx.restore();
    }
  }
}
