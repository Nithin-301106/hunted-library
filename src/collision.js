(function (global) {
  'use strict';

  const TILE_SIZE = 32;

  // Tile IDs:
  // 0: wood floor, 1: carpet, 2: stone floor, 3: lab tile, 4: wall,
  // 5: bookshelf, 6: hiding shelf (passable/hiding), 7: cupboard (hiding),
  // 8: locked door (solid until opened), 9: open door (walkable),
  // 10: desk/table (solid), 11: floor trap (walkable), 12: exit door,
  // 13: secret bookshelf (solid until opened), 14: timed door (solid when closed)
  const SOLID_BASE_TILES = new Set([4, 5, 7, 10]);

  function isTileSolid(level, tx, ty, worldState) {
    if (ty < 0 || ty >= level.height || tx < 0 || tx >= level.width) return true;
    const tile = level.grid[ty][tx];
    if (SOLID_BASE_TILES.has(tile)) return true;

    const key = tx + ',' + ty;
    if (tile === 8 || tile === 12 || tile === 13 || tile === 14) {
      if (worldState && worldState.openTiles && worldState.openTiles[key]) {
        return false;
      }
      return true;
    }
    return false;
  }

  function isGhostBlocked(level, tx, ty, worldState) {
    if (ty < 0 || ty >= level.height || tx < 0 || tx >= level.width) return true;
    const tile = level.grid[ty][tx];
    if (tile === 4 || tile === 5 || tile === 7 || tile === 10) return true;
    const key = tx + ',' + ty;
    if (tile === 13 && !(worldState && worldState.openTiles && worldState.openTiles[key])) return true;
    if (tile === 14 && !(worldState && worldState.openTiles && worldState.openTiles[key])) return true;
    return false;
  }

  function circleIntersectsTile(cx, cy, r, tx, ty) {
    const rx = tx * TILE_SIZE;
    const ry = ty * TILE_SIZE;
    const nearX = Math.max(rx, Math.min(cx, rx + TILE_SIZE));
    const nearY = Math.max(ry, Math.min(cy, ry + TILE_SIZE));
    const dx = cx - nearX;
    const dy = cy - nearY;
    return (dx * dx + dy * dy) < (r * r);
  }

  function collidesAt(cx, cy, radius, level, worldState, isGhost) {
    const minTx = Math.floor((cx - radius) / TILE_SIZE);
    const maxTx = Math.floor((cx + radius) / TILE_SIZE);
    const minTy = Math.floor((cy - radius) / TILE_SIZE);
    const maxTy = Math.floor((cy + radius) / TILE_SIZE);

    for (let ty = minTy; ty <= maxTy; ty++) {
      for (let tx = minTx; tx <= maxTx; tx++) {
        const solid = isGhost ? isGhostBlocked(level, tx, ty, worldState) : isTileSolid(level, tx, ty, worldState);
        if (solid && circleIntersectsTile(cx, cy, radius, tx, ty)) {
          return true;
        }
      }
    }
    return false;
  }

  function moveEntity(entity, dx, dy, level, worldState, isGhost) {
    const r = entity.radius || 10;
    if (dx !== 0) {
      const nx = entity.x + dx;
      if (!collidesAt(nx, entity.y, r, level, worldState, isGhost)) {
        entity.x = nx;
      }
    }
    if (dy !== 0) {
      const ny = entity.y + dy;
      if (!collidesAt(entity.x, ny, r, level, worldState, isGhost)) {
        entity.y = ny;
      }
    }
  }

  function hasLineOfSight(x1, y1, x2, y2, level, worldState) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const dist = Math.hypot(dx, dy);
    const steps = Math.max(1, Math.ceil(dist / 10));
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const px = x1 + dx * t;
      const py = y1 + dy * t;
      const tx = Math.floor(px / TILE_SIZE);
      const ty = Math.floor(py / TILE_SIZE);
      if (isTileSolid(level, tx, ty, worldState)) return false;
    }
    return true;
  }

  function findNextStepBFS(sx, sy, gx, gy, level, worldState, maxVisited) {
    const startTx = Math.floor(sx / TILE_SIZE);
    const startTy = Math.floor(sy / TILE_SIZE);
    const goalTx = Math.floor(gx / TILE_SIZE);
    const goalTy = Math.floor(gy / TILE_SIZE);

    if (startTx === goalTx && startTy === goalTy) {
      return { x: gx, y: gy };
    }

    const w = level.width;
    const h = level.height;
    const queue = [[startTx, startTy]];
    const parent = new Int32Array(w * h).fill(-1);
    const visited = new Uint8Array(w * h);
    const startIdx = startTy * w + startTx;
    visited[startIdx] = 1;

    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    let found = false;
    let head = 0;
    const cap = maxVisited || 420;

    while (head < queue.length && head < cap) {
      const cur = queue[head++];
      const cx = cur[0];
      const cy = cur[1];
      if (cx === goalTx && cy === goalTy) {
        found = true;
        break;
      }
      const cIdx = cy * w + cx;
      for (let i = 0; i < 4; i++) {
        const nx = cx + dirs[i][0];
        const ny = cy + dirs[i][1];
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        const nIdx = ny * w + nx;
        if (visited[nIdx]) continue;
        if (isGhostBlocked(level, nx, ny, worldState)) continue;
        visited[nIdx] = 1;
        parent[nIdx] = cIdx;
        queue.push([nx, ny]);
      }
    }

    if (!found) return null;

    let stepIdx = goalTy * w + goalTx;
    let prev = parent[stepIdx];
    while (prev !== -1 && prev !== startIdx) {
      stepIdx = prev;
      prev = parent[stepIdx];
    }
    const nextTx = stepIdx % w;
    const nextTy = Math.floor(stepIdx / w);
    return {
      x: nextTx * TILE_SIZE + TILE_SIZE / 2,
      y: nextTy * TILE_SIZE + TILE_SIZE / 2
    };
  }

  global.HL = global.HL || {};
  global.HL.Collision = {
    TILE_SIZE,
    isTileSolid,
    isGhostBlocked,
    moveEntity,
    hasLineOfSight,
    findNextStepBFS
  };
})(window);
