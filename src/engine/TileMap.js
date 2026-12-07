export const DEFAULT_TILE_SIZE = 48;

/**
 * Tile metadata registry defining categories, hitboxes, opacity, and tileset indices.
 */
export const TILE_REGISTRY = {
  ".": { category: "floor", solid: false, opaque: false, tileIndex: 0 },
  C: { category: "floor", solid: false, opaque: false, tileIndex: 1, noiseMultiplier: 0.72 },
  L: { category: "floor", solid: false, opaque: false, tileIndex: 0, emitsLight: true },
  H: { category: "stealth", solid: false, opaque: false, tileIndex: 7, hidingSpot: true },
  "#": { category: "wall", solid: true, opaque: true, tileIndex: 2, hitbox: { padX: 0, padY: 0 } },
  B: { category: "bookshelf", solid: true, opaque: true, tileIndex: 3, hitbox: { padX: 1, padY: 1 }, interactive: true },
  T: { category: "furniture", solid: true, opaque: false, tileIndex: 4, hitbox: { padX: 4, padY: 5 } },
  X: { category: "obstacle", solid: true, opaque: false, tileIndex: 5, hitbox: { padX: 6, padY: 6 } },
  K: { category: "furniture", solid: true, opaque: true, tileIndex: 6, hitbox: { padX: 3, padY: 3 } },
  U: { category: "cupboard", solid: true, opaque: true, tileIndex: 12, hitbox: { padX: 3, padY: 3 }, interactive: true },
  O: {
    category: "locker",
    solid: true,
    opaque: true,
    tileIndex: 13,
    hitbox: { padX: 3, padY: 3 },
    hidingSpot: true,
    interactive: true
  },
  d: {
    category: "interior_door",
    solidWhenClosed: true,
    opaqueWhenClosed: true,
    tileIndexClosed: 10,
    tileIndexOpen: 11,
    hitbox: { padX: 0, padY: 0 },
    interactive: true
  },
  S: {
    category: "secret_passage",
    solidWhenClosed: true,
    opaqueWhenClosed: true,
    tileIndexClosed: 14,
    tileIndexOpen: 0,
    hitbox: { padX: 1, padY: 1 },
    interactive: true
  },
  D: {
    category: "door",
    solidWhenLocked: true,
    opaqueWhenLocked: true,
    tileIndexLocked: 8,
    tileIndexOpen: 9,
    hitbox: { padX: 0, padY: 0 }
  }
};

/**
 * Reusable tile-based map engine supporting validation, external JSON map loading,
 * per-tile hitboxes, sub-stepped sliding collision, and DDA grid raycasting.
 */
export class TileMap {
  constructor(tileSize = DEFAULT_TILE_SIZE) {
    this.tileSize = tileSize;
    this.grid = [];
    this.rows = 0;
    this.cols = 0;
    this.doorUnlocked = false;
    this.openTiles = new Set();
    this.sconces = [];
    this.alcoves = [];
    this.doors = [];
    this.lockers = [];
  }

  static validateDefinition(def) {
    if (!def || !Array.isArray(def.map) || def.map.length === 0) {
      throw new Error("Invalid map definition: missing non-empty 'map' array.");
    }
    const width = def.map[0].length;
    if (width === 0) {
      throw new Error("Invalid map definition: empty first row.");
    }
    for (let r = 0; r < def.map.length; r++) {
      const row = def.map[r];
      if (typeof row !== "string" || row.length !== width) {
        throw new Error(`Invalid map row ${r}: expected length ${width}.`);
      }
      for (let c = 0; c < row.length; c++) {
        if (!TILE_REGISTRY[row[c]]) {
          throw new Error(`Unknown tile symbol '${row[c]}' at (${c}, ${r}).`);
        }
      }
    }
    if (def.playerSpawn) {
      const ch = def.map[def.playerSpawn.row]?.[def.playerSpawn.col];
      const meta = TILE_REGISTRY[ch];
      if (!meta || meta.solid || meta.solidWhenLocked) {
        throw new Error(`Player spawn (${def.playerSpawn.col}, ${def.playerSpawn.row}) is not walkable.`);
      }
    }
    return true;
  }

