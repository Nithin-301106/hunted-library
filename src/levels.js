export const TILE_SIZE = 48;

const FLOOR_DEFS = [
  {
    id: 0,
    name: "Floor 1 — Whispering Reading Room",
    objective: "Find the 3 Torn Pages and unlock the Archive Door",
    map: [
      "########################",
      "#L..C...B......B...C..L#",
      "#.BBBBB.B.BBBB.B.BBBBB.#",
      "#...H...C...T..C...H...#",
      "#.BB.BBBBB.CC.BBBBB.BB.#",
      "#...C.X....CC....X.C...#",
      "#..B.BB.BB.CC.BB.BB.B..#",
      "#L.C....H..CC..H....C.D#",
      "#..B.BB.BB.CC.BB.BB.B..#",
      "#...C.T....CC....T.C...#",
      "#.BB.BBBBB.CC.BBBBB.BB.#",
      "#...H...C...K..C...H...#",
      "#.BBBBB.B.BBBB.B.BBBBB.#",
      "#L..C.X.C......C.X.C..L#",
      "########################"
    ],
    playerSpawn: { col: 2, row: 7 },
    ghostSpawn: { col: 18, row: 3 },
    ghostWaypoints: [
      { col: 11, row: 3 },
      { col: 18, row: 3 },
      { col: 18, row: 11 },
      { col: 11, row: 11 },
      { col: 5, row: 11 },
      { col: 5, row: 3 }
    ],
    ghostSpeed: { patrol: 76, chase: 132 },
    door: { col: 22, row: 7, label: "Archive Door" },
    puzzle: {
      id: "floor1_cipher",
      type: "cipher",
      title: "Archive Brass Cipher",
      description: "Enter the 4-digit code whispered across the Torn Pages.",
      solution: [3, 7, 1, 9]
    },
    items: [
      { id: "torn_page_1", col: 3, row: 1, name: "Torn Page I" },
      { id: "torn_page_2", col: 12, row: 5, name: "Torn Page II" },
      { id: "torn_page_3", col: 20, row: 13, name: "Torn Page III" },
      { id: "battery_cell", col: 2, row: 13, name: "Battery Cell" },
      { id: "battery_cell", col: 11, row: 9, name: "Battery Cell" },
      { id: "battery_cell", col: 21, row: 1, name: "Battery Cell" }
    ],
    notes: [
      {
        id: "note_intro",
        col: 5,
        row: 7,
        title: "Night Watchman's Memo",
        body:
          "If you are trapped after the curfew chime, do not sprint down the main aisle.\n\n" +
          "The Pale Librarian hunts by light and footstep. Slip into the shadowed alcoves (marked with blue curtains) when you hear your own heartbeat rise."
      }
    ]
  },
  {
    id: 1,
    name: "Floor 2 — Forbidden Archives",
    objective: "Find the Ashen Rune Tablet and unseal the Courtyard Exit",
    map: [
      "########################",
      "#L..C..B........B..C..L#",
      "#.BBBB.B.BBBBBB.B.BBBB.#",
      "#...H..C...H....C..H...#",
      "#.B.BB.BBBB.BB.BBBB.BB.#",
      "#...C..T...C....X..C...#",
      "#.BBBB.BB.B..B.BB.BBBB.#",
      "#L..H..C....K...C..H..D#",
      "#.BBBB.BB.B..B.BB.BBBB.#",
      "#...C..X...C....T..C...#",
      "#.B.BB.BBBB.BB.BBBB.BB.#",
      "#...H..C...H....C..H...#",
      "#.BBBB.B.BBBBBB.B.BBBB.#",
      "#L..C..B........B..C..L#",
      "########################"
    ],
    playerSpawn: { col: 2, row: 7 },
    ghostSpawn: { col: 18, row: 11 },
    ghostWaypoints: [
      { col: 11, row: 5 },
      { col: 19, row: 5 },
      { col: 19, row: 9 },
      { col: 11, row: 9 },
      { col: 4, row: 9 },
      { col: 4, row: 5 }
    ],
    ghostSpeed: { patrol: 88, chase: 146 },
    door: { col: 22, row: 7, label: "Courtyard Exit Gate" },
    puzzle: {
      id: "floor2_runes",
      type: "runes",
      title: "Forbidden Exit Seal",
      description: "Activate the four elemental runes in the exact order inscribed on the Ashen Tablet.",
      solution: ["IGNIS", "UMBRA", "AQUA", "AETHER"]
    },
    items: [
      { id: "rune_tablet", col: 12, row: 1, name: "Ashen Rune Tablet" },
      { id: "battery_cell", col: 3, row: 13, name: "Battery Cell" },
      { id: "battery_cell", col: 14, row: 13, name: "Battery Cell" },
      { id: "battery_cell", col: 20, row: 1, name: "Battery Cell" }
    ],
    notes: [
      {
        id: "note_archive",
        col: 9,
        row: 7,
        title: "Curator's Final Entry",
        body:
          "She paces faster down here among the chained folios. The Ashen Rune Tablet was hidden in the north reading gallery.\n\n" +
          "Activate the Courtyard Gate once you have the sequence, and do not look back."
      }
    ]
  }
];

