/**
 * Atmospheric Title & End-Screen Canvas backdrop with drifting library dust motes and candlelight.
 */
export class TitleScene {
  constructor({ ui, saveManager }) {
    this.ui = ui;
    this.saveManager = saveManager;
    this.motes = Array.from({ length: 28 }, (_, i) => ({
      x: (i * 97) % 1000 / 1000,
      y: (i * 53) % 1000 / 1000,
      speed: 0.015 + (i % 5) * 0.006,
      size: 1.2 + (i % 3) * 0.9,
      phase: i * 0.8
    }));
  }

  enter(params = {}) {
    if (params.mode === "end") {
      this.ui.showEndScreen(Boolean(params.victory), params.message || "");
    } else {
      this.ui.setContinueVisible(this.saveManager.hasSave());
      this.ui.showTitle();
    }
  }

  update(dt) {
    for (const m of this.motes) {
      m.y -= m.speed * dt;
      if (m.y < -0.05) m.y = 1.05;
    }
  }

  render(renderer, _alpha, elapsed) {
    renderer.clear("#06050a");
    const ctx = renderer.ctx;
    const w = renderer.viewWidth;
    const h = renderer.viewHeight;

    // Warm distant candle vignette
    const glow = ctx.createRadialGradient(
      w * 0.5,
      h * 0.45,
      20,
      w * 0.5,
      h * 0.45,
      Math.max(w, h) * 0.55
    );
    const pulse = 0.14 + Math.sin(elapsed * 2.2) * 0.03;
    glow.addColorStop(0, `rgba(180, 118, 52, ${pulse})`);
    glow.addColorStop(0.55, "rgba(44, 18, 28, 0.12)");
    glow.addColorStop(1, "rgba(4, 3, 8, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    // Floating dust particles
    for (const m of this.motes) {
      const mx = m.x * w + Math.sin(elapsed * 0.8 + m.phase) * 14;
      const my = m.y * h;
      const alpha = 0.25 + Math.sin(elapsed * 1.5 + m.phase) * 0.15;
      ctx.fillStyle = `rgba(228, 198, 138, ${Math.max(0.05, alpha)})`;
      ctx.beginPath();
      ctx.arc(mx, my, m.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
