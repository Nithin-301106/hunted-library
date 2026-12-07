/**
 * Gothic Horror Title & End-Screen Canvas backdrop with layered drifting fog,
 * towering ruined stack silhouettes, and smoldering crimson ash motes.
 */
export class TitleScene {
  constructor({ ui, saveManager }) {
    this.ui = ui;
    this.saveManager = saveManager;
    this.motes = Array.from({ length: 34 }, (_, i) => ({
      x: ((i * 97) % 1000) / 1000,
      y: ((i * 53) % 1000) / 1000,
      speed: 0.014 + (i % 5) * 0.006,
      size: 1.1 + (i % 3) * 0.85,
      crimson: i % 4 === 0,
      phase: i * 0.8
    }));
  }

  enter(params = {}) {
    if (params.mode === "end") {
      const victory = Boolean(params.victory);
      const hasCp = this.saveManager.hasCheckpoint();
      if (victory && params.stats?.endingId) {
        this.ui.playCinematicEnding(params.stats.endingId, () => {
          this.ui.showEndScreen(true, params.message || "", hasCp, params.stats || null);
        });
      } else {
        this.ui.showEndScreen(victory, params.message || "", hasCp, params.stats || null);
      }
    } else {
      const hasSave = this.saveManager.hasSave() || this.saveManager.hasCheckpoint();
      this.ui.setContinueAvailable(hasSave);
      this.ui.showTitle();
      const endingsCount = this.saveManager.getDiscoveredEndings().length;
      if (hasSave) {
        const sum = this.saveManager.getSaveSummary();
        if (sum) {
          this.ui.setMenuStatus(
            `Saved Run: ${sum.floorName} • ${sum.itemCount} items • ${sum.puzzleCount} puzzles${endingsCount > 0 ? ` • Endings ${endingsCount}/3` : ""}`
          );
        }
      } else if (endingsCount > 0) {
        this.ui.setMenuStatus(`Endings Discovered: ${endingsCount}/3`);
      }
    }
  }

  update(dt) {
    for (const m of this.motes) {
      m.y -= m.speed * dt;
      if (m.y < -0.05) m.y = 1.05;
    }
  }

  render(renderer, _alpha, elapsed) {
    if (this.ui?.isCinematicVisible?.()) return;
    renderer.clear("#040305");
    const ctx = renderer.ctx;
    const w = renderer.viewWidth;
    const h = renderer.viewHeight;

    // Distant blood-moon / crimson hearth glow
    const glow = ctx.createRadialGradient(
      w * 0.5,
      h * 0.42,
      18,
      w * 0.5,
      h * 0.42,
      Math.max(w, h) * 0.6
    );
    const pulse = 0.2 + Math.sin(elapsed * 1.9) * 0.05;
    glow.addColorStop(0, `rgba(130, 14, 28, ${pulse})`);
    glow.addColorStop(0.5, "rgba(48, 44, 42, 0.14)");
    glow.addColorStop(1, "rgba(4, 3, 5, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    // Subtle gothic bookshelf pillar silhouettes along left/right edges
    ctx.fillStyle = "rgba(8, 7, 10, 0.86)";
    const pillarW = Math.max(44, w * 0.075);
    ctx.fillRect(0, 0, pillarW, h);
    ctx.fillRect(w - pillarW, 0, pillarW, h);
    ctx.fillRect(pillarW * 1.6, 0, pillarW * 0.55, h * 0.85);
    ctx.fillRect(w - pillarW * 2.15, 0, pillarW * 0.55, h * 0.85);

    // Drifting dirty-grey atmospheric fog bands
    for (let i = 0; i < 3; i++) {
      const fx = ((elapsed * (14 + i * 7) + i * 280) % (w + 420)) - 210;
      const fy = h * (0.38 + i * 0.22);
      const fog = ctx.createRadialGradient(fx, fy, 10, fx, fy, 220);
      fog.addColorStop(0, "rgba(118, 112, 106, 0.12)");
      fog.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = fog;
      ctx.beginPath();
      ctx.ellipse(fx, fy, 240, 85, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Floating dirty-grey dust & crimson embers
    for (const m of this.motes) {
      const mx = m.x * w + Math.sin(elapsed * 0.7 + m.phase) * 16;
      const my = m.y * h;
      const alpha = 0.24 + Math.sin(elapsed * 1.6 + m.phase) * 0.16;
      ctx.fillStyle = m.crimson
        ? `rgba(186, 36, 52, ${Math.max(0.08, alpha)})`
        : `rgba(146, 140, 134, ${Math.max(0.06, alpha)})`;
      ctx.beginPath();
      ctx.arc(mx, my, m.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