  static async loadFromJSON(url, assetLoader = null, tileSize = DEFAULT_TILE_SIZE) {
    let def = null;
    if (assetLoader) {
      def = await assetLoader.loadJSON(`map_${url}`, url);
    } else {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`Failed to fetch map JSON: ${url}`);
      def = await res.json();
    }
    if (!def) throw new Error(`Could not load map definition from ${url}`);
    TileMap.validateDefinition(def);
    const map = new TileMap(def.tileSize || tileSize);
    map.load(def.map);
    return { map, def };
  }

  load(mapRows, doorUnlocked = false, openTileKeys = []) {
    TileMap.validateDefinition({ map: mapRows });
    this.grid = mapRows.map((row) => row.split(""));
    this.rows = this.grid.length;
    this.cols = this.grid[0].length;
    this.doorUnlocked = Boolean(doorUnlocked);
    this.openTiles = new Set(openTileKeys || []);

    this.sconces = [];
    this.alcoves = [];
    this.doors = [];
    this.lockers = [];

    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        const ch = this.grid[r][c];
        const center = this.tileToWorld(c, r);
        if (ch === "L") this.sconces.push(center);
        if (ch === "H") this.alcoves.push({ col: c, row: r, ...center });
        if (ch === "D") this.doors.push({ col: c, row: r, ...center });
        if (ch === "O") this.lockers.push({ col: c, row: r, ...center });
      }
    }
  }

  isTileOpen(col, row) {
    return this.openTiles.has(`${col},${row}`);
  }

  setTileOpen(col, row, open) {
    const key = `${col},${row}`;
    if (open) {
      this.openTiles.add(key);
    } else {
      this.openTiles.delete(key);
    }
  }

  toggleTileOpen(col, row) {
    const next = !this.isTileOpen(col, row);
    this.setTileOpen(col, row, next);
    return next;
  }

  getWorldWidth() {
    return this.cols * this.tileSize;
  }

  getWorldHeight() {
    return this.rows * this.tileSize;
  }

  tileToWorld(col, row) {
    return {
      x: col * this.tileSize + this.tileSize / 2,
      y: row * this.tileSize + this.tileSize / 2
    };
  }

  worldToTile(x, y) {
    return {
      col: Math.floor(x / this.tileSize),
      row: Math.floor(y / this.tileSize)
    };
  }

  getTile(col, row) {
    if (row < 0 || row >= this.rows || col < 0 || col >= this.cols) return "#";
    return this.grid[row][col];
  }

  getTileMeta(col, row) {
    return TILE_REGISTRY[this.getTile(col, row)] || TILE_REGISTRY["#"];
  }

  isSolid(col, row) {
    const meta = this.getTileMeta(col, row);
    if (meta.solid) return true;
    if (meta.solidWhenLocked && !this.doorUnlocked) return true;
    if (meta.solidWhenClosed && !this.isTileOpen(col, row)) return true;
    return false;
  }

  isOpaque(col, row) {
    const meta = this.getTileMeta(col, row);
    if (meta.opaque) return true;
    if (meta.opaqueWhenLocked && !this.doorUnlocked) return true;
    if (meta.opaqueWhenClosed && !this.isTileOpen(col, row)) return true;
    return false;
  }

  getTileBounds(col, row) {
    const meta = this.getTileMeta(col, row);
    const padX = meta.hitbox?.padX ?? 0;
    const padY = meta.hitbox?.padY ?? 0;
    const left = col * this.tileSize + padX;
    const top = row * this.tileSize + padY;
    return {
      left,
      top,
      right: (col + 1) * this.tileSize - padX,
      bottom: (row + 1) * this.tileSize - padY
    };
  }

  checkRectCollision(x, y, width, height) {
    const minCol = Math.floor(x / this.tileSize);
    const maxCol = Math.floor((x + width - 0.001) / this.tileSize);
    const minRow = Math.floor(y / this.tileSize);
    const maxRow = Math.floor((y + height - 0.001) / this.tileSize);

    for (let r = minRow; r <= maxRow; r++) {
      for (let c = minCol; c <= maxCol; c++) {
        if (!this.isSolid(c, r)) continue;
        const b = this.getTileBounds(c, r);
        if (x < b.right && x + width > b.left && y < b.bottom && y + height > b.top) {
          return true;
        }
      }
    }
    return false;
  }

  resolveCircleCollision(x, y, radius) {
    const worldW = this.getWorldWidth();
    const worldH = this.getWorldHeight();
    let rx = Math.max(radius, Math.min(x, worldW - radius));
    let ry = Math.max(radius, Math.min(y, worldH - radius));

    for (let pass = 0; pass < 2; pass++) {
      const minCol = Math.floor((rx - radius) / this.tileSize) - 1;
      const maxCol = Math.floor((rx + radius) / this.tileSize) + 1;
      const minRow = Math.floor((ry - radius) / this.tileSize) - 1;
      const maxRow = Math.floor((ry + radius) / this.tileSize) + 1;

      for (let r = minRow; r <= maxRow; r++) {
        for (let c = minCol; c <= maxCol; c++) {
          if (!this.isSolid(c, r)) continue;
          const b = this.getTileBounds(c, r);
          const closestX = Math.max(b.left, Math.min(rx, b.right));
          const closestY = Math.max(b.top, Math.min(ry, b.bottom));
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
              rx += radius;
            }
          }
        }
      }
    }

    rx = Math.max(radius, Math.min(rx, worldW - radius));
    ry = Math.max(radius, Math.min(ry, worldH - radius));
    return { x: rx, y: ry };
  }

  moveCircle(x, y, dx, dy, radius) {
    // Sub-stepped axis-separated sweep prevents tunneling and enables smooth wall sliding
    const maxStep = Math.max(4, radius * 0.5);
    const totalDelta = Math.max(Math.abs(dx), Math.abs(dy));
    const subSteps = Math.max(1, Math.ceil(totalDelta / maxStep));
    const sx = dx / subSteps;
    const sy = dy / subSteps;

    let cx = x;
    let cy = y;
    let blockedX = false;
    let blockedY = false;

    for (let i = 0; i < subSteps; i++) {
      const stepX = this.resolveCircleCollision(cx + sx, cy, radius);
      if (Math.abs(stepX.x - (cx + sx)) > 0.01) blockedX = true;
      cx = stepX.x;
      cy = stepX.y;

      const stepY = this.resolveCircleCollision(cx, cy + sy, radius);
      if (Math.abs(stepY.y - (cy + sy)) > 0.01) blockedY = true;
      cx = stepY.x;
      cy = stepY.y;
    }

    return { x: cx, y: cy, blockedX, blockedY };
  }

  hasLineOfSight(x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const dist = Math.hypot(dx, dy);
    if (dist < 1) return true;
    const angle = Math.atan2(dy, dx);
    const hit = this.raycast(x1, y1, angle, dist);
    return hit.dist >= dist - 2;
  }

  raycast(x1, y1, angle, maxDist) {
    // Exact DDA grid traversal for crisp wall/bookshelf shadow edges
    const dirX = Math.cos(angle);
    const dirY = Math.sin(angle);
    const ts = this.tileSize;

    let col = Math.floor(x1 / ts);
    let row = Math.floor(y1 / ts);

    const deltaDistX = Math.abs(dirX) < 1e-6 ? 1e9 : Math.abs(ts / dirX);
    const deltaDistY = Math.abs(dirY) < 1e-6 ? 1e9 : Math.abs(ts / dirY);

    let stepX = 0;
    let sideDistX = 0;
    if (dirX < 0) {
      stepX = -1;
      sideDistX = ((x1 - col * ts) / ts) * deltaDistX;
    } else {
      stepX = 1;
      sideDistX = (((col + 1) * ts - x1) / ts) * deltaDistX;
    }

    let stepY = 0;
    let sideDistY = 0;
    if (dirY < 0) {
      stepY = -1;
      sideDistY = ((y1 - row * ts) / ts) * deltaDistY;
    } else {
      stepY = 1;
      sideDistY = (((row + 1) * ts - y1) / ts) * deltaDistY;
    }

    let dist = 0;
    const maxSteps = Math.ceil(maxDist / ts) * 2 + 4;

    for (let i = 0; i < maxSteps; i++) {
      if (sideDistX < sideDistY) {
        dist = sideDistX;
        sideDistX += deltaDistX;
        col += stepX;
      } else {
        dist = sideDistY;
        sideDistY += deltaDistY;
        row += stepY;
      }

      if (dist >= maxDist) {
        return {
          x: x1 + dirX * maxDist,
          y: y1 + dirY * maxDist,
          dist: maxDist,
          hit: false
        };
      }

      if (this.isOpaque(col, row)) {
        return {
          x: x1 + dirX * dist,
          y: y1 + dirY * dist,
          dist,
          hit: true
        };
      }
    }

    return {
      x: x1 + dirX * maxDist,
      y: y1 + dirY * maxDist,
      dist: maxDist,
      hit: false
    };
  }
}
