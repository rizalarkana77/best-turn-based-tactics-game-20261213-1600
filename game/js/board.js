/* Cinder Banner Tactics — board geometry and movement.
   Dijkstra over terrain costs for move ranges and paths, Manhattan
   rings for weapon ranges, and threat maps the AI uses to stay alive. */
(function (CB) {
  'use strict';

  CB.BOARD_W = 12;
  CB.BOARD_H = 9;

  CB.inBoard = function (x, y) {
    return x >= 0 && y >= 0 && x < CB.BOARD_W && y < CB.BOARD_H;
  };

  CB.key = function (x, y) { return x + ',' + y; };
  CB.manhattan = function (ax, ay, bx, by) { return Math.abs(ax - bx) + Math.abs(ay - by); };

  /* Tiles a unit can end its move on, with the cheapest path to each.
     Allies may be passed through but not stopped on; enemies block. */
  CB.movementRange = function (state, unit) {
    var budget = CB.effectiveMove(unit);
    var dist = {}, prev = {}, result = {};
    var startKey = CB.key(unit.x, unit.y);
    dist[startKey] = 0;
    var queue = [{ x: unit.x, y: unit.y, cost: 0 }];
    while (queue.length) {
      var best = 0;
      for (var i = 1; i < queue.length; i++) if (queue[i].cost < queue[best].cost) best = i;
      var cur = queue.splice(best, 1)[0];
      var curKey = CB.key(cur.x, cur.y);
      if (cur.cost > dist[curKey]) continue;
      var dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      for (var d = 0; d < 4; d++) {
        var nx = cur.x + dirs[d][0], ny = cur.y + dirs[d][1];
        if (!CB.inBoard(nx, ny)) continue;
        var terrain = CB.TERRAIN[state.tiles[ny][nx]];
        if (terrain.moveCost >= 99) continue;
        var occupant = CB.unitAt(state, nx, ny);
        if (occupant && occupant.side !== unit.side) continue; // enemies block
        var nextCost = cur.cost + terrain.moveCost;
        if (nextCost > budget) continue;
        var nKey = CB.key(nx, ny);
        if (dist[nKey] === undefined || nextCost < dist[nKey]) {
          dist[nKey] = nextCost;
          prev[nKey] = curKey;
          queue.push({ x: nx, y: ny, cost: nextCost });
        }
      }
    }
    Object.keys(dist).forEach(function (k) {
      var parts = k.split(','), x = +parts[0], y = +parts[1];
      var occupant = CB.unitAt(state, x, y);
      if (occupant && occupant !== unit) return; // cannot stop on anyone
      var path = [], ck = k;
      while (ck) {
        var p = ck.split(',');
        path.unshift({ x: +p[0], y: +p[1] });
        ck = prev[ck];
      }
      result[k] = { x: x, y: y, cost: dist[k], path: path };
    });
    return result;
  };

  /* Every tile within [min, max] Manhattan distance of (x, y). */
  CB.ringTiles = function (x, y, min, max) {
    var out = [];
    for (var ty = y - max; ty <= y + max; ty++) {
      for (var tx = x - max; tx <= x + max; tx++) {
        if (!CB.inBoard(tx, ty)) continue;
        var d = CB.manhattan(x, y, tx, ty);
        if (d >= min && d <= max) out.push({ x: tx, y: ty });
      }
    }
    return out;
  };

  /* Tiles a unit could attack from where it stands (red overlay). */
  CB.attackTilesFrom = function (state, unit, x, y) {
    var terrain = CB.TERRAIN[state.tiles[y][x]];
    var bonus = unit.def.rng[1] > 1 ? terrain.rangeBonus : 0;
    return CB.ringTiles(x, y, unit.def.rng[0], unit.def.rng[1] + bonus);
  };

  /* Union of attack tiles over every reachable move tile: the full
     danger zone shown when inspecting an enemy. */
  CB.threatTiles = function (state, unit) {
    var seen = {}, out = [];
    var moves = CB.movementRange(state, unit);
    Object.keys(moves).forEach(function (k) {
      var m = moves[k];
      CB.attackTilesFrom(state, unit, m.x, m.y).forEach(function (t) {
        var tk = CB.key(t.x, t.y);
        if (!seen[tk]) { seen[tk] = true; out.push(t); }
      });
    });
    return out;
  };

  /* Enemies (or allies, for heals) of `unit` inside a range ring. */
  CB.targetsInRange = function (state, unit, range, wantSide) {
    return CB.livingUnits(state, wantSide).filter(function (other) {
      var d = CB.manhattan(unit.x, unit.y, other.x, other.y);
      return d >= range[0] && d <= range[1];
    });
  };

  /* 3x3 area around a tile, clipped to the board (AoE abilities). */
  CB.areaTiles = function (cx, cy, radius) {
    var out = [];
    for (var y = cy - radius; y <= cy + radius; y++) {
      for (var x = cx - radius; x <= cx + radius; x++) {
        if (CB.inBoard(x, y)) out.push({ x: x, y: y });
      }
    }
    return out;
  };
})(window.CB = window.CB || {});