/**
 * Manages tilemaps, collision, raycasting, and level props across floors.
 */
export class LevelManager {
  constructor() {
    this.floorIndex = 0;
    this.currentDef = FLOOR_DEFS[0];
    this.grid = [];
    this.rows = 0;
    this.cols = 0;
    this.sconces = [];
    this.alcoves = [];
    this.items = [];
    this.notes = [];
    this.doorUnlocked = false;
  }

  getFloorCount() {
    return FLOOR_DEFS.length;
  }

  loadFloor(index, savedState = null) {
    this.floorIndex = Math.max(0, Math.min(index, FLOOR_DEFS.length - 1));
    this.currentDef = FLOOR_DEFS[this.floorIndex];
    this.grid = this.currentDef.map.map((row) => row.split(""));
    this.rows = this.grid.length;
    this.cols = this.grid[0].length;

    this.sconces = [];
    this.alcoves = [];
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        const ch = this.grid[r][c];
        const center = this.tileToWorld(c, r);
        if (ch === "L") this.sconces.push(center);
        if (ch === "H") this.alcoves.push({ col: c, row: r, ...center });
      }
    }

    const collectedSet = new Set(savedState?.collectedItemKeys || []);
    const readSet = new Set(savedState?.readNoteIds || []);

    this.items = this.currentDef.items.map((item, idx) => {
      const key = `${this.floorIndex}_${item.id}_${idx}`;
      return {
        ...item,
        key,
        ...this.tileToWorld(item.col, item.row),
        collected: collectedSet.has(key)
      };
    });

    this.notes = this.currentDef.notes.map((note) => ({
      ...note,
      ...this.tileToWorld(note.col, note.row),
      read: readSet.has(note.id)
    }));

    this.doorUnlocked = Boolean(savedState?.doorUnlocked);
  }

  getWorldWidth() {
    return this.cols * TILE_SIZE;
  }

  getWorldHeight() {
    return this.rows * TILE_SIZE;
  }

  tileToWorld(col, row) {
    return {
      x: col * TILE_SIZE + TILE_SIZE / 2,
      y: row * TILE_SIZE + TILE_SIZE / 2
    };
  }

  worldToTile(x, y) {
    return {
      col: Math.floor(x / TILE_SIZE),
      row: Math.floor(y / TILE_SIZE)
    };
  }

  getTile(col, row) {
    if (row < 0 || row >= this.rows || col < 0 || col >= this.cols) return "#";
    return this.grid[row][col];
  }

  isSolid(col, row) {
    const t = this.getTile(col, row);
    // Walls (#), bookshelves (B), abandoned desks (T), broken furniture (X), cabinets (K), locked doors (D)
    if (t === "#" || t === "B" || t === "T" || t === "X" || t === "K") return true;
    if (t === "D" && !this.doorUnlocked) return true;
    return false;
  }

  isOpaque(col, row) {
    const t = this.getTile(col, row);
    // Tall obstacles block light/LOS; low desks (T) and broken furniture (X) allow light over them
    return t === "#" || t === "B" || t === "K" || (t === "D" && !this.doorUnlocked);
  }

  isInsideAlcove(x, y) {
    const { col, row } = this.worldToTile(x, y);
    return this.getTile(col, row) === "H";
  }

  resolveCircleCollision(x, y, radius) {
    let rx = Math.max(radius, Math.min(x, this.getWorldWidth() - radius));
    let ry = Math.max(radius, Math.min(y, this.getWorldHeight() - radius));

    // Two relaxation passes prevent corner snagging between adjacent solid tiles
    for (let pass = 0; pass < 2; pass++) {
      const minCol = Math.floor((rx - radius) / TILE_SIZE) - 1;
      const maxCol = Math.floor((rx + radius) / TILE_SIZE) + 1;
      const minRow = Math.floor((ry - radius) / TILE_SIZE) - 1;
      const maxRow = Math.floor((ry + radius) / TILE_SIZE) + 1;

      for (let r = minRow; r <= maxRow; r++) {
        for (let c = minCol; c <= maxCol; c++) {
          if (!this.isSolid(c, r)) continue;
          const tileLeft = c * TILE_SIZE;
          const tileTop = r * TILE_SIZE;
          const closestX = Math.max(tileLeft, Math.min(rx, tileLeft + TILE_SIZE));
          const closestY = Math.max(tileTop, Math.min(ry, tileTop + TILE_SIZE));
          const dx = rx - closestX;
          const dy = ry - closestY;
          const distSq = dx * dx + dy * dy;

          if (distSq < radius * radius) {
            const dist = Math.sqrt(distSq);
            if (dist > 0.0001) {
              const overlap = radius - dist;
              rx += (dx / dist) * overlap;
              ry += (dy / dist) * overlap;
            } else {
              // Fallback push out if center is inside tile
              rx += radius;
            }
          }
        }
      }
    }

    rx = Math.max(radius, Math.min(rx, this.getWorldWidth() - radius));
    ry = Math.max(radius, Math.min(ry, this.getWorldHeight() - radius));
    return { x: rx, y: ry };
  }

  moveCircle(x, y, dx, dy, radius) {
    // Axis-separated sweep for smooth sliding along walls, bookshelves, doors, and furniture
    const stepX = this.resolveCircleCollision(x + dx, y, radius);
    const stepY = this.resolveCircleCollision(stepX.x, stepX.y + dy, radius);
    return {
      x: stepY.x,
      y: stepY.y,
      blockedX: Math.abs(stepX.x - (x + dx)) > 0.01,
      blockedY: Math.abs(stepY.y - (stepX.y + dy)) > 0.01
    };
  }

  hasLineOfSight(x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const dist = Math.hypot(dx, dy);
    if (dist < 1) return true;
    const step = 10;
    const steps = Math.ceil(dist / step);
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const sx = x1 + dx * t;
      const sy = y1 + dy * t;
      const { col, row } = this.worldToTile(sx, sy);
      if (this.isOpaque(col, row)) return false;
    }
    return true;
  }

  raycast(x1, y1, angle, maxDist) {
    const step = 8;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    for (let d = step; d <= maxDist; d += step) {
      const px = x1 + cos * d;
      const py = y1 + sin * d;
      const { col, row } = this.worldToTile(px, py);
      if (this.isOpaque(col, row)) {
        return { x: px, y: py, dist: d };
      }
    }
    return {
      x: x1 + cos * maxDist,
      y: y1 + sin * maxDist,
      dist: maxDist
    };
  }

  unlockDoor() {
    this.doorUnlocked = true;
  }

  getDoorWorldPos() {
    return this.tileToWorld(this.currentDef.door.col, this.currentDef.door.row);
  }

  serialize() {
    return {
      floorIndex: this.floorIndex,
      doorUnlocked: this.doorUnlocked,
      collectedItemKeys: this.items.filter((i) => i.collected).map((i) => i.key),
      readNoteIds: this.notes.filter((n) => n.read).map((n) => n.id)
    };
  }

  renderStatic(ctx, tilesetImg = null) {
    const tileIndexMap = {
      ".": 0,
      L: 0,
      C: 1,
      "#": 2,
      B: 3,
      T: 4,
      X: 5,
      K: 6,
      H: 7
    };

    if (tilesetImg) {
      const prevSmooth = ctx.imageSmoothingEnabled;
      ctx.imageSmoothingEnabled = false;
      for (let r = 0; r < this.rows; r++) {
        for (let c = 0; c < this.cols; c++) {
          const ch = this.grid[r][c];
          const x = c * TILE_SIZE;
          const y = r * TILE_SIZE;
          const tileIdx = ch === "D" ? (this.doorUnlocked ? 9 : 8) : (tileIndexMap[ch] ?? 0);

          ctx.drawImage(tilesetImg, tileIdx * 16, 0, 16, 16, x, y, TILE_SIZE, TILE_SIZE);

          // Cast subtle dark shadow downward from tall structures
          if (ch === "#" || ch === "B" || ch === "K") {
            ctx.fillStyle = "rgba(0, 0, 0, 0.34)";
            ctx.fillRect(x, y + TILE_SIZE, TILE_SIZE, 6);
          }
        }
      }
      ctx.imageSmoothingEnabled = prevSmooth;
      return;
    }

    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        const ch = this.grid[r][c];
        const x = c * TILE_SIZE;
        const y = r * TILE_SIZE;

        // Decaying wooden plank floor fallback
        ctx.fillStyle = (r + c) % 2 === 0 ? "#161114" : "#120e11";
        ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
        ctx.strokeStyle = "rgba(0,0,0,0.45)";
        ctx.lineWidth = 1;
        ctx.strokeRect(x + 0.5, y + 0.5, TILE_SIZE - 1, TILE_SIZE - 1);

        if (ch === "C") {
          ctx.fillStyle = "#3a1016";
          ctx.fillRect(x + 4, y + 4, TILE_SIZE - 8, TILE_SIZE - 8);
          ctx.strokeStyle = "rgba(130, 120, 112, 0.28)";
          ctx.strokeRect(x + 6, y + 6, TILE_SIZE - 12, TILE_SIZE - 12);
        } else if (ch === "H") {
          ctx.fillStyle = "#0e121b";
          ctx.fillRect(x + 2, y + 2, TILE_SIZE - 4, TILE_SIZE - 4);
          ctx.strokeStyle = "rgba(92, 118, 152, 0.5)";
          ctx.lineWidth = 2;
          ctx.strokeRect(x + 4, y + 4, TILE_SIZE - 8, TILE_SIZE - 8);
          ctx.fillStyle = "rgba(92, 118, 152, 0.35)";
          ctx.fillRect(x + 8, y + 8, 8, TILE_SIZE - 16);
          ctx.fillRect(x + TILE_SIZE - 16, y + 8, 8, TILE_SIZE - 16);
        } else if (ch === "#") {
          ctx.fillStyle = "#0e0b11";
          ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
          ctx.fillStyle = "#1c1721";
          ctx.fillRect(x + 3, y + 3, TILE_SIZE - 6, TILE_SIZE - 10);
        } else if (ch === "B") {
          ctx.fillStyle = "#241410";
          ctx.fillRect(x + 1, y + 1, TILE_SIZE - 2, TILE_SIZE - 2);
          ctx.fillStyle = "#361f18";
          ctx.fillRect(x + 4, y + 4, TILE_SIZE - 8, TILE_SIZE - 10);
          const colors = ["#5e1620", "#2b363d", "#4f4230", "#3b2b3d"];
          for (let i = 0; i < 4; i++) {
            ctx.fillStyle = colors[(c + r + i) % colors.length];
            ctx.fillRect(x + 7 + i * 9, y + 7, 7, TILE_SIZE - 16);
          }
        } else if (ch === "T") {
          ctx.fillStyle = "#2d1a12";
          ctx.fillRect(x + 4, y + 6, TILE_SIZE - 8, TILE_SIZE - 12);
          ctx.fillStyle = "#42281c";
          ctx.fillRect(x + 6, y + 8, TILE_SIZE - 12, TILE_SIZE - 18);
          ctx.fillStyle = "#b8ad96";
          ctx.fillRect(x + 13, y + 15, 14, 10);
          ctx.fillStyle = "#8a1c28";
          ctx.fillRect(x + 30, y + 17, 5, 5);
        } else if (ch === "X") {
          ctx.fillStyle = "#382117";
          ctx.save();
          ctx.translate(x + TILE_SIZE / 2, y + TILE_SIZE / 2);
          ctx.rotate(0.45);
          ctx.fillRect(-16, -5, 32, 10);
          ctx.rotate(-1.0);
          ctx.fillRect(-14, -4, 28, 8);
          ctx.restore();
        } else if (ch === "K") {
          ctx.fillStyle = "#1b1416";
          ctx.fillRect(x + 3, y + 2, TILE_SIZE - 6, TILE_SIZE - 4);
          ctx.fillStyle = "#2c363e";
          ctx.fillRect(x + 7, y + 6, TILE_SIZE - 14, TILE_SIZE - 14);
        } else if (ch === "D") {
          ctx.fillStyle = this.doorUnlocked ? "#163326" : "#381218";
          ctx.fillRect(x + 2, y + 2, TILE_SIZE - 4, TILE_SIZE - 4);
          ctx.strokeStyle = this.doorUnlocked ? "#5ec996" : "#9e1e2c";
          ctx.lineWidth = 2;
          ctx.strokeRect(x + 4, y + 4, TILE_SIZE - 8, TILE_SIZE - 8);
          ctx.fillStyle = this.doorUnlocked ? "#5ec996" : "#9e1e2c";
          ctx.beginPath();
          ctx.arc(x + TILE_SIZE / 2, y + TILE_SIZE / 2, 5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }

  renderDynamic(ctx, time, camera = null) {
    // Flickering blood-red gothic wall braziers
    for (const s of this.sconces) {
      if (camera && !camera.isRectVisible(s.x - 20, s.y - 20, 40, 40, 16)) continue;
      const pulse = 0.72 + Math.sin(time * 8 + s.x) * 0.18;
      ctx.fillStyle = `rgba(170, 20, 34, ${0.42 * pulse})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#e03444";
      ctx.beginPath();
      ctx.arc(s.x, s.y, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ff8f99";
      ctx.beginPath();
      ctx.arc(s.x, s.y, 2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Collectible Items
    for (const item of this.items) {
      if (item.collected) continue;
      if (camera && !camera.isRectVisible(item.x - 14, item.y - 14, 28, 28, 16)) continue;
      const bob = Math.sin(time * 4 + item.col) * 2.5;
      ctx.save();
      ctx.translate(item.x, item.y + bob);

      if (item.id === "battery_cell") {
        ctx.fillStyle = "rgba(240, 207, 101, 0.22)";
        ctx.beginPath();
        ctx.arc(0, 0, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#e0b94b";
        ctx.fillRect(-6, -8, 12, 16);
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(-3, -11, 6, 3);
      } else if (item.id === "rune_tablet") {
        ctx.fillStyle = "#7a8da6";
        ctx.fillRect(-8, -10, 16, 20);
        ctx.strokeStyle = "#8fe3ff";
        ctx.lineWidth = 1.5;
        ctx.strokeRect(-5, -7, 10, 14);
      } else {
        ctx.fillStyle = "#ead9b7";
        ctx.fillRect(-7, -9, 14, 18);
        ctx.fillStyle = "#7a5e42";
        ctx.fillRect(-4, -5, 8, 2);
        ctx.fillRect(-4, -1, 8, 2);
        ctx.fillRect(-4, 3, 6, 2);
      }
      ctx.restore();
    }

    // Lore Notes
    for (const note of this.notes) {
      if (camera && !camera.isRectVisible(note.x - 12, note.y - 12, 24, 24, 16)) continue;
      ctx.save();
      ctx.translate(note.x, note.y);
      ctx.fillStyle = note.read ? "rgba(218, 200, 165, 0.55)" : "#f2e1bc";
      ctx.fillRect(-7, -6, 14, 12);
      ctx.strokeStyle = "#a87938";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(-7, -6, 14, 12);
      ctx.restore();
    }
  }

  render(ctx, time) {
    this.renderStatic(ctx);
    this.renderDynamic(ctx, time);
  }
}
