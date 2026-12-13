/* Cinder Banner Tactics — board rendering.
   Procedural terrain tiles (pine forests, river, bridge, fort, ruins,
   throne), movement/attack overlays that never hide the board, units
   with HP bars and status icons, particles and floating combat text. */
(function (CB) {
  'use strict';

  CB.LAYOUT = {
    W: 1280, H: 720,
    boardX: 20, boardY: 116, tile: 64,
    panelX: 804, panelW: 456
  };
  var L = CB.LAYOUT;

  CB.tileCenter = function (x, y) {
    return { x: L.boardX + x * L.tile + L.tile / 2, y: L.boardY + y * L.tile + L.tile / 2 };
  };
  CB.pixelToTile = function (px, py) {
    var x = Math.floor((px - L.boardX) / L.tile);
    var y = Math.floor((py - L.boardY) / L.tile);
    return CB.inBoard(x, y) ? { x: x, y: y } : null;
  };

  function hash(x, y, salt) {
    var n = Math.sin(x * 127.1 + y * 311.7 + (salt || 0) * 74.7) * 43758.5453;
    return n - Math.floor(n);
  }

  var GRASS = ['#5d8f4e', '#639657', '#57884a', '#6a9c5c'];

  function tileBase(ctx, x, y, kind, time) {
    var px = L.boardX + x * L.tile, py = L.boardY + y * L.tile, t = L.tile;
    var checker = (x + y) % 2 === 0;
    var fill;
    switch (kind) {
      case 'water': fill = checker ? '#2e6ea8' : '#2a659c'; break;
      case 'bridge': fill = '#2e6ea8'; break;
      case 'road': fill = checker ? '#c2a878' : '#b89e6e'; break;
      case 'fort': fill = checker ? '#8d929e' : '#828893'; break;
      case 'throne': fill = checker ? '#4c3a44' : '#45333d'; break;
      case 'ruin': fill = checker ? '#7d8a72' : '#74826a'; break;
      case 'forest': fill = checker ? '#4a7a44' : '#44703e'; break;
      case 'hill': fill = checker ? '#8fa35c' : '#859a55'; break;
      default: fill = GRASS[Math.floor(hash(x, y) * 4)];
    }
    ctx.fillStyle = fill;
    ctx.fillRect(px, py, t, t);
    /* bevel: light top, dark bottom — gives the board a carved feel */
    ctx.fillStyle = 'rgba(255,255,240,0.13)';
    ctx.fillRect(px, py, t, 3);
    ctx.fillStyle = 'rgba(10,20,10,0.20)';
    ctx.fillRect(px, py + t - 4, t, 4);
    ctx.strokeStyle = 'rgba(24,36,24,0.35)';
    ctx.lineWidth = 1;
    ctx.strokeRect(px + 0.5, py + 0.5, t - 1, t - 1);

    if (kind === 'plain' || kind === 'forest' || kind === 'hill' || kind === 'ruin') {
      ctx.strokeStyle = 'rgba(30,60,30,0.35)';
      ctx.lineWidth = 1.4;
      for (var i = 0; i < 5; i++) {
        var gx = px + 6 + hash(x, y, i + 1) * (t - 12);
        var gy = py + 10 + hash(x, y, i + 9) * (t - 16);
        ctx.beginPath();
        ctx.moveTo(gx, gy);
        ctx.lineTo(gx - 2, gy - 5);
        ctx.moveTo(gx + 3, gy);
        ctx.lineTo(gx + 4, gy - 6);
        ctx.stroke();
      }
    }
    if (kind === 'road') {
      ctx.fillStyle = 'rgba(120,96,60,0.5)';
      for (var s = 0; s < 6; s++) {
        ctx.beginPath();
        ctx.ellipse(px + 8 + hash(x, y, s + 3) * (t - 16),
                    py + 8 + hash(x, y, s + 7) * (t - 16), 4.5, 3, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (kind === 'water' || kind === 'bridge') {
      ctx.strokeStyle = 'rgba(190,225,255,0.55)';
      ctx.lineWidth = 2;
      for (var w = 0; w < 3; w++) {
        var wy = py + 14 + w * 18 + Math.sin(time / 700 + x + w * 2) * 2;
        ctx.beginPath();
        for (var wx = 0; wx <= t; wx += 8) {
          var yy = wy + Math.sin((wx + time / 90 + x * 20) / 9) * 2.2;
          if (wx === 0) ctx.moveTo(px + wx, yy); else ctx.lineTo(px + wx, yy);
        }
        ctx.stroke();
      }
    }
  }

  function pine(ctx, cx, cy, s, dark) {
    ctx.fillStyle = '#5a4030';
    ctx.fillRect(cx - 2 * s, cy + 8 * s, 4 * s, 7 * s);
    var greens = dark ? ['#2c5a34', '#35703f', '#3f8450'] : ['#35703f', '#3f8450', '#4c975e'];
    for (var i = 0; i < 3; i++) {
      var w = (15 - i * 3.6) * s, top = cy - (8 + i * 9) * s, bot = cy + (10 - i * 8) * s;
      ctx.beginPath();
      ctx.moveTo(cx - w, bot);
      ctx.lineTo(cx, top);
      ctx.lineTo(cx + w, bot);
      ctx.closePath();
      ctx.fillStyle = greens[i];
      ctx.fill();
      ctx.strokeStyle = 'rgba(14,34,18,0.6)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
  }

  function tileDecor(ctx, state, x, y, kind, time) {
    var px = L.boardX + x * L.tile, py = L.boardY + y * L.tile, t = L.tile;
    var cx = px + t / 2, cy = py + t / 2;
    if (kind === 'forest') {
      pine(ctx, px + 17, py + 30, 0.95, true);
      pine(ctx, px + 46, py + 24, 0.8, false);
      pine(ctx, px + 33, py + 44, 1.05, false);
    } else if (kind === 'hill') {
      ctx.beginPath();
      ctx.ellipse(cx, cy + 12, 26, 15, 0, Math.PI, Math.PI * 2);
      ctx.fillStyle = '#a8b96e';
      ctx.fill();
      ctx.strokeStyle = 'rgba(70,84,40,0.6)';
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(cx, cy + 4, 17, 10, 0, Math.PI, Math.PI * 2);
      ctx.fillStyle = '#bccb82';
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#8d929e';
      [[-18, 14], [14, 18], [4, 22]].forEach(function (o) {
        ctx.beginPath();
        ctx.ellipse(cx + o[0], cy + o[1], 5, 3.6, 0.4, 0, Math.PI * 2);
        ctx.fill();
      });
      /* elevation chevrons */
      ctx.strokeStyle = 'rgba(255,246,200,0.85)';
      ctx.lineWidth = 2.4;
      [-16, -9].forEach(function (oy) {
        ctx.beginPath();
        ctx.moveTo(cx - 7, cy + oy + 5);
        ctx.lineTo(cx, cy + oy);
        ctx.lineTo(cx + 7, cy + oy + 5);
        ctx.stroke();
      });
    } else if (kind === 'bridge') {
      ctx.fillStyle = '#8a6847';
      ctx.fillRect(px + 4, py, t - 8, t);
      ctx.strokeStyle = 'rgba(60,40,22,0.7)';
      ctx.lineWidth = 1.6;
      for (var i = 0; i <= 4; i++) {
        ctx.beginPath();
        ctx.moveTo(px + 4, py + i * t / 4);
        ctx.lineTo(px + t - 4, py + i * t / 4);
        ctx.stroke();
      }
      ctx.fillStyle = '#6e4f38';
      ctx.fillRect(px + 2, py, 5, t);
      ctx.fillRect(px + t - 7, py, 5, t);
    } else if (kind === 'fort') {
      ctx.fillStyle = '#a7adb8';
      ctx.fillRect(px + 7, py + 12, t - 14, t - 20);
      ctx.strokeStyle = 'rgba(40,44,54,0.65)';
      ctx.lineWidth = 1.6;
      ctx.strokeRect(px + 7, py + 12, t - 14, t - 20);
      ctx.fillStyle = '#8d929e';
      for (var b = 0; b < 4; b++) ctx.fillRect(px + 8 + b * 13, py + 5, 8, 9);
      ctx.strokeRect(px + 8, py + 5, 8, 9);
      /* banner */
      ctx.strokeStyle = '#4a3421';
      ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(cx, py + 6); ctx.lineTo(cx, py + 26); ctx.stroke();
      ctx.fillStyle = '#2e7f9e';
      ctx.beginPath();
      ctx.moveTo(cx, py + 7);
      ctx.lineTo(cx + 15, py + 11 + Math.sin(time / 300 + x) * 1.6);
      ctx.lineTo(cx, py + 16);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#e8c15a';
      ctx.beginPath(); ctx.arc(cx + 5, py + 11.4, 2.4, 0, Math.PI * 2); ctx.fill();
    } else if (kind === 'ruin') {
      [[14, 16, 30], [42, 12, 20], [28, 34, 14]].forEach(function (col) {
        ctx.fillStyle = '#b4b8ae';
        ctx.fillRect(px + col[0], py + 46 - col[2], 9, col[2]);
        ctx.fillStyle = '#9aa091';
        ctx.fillRect(px + col[0] - 2, py + 42 - col[2], 13, 5);
        ctx.strokeStyle = 'rgba(50,54,46,0.6)';
        ctx.lineWidth = 1.2;
        ctx.strokeRect(px + col[0], py + 46 - col[2], 9, col[2]);
      });
      ctx.fillStyle = '#8f9484';
      [[12, 52], [48, 54], [34, 56]].forEach(function (o) {
        ctx.beginPath();
        ctx.ellipse(px + o[0], py + o[1], 6, 3.6, 0.3, 0, Math.PI * 2);
        ctx.fill();
      });
    } else if (kind === 'throne') {
      ctx.fillStyle = '#5d4653';
      ctx.fillRect(px + 10, py + 26, t - 20, t - 32);
      ctx.fillStyle = '#6e5462';
      ctx.fillRect(px + 16, py + 18, t - 32, 12);
      /* throne back with ember gem */
      ctx.fillStyle = '#3a2a34';
      ctx.beginPath();
      ctx.moveTo(cx - 15, py + 30);
      ctx.lineTo(cx - 15, py + 10);
      ctx.lineTo(cx - 6, py + 18);
      ctx.lineTo(cx, py + 4);
      ctx.lineTo(cx + 6, py + 18);
      ctx.lineTo(cx + 15, py + 10);
      ctx.lineTo(cx + 15, py + 30);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#e8873a';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      var flick = 0.75 + Math.sin(time / 140 + x * 3) * 0.25;
      ctx.fillStyle = 'rgba(255,150,60,' + flick + ')';
      ctx.beginPath(); ctx.arc(cx, py + 16, 4, 0, Math.PI * 2); ctx.fill();
      /* braziers */
      [[12, 44], [52, 44]].forEach(function (o) {
        ctx.fillStyle = '#2e2a26';
        ctx.fillRect(px + o[0] - 4, py + o[1], 8, 10);
        ctx.fillStyle = 'rgba(255,140,50,' + flick + ')';
        ctx.beginPath();
        ctx.ellipse(px + o[0], py + o[1] - 4, 4.4, 7 + Math.sin(time / 110 + o[0]) * 1.6, 0, 0, Math.PI * 2);
        ctx.fill();
      });
    }
  }

  function overlayTile(ctx, x, y, fill, stroke) {
    var px = L.boardX + x * L.tile, py = L.boardY + y * L.tile;
    ctx.fillStyle = fill;
    ctx.fillRect(px + 1.5, py + 1.5, L.tile - 3, L.tile - 3);
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1.6;
      ctx.strokeRect(px + 2, py + 2, L.tile - 4, L.tile - 4);
    }
  }

  /* Red attack-range brackets: readable over blue move tiles. */
  function attackBracket(ctx, x, y, alpha) {
    var px = L.boardX + x * L.tile, py = L.boardY + y * L.tile, t = L.tile, c = 13;
    ctx.strokeStyle = 'rgba(255,84,84,' + alpha + ')';
    ctx.lineWidth = 3;
    [[px + 3, py + 3, 1, 1], [px + t - 3, py + 3, -1, 1],
     [px + 3, py + t - 3, 1, -1], [px + t - 3, py + t - 3, -1, -1]].forEach(function (corner) {
      ctx.beginPath();
      ctx.moveTo(corner[0] + corner[2] * c, corner[1]);
      ctx.lineTo(corner[0], corner[1]);
      ctx.lineTo(corner[0], corner[1] + corner[3] * c);
      ctx.stroke();
    });
  }

  CB.drawBoard = function (ctx, state, view, time) {
    var x, y;
    /* board frame + drop shadow */
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.55)';
    ctx.shadowBlur = 22;
    ctx.shadowOffsetY = 8;
    ctx.fillStyle = '#20293a';
    ctx.fillRect(L.boardX - 6, L.boardY - 6, CB.BOARD_W * L.tile + 12, CB.BOARD_H * L.tile + 12);
    ctx.restore();
    ctx.strokeStyle = 'rgba(232,193,90,0.5)';
    ctx.lineWidth = 2;
    ctx.strokeRect(L.boardX - 6, L.boardY - 6, CB.BOARD_W * L.tile + 12, CB.BOARD_H * L.tile + 12);

    for (y = 0; y < CB.BOARD_H; y++) {
      for (x = 0; x < CB.BOARD_W; x++) tileBase(ctx, x, y, state.tiles[y][x], time);
    }
    for (y = 0; y < CB.BOARD_H; y++) {
      for (x = 0; x < CB.BOARD_W; x++) tileDecor(ctx, state, x, y, state.tiles[y][x], time);
    }

    /* threat inspection (enemy danger zone) */
    if (view.threatTiles) {
      view.threatTiles.forEach(function (t) {
        overlayTile(ctx, t.x, t.y, 'rgba(220,60,60,0.20)', null);
      });
    }
    /* movement range */
    if (view.moveTiles) {
      Object.keys(view.moveTiles).forEach(function (k) {
        var m = view.moveTiles[k];
        overlayTile(ctx, m.x, m.y, 'rgba(64,140,255,0.34)', 'rgba(140,195,255,0.75)');
      });
    }
    /* attack range from current / previewed position */
    if (view.attackTiles) {
      view.attackTiles.forEach(function (t) {
        overlayTile(ctx, t.x, t.y, 'rgba(255,70,70,0.16)', null);
        attackBracket(ctx, t.x, t.y, 0.9);
      });
    }
    /* AoE / heal targeting area */
    if (view.areaTiles) {
      view.areaTiles.forEach(function (t) {
        overlayTile(ctx, t.x, t.y, 'rgba(255,150,40,0.38)', 'rgba(255,190,90,0.95)');
      });
    }
    /* path preview */
    if (view.path && view.path.length > 1) {
      ctx.save();
      ctx.strokeStyle = 'rgba(255,240,190,0.95)';
      ctx.lineWidth = 4;
      ctx.setLineDash([2, 9]);
      ctx.lineCap = 'round';
      ctx.beginPath();
      view.path.forEach(function (p, i) {
        var c = CB.tileCenter(p.x, p.y);
        if (i === 0) ctx.moveTo(c.x, c.y); else ctx.lineTo(c.x, c.y);
      });
      ctx.stroke();
      ctx.setLineDash([]);
      var last = view.path[view.path.length - 1];
      var prev = view.path[view.path.length - 2];
      var lc = CB.tileCenter(last.x, last.y);
      var ang = Math.atan2(last.y - prev.y, last.x - prev.x);
      ctx.fillStyle = '#fff0be';
      ctx.beginPath();
      ctx.moveTo(lc.x + Math.cos(ang) * 13, lc.y + Math.sin(ang) * 13);
      ctx.lineTo(lc.x + Math.cos(ang + 2.5) * 10, lc.y + Math.sin(ang + 2.5) * 10);
      ctx.lineTo(lc.x + Math.cos(ang - 2.5) * 10, lc.y + Math.sin(ang - 2.5) * 10);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    /* target markers on units that can be struck right now */
    if (view.targetUnits) {
      view.targetUnits.forEach(function (u) {
        var c = CB.tileCenter(u.x, u.y);
        var pulse = 1 + Math.sin(time / 180) * 0.08;
        ctx.strokeStyle = u.side === 'enemy' ? '#ff5d5d' : '#7ee8a2';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.ellipse(c.x, c.y + 4, 27 * pulse, 30 * pulse, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = u.side === 'enemy' ? '#ff5d5d' : '#7ee8a2';
        ctx.beginPath();
        ctx.moveTo(c.x - 8, c.y - 46);
        ctx.lineTo(c.x + 8, c.y - 46);
        ctx.lineTo(c.x, c.y - 36);
        ctx.closePath();
        ctx.fill();
      });
    }
    /* keyboard / hover cursor */
    if (view.cursor) {
      var px = L.boardX + view.cursor.x * L.tile, py = L.boardY + view.cursor.y * L.tile;
      ctx.strokeStyle = '#ffe9a8';
      ctx.lineWidth = 3;
      ctx.strokeRect(px + 2.5, py + 2.5, L.tile - 5, L.tile - 5);
      ctx.strokeStyle = 'rgba(20,24,34,0.8)';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(px + 5.5, py + 5.5, L.tile - 11, L.tile - 11);
    }

    /* units, back row first so overlap looks right */
    var units = state.units.filter(function (u) { return u.alive; })
      .sort(function (a, b) { return a.py - b.py; });
    units.forEach(function (u) {
      var cx = L.boardX + u.px * L.tile + L.tile / 2;
      var cy = L.boardY + u.py * L.tile + L.tile / 2;
      var bob = state.sceneMode ? 0 : Math.sin(time / 480 + u.bobSeed * 9) * 1.4;
      var isActive = state.activeUnit === u;
      if (isActive) {
        ctx.save();
        ctx.strokeStyle = 'rgba(255,220,110,0.95)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(cx, cy + 23, 24 + Math.sin(time / 200) * 2, 8, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      CB.drawUnitSprite(ctx, u, cx, cy + bob, { gray: u.acted && !isActive });
      drawUnitHud(ctx, u, cx, cy + bob);
    });

    drawFx(ctx, state, time);
  };

  function drawUnitHud(ctx, unit, cx, cy) {
    var w = 46, x = cx - w / 2, y = cy - 52;
    if (unit.def.boss) { w = 58; x = cx - w / 2; y = cy - 62; }
    ctx.fillStyle = 'rgba(12,16,24,0.78)';
    ctx.fillRect(x - 1.5, y - 1.5, w + 3, 9);
    var frac = Math.max(0, unit.hp / unit.maxHp);
    ctx.fillStyle = frac > 0.5 ? '#58c96b' : (frac > 0.25 ? '#e8b93e' : '#e84a4a');
    ctx.fillRect(x, y, w * frac, 6);
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x, y, w, 6);
    ctx.font = 'bold 10px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = 'rgba(0,0,0,0.9)';
    ctx.shadowBlur = 3;
    ctx.fillText(unit.hp + '/' + unit.maxHp, cx, y + 5.4);
    ctx.shadowBlur = 0;
    /* status icons */
    var statuses = CB.statusList(unit);
    statuses.forEach(function (key, i) {
      var sx = cx + w / 2 + 9, sy = y + 3 + i * 15;
      ctx.beginPath();
      ctx.arc(sx, sy, 7, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(14,18,28,0.88)';
      ctx.fill();
      ctx.strokeStyle = CB.STATUSES[key].color;
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.font = 'bold 10px Georgia, serif';
      ctx.fillStyle = CB.STATUSES[key].color;
      ctx.fillText(CB.STATUSES[key].icon, sx, sy + 3.6);
    });
    if (unit.def.boss) {
      ctx.font = 'bold 11px Georgia, serif';
      ctx.fillStyle = '#ffb347';
      ctx.shadowColor = 'rgba(0,0,0,0.9)';
      ctx.shadowBlur = 4;
      ctx.fillText('★ WARLORD VEX ★', cx, y - 6);
      ctx.shadowBlur = 0;
    }
  }

  function drawFx(ctx, state, time) {
    (state.particles || []).forEach(function (p) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
    (state.floaters || []).forEach(function (f) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, f.life));
      ctx.font = 'bold ' + (f.big ? 25 : 19) + 'px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 4.5;
      ctx.strokeStyle = 'rgba(10,12,20,0.92)';
      ctx.strokeText(f.text, f.x, f.y);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
      ctx.restore();
    });
  }

  CB.spawnFloater = function (state, unit, text, color, big) {
    var c = CB.tileCenter(unit.x, unit.y);
    state.floaters.push({ x: c.x, y: c.y - 58, text: text, color: color || '#ffffff',
                          life: 1.6, big: !!big });
  };

  CB.spawnParticles = function (state, x, y, color, count, speed) {
    var c = CB.tileCenter(x, y);
    for (var i = 0; i < count; i++) {
      var ang = Math.random() * Math.PI * 2;
      var sp = (0.4 + Math.random()) * (speed || 60);
      state.particles.push({
        x: c.x, y: c.y - 10, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp - 46,
        r: 2 + Math.random() * 3.4, color: color, life: 0.7 + Math.random() * 0.6
      });
    }
  };

  CB.updateFx = function (state, dt) {
    state.floaters = (state.floaters || []).filter(function (f) {
      f.y -= dt * 34;
      f.life -= dt * 0.75;
      return f.life > 0;
    });
    state.particles = (state.particles || []).filter(function (p) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 190 * dt;
      p.life -= dt;
      return p.life > 0;
    });
    state.units.forEach(function (u) { if (u.flash > 0) u.flash -= dt * 2.4; });
  };
})(window.CB = window.CB || {});
