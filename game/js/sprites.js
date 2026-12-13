/* Cinder Banner Tactics — unit sprites, drawn as vector shapes.
   Every class has a distinct silhouette (kite shield, longbow, pointed
   hat, horse, horned helm...) so the board reads at a glance, with team
   colors carrying allegiance: teal/gold heroes vs crimson/ash enemies. */
(function (CB) {
  'use strict';

  var OUTLINE = 'rgba(16,18,28,0.85)';

  function poly(ctx, pts, fill) {
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (var i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }
  function circ(ctx, x, y, r, fill) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }
  function rect(ctx, x, y, w, h, fill) {
    ctx.fillStyle = fill;
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 1.4;
    ctx.strokeRect(x, y, w, h);
  }
  function limb(ctx, x1, y1, x2, y2, w, color) {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.strokeStyle = color;
    ctx.lineWidth = w;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  function blade(ctx, x, y, angle, len, w) {
    var dx = Math.cos(angle), dy = Math.sin(angle);
    poly(ctx, [[x, y], [x + dx * len - dy * w, y + dy * len + dx * w],
               [x + dx * (len + 7), y + dy * (len + 7)],
               [x + dx * len + dy * w, y + dy * len - dx * w]], '#dfe6ee');
    limb(ctx, x - dy * 6, y + dx * 6, x + dy * 6, y - dx * 6, 3.4, '#8a6a34');
  }
  function bow(ctx, x, y, color, trim) {
    ctx.beginPath();
    ctx.arc(x, y, 19, -1.25, 1.25);
    ctx.strokeStyle = color;
    ctx.lineWidth = 4;
    ctx.stroke();
    var top = [x + 19 * Math.cos(-1.25), y + 19 * Math.sin(-1.25)];
    var bot = [x + 19 * Math.cos(1.25), y + 19 * Math.sin(1.25)];
    limb(ctx, top[0], top[1], bot[0], bot[1], 1.3, '#e8e0cc');
    limb(ctx, x - 6, y, x + 20, y, 2.2, '#c9a86a');
    poly(ctx, [[x + 20, y - 3.4], [x + 27, y], [x + 20, y + 3.4]], trim);
  }
  function axe(ctx, x, y, angle, scale, headColor) {
    var dx = Math.cos(angle), dy = Math.sin(angle);
    limb(ctx, x, y, x + dx * 30 * scale, y + dy * 30 * scale, 4.4 * scale, '#6e4a2c');
    var hx = x + dx * 26 * scale, hy = y + dy * 26 * scale;
    poly(ctx, [[hx, hy], [hx - dy * 13 * scale + dx * 4, hy + dx * 13 * scale + dy * 4],
               [hx - dy * 15 * scale + dx * 13 * scale, hy + dx * 15 * scale + dy * 13 * scale],
               [hx + dx * 10 * scale, hy + dy * 10 * scale]], headColor);
  }
  function head(ctx, skin, y) {
    circ(ctx, 0, y, 8.6, skin);
    circ(ctx, -3, y + 0.5, 1.25, '#1c1c26');
    circ(ctx, 3, y + 0.5, 1.25, '#1c1c26');
  }
  function robe(ctx, main, trim, topY, width) {
    poly(ctx, [[-width * 0.42, topY], [width * 0.42, topY],
               [width * 0.62, 24], [-width * 0.62, 24]], main);
    poly(ctx, [[-width * 0.62, 24], [width * 0.62, 24],
               [width * 0.56, 19], [-width * 0.56, 19]], trim);
  }
  function torso(ctx, main, trim) {
    poly(ctx, [[-11, -14], [11, -14], [9, 8], [-9, 8]], main);
    rect(ctx, -9.5, 4, 19, 4.6, '#4a3421');
    rect(ctx, -3, 4.4, 6, 3.8, trim);
    limb(ctx, -6, 8, -7, 22, 6.4, '#3a3f4d');
    limb(ctx, 6, 8, 7, 22, 6.4, '#3a3f4d');
    rect(ctx, -11.5, 20.5, 9, 4, '#2a2118');
    rect(ctx, 2.5, 20.5, 9, 4, '#2a2118');
  }

  var DRAW = {
    knight: function (ctx, c) {
      torso(ctx, '#9fb2c4', c.trim);
      limb(ctx, 10, -10, 19, -18, 6.4, '#9fb2c4');
      blade(ctx, 19, -18, -0.9, 24, 2.6);
      poly(ctx, [[-19, -13], [-5, -17], [-4, 13], [-15, 21], [-21, 3]], '#c8d2dc'); // kite shield
      poly(ctx, [[-16.5, -9], [-7, -11], [-6.6, 9], [-13, 15], [-18, 1]], c.main);
      rect(ctx, -13.2, -8, 3.6, 16, c.trim);
      rect(ctx, -16.6, -2, 10.4, 3.6, c.trim);
      circ(ctx, 0, -22, 9.4, '#c8d2dc');                       // great helm
      rect(ctx, -6.4, -23.5, 12.8, 3.6, '#23262f');            // visor slit
      poly(ctx, [[-3, -30], [3, -31], [13, -42], [7, -28]], c.main); // plume
    },
    archer: function (ctx, c) {
      torso(ctx, c.main, c.trim);
      limb(ctx, -9, -10, 6, -6, 5.6, c.main);
      limb(ctx, 9, -10, 13, -4, 5.6, c.main);
      bow(ctx, 15, -6, '#7a5230', c.trim);
      head(ctx, c.skin, -22);
      poly(ctx, [[-10, -20], [0, -33], [10, -20], [7, -15], [-7, -15]], c.main); // hood
      rect(ctx, -14, -16, 5, 13, '#6e4a2c');                   // quiver
      limb(ctx, -12.5, -16, -14, -23, 2, '#c9a86a');
      limb(ctx, -10.5, -16, -10, -24, 2, '#c9a86a');
    },
    mage: function (ctx, c) {
      robe(ctx, c.main, c.trim, -13, 30);
      limb(ctx, -8, -10, -15, 2, 5.6, c.main);
      limb(ctx, 8, -10, 15, -14, 5.6, c.main);
      limb(ctx, 16, 16, 17, -30, 4, '#5a3d24');                // staff
      var glow = ctx.createRadialGradient(17, -34, 1, 17, -34, 13);
      glow.addColorStop(0, 'rgba(255,214,140,0.95)');
      glow.addColorStop(0.45, 'rgba(232,135,58,0.75)');
      glow.addColorStop(1, 'rgba(232,135,58,0)');
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(17, -34, 13, 0, Math.PI * 2); ctx.fill();
      circ(ctx, 17, -34, 5.4, '#ffb347');
      head(ctx, c.skin, -21);
      poly(ctx, [[-13, -25], [13, -25], [9, -29], [-9, -29]], '#5d2f7d'); // brim
      poly(ctx, [[-8, -28], [8, -28], [14, -48], [3, -40], [-3, -44]], c.main); // pointed hat
      circ(ctx, 14, -48, 3, c.trim);
      poly(ctx, [[-4, -14], [0, -6], [4, -14], [0, -17]], c.trim); // beard jewel
    },
    cleric: function (ctx, c) {
      robe(ctx, c.main, c.trim, -13, 30);
      limb(ctx, -8, -10, -14, 0, 5.6, c.main);
      limb(ctx, 8, -10, 15, -16, 5.6, c.main);
      limb(ctx, 16, 14, 16, -26, 3.8, '#8a6a34');              // sun staff
      circ(ctx, 16, -31, 7, c.trim);
      for (var i = 0; i < 8; i++) {
        var a = i * Math.PI / 4;
        limb(ctx, 16 + Math.cos(a) * 7.5, -31 + Math.sin(a) * 7.5,
             16 + Math.cos(a) * 11, -31 + Math.sin(a) * 11, 2.2, c.trim);
      }
      circ(ctx, 16, -31, 3.2, '#fff3cf');
      head(ctx, c.skin, -21);
      ctx.beginPath(); ctx.arc(0, -24, 9.2, Math.PI, Math.PI * 2);
      ctx.strokeStyle = c.trim; ctx.lineWidth = 3.4; ctx.stroke(); // circlet
      circ(ctx, 0, -31.5, 2.6, '#e8873a');
      poly(ctx, [[-3.4, -12], [3.4, -12], [1.6, 2], [-1.6, 2]], c.trim); // stole
    },
    rogue: function (ctx, c) {
      poly(ctx, [[-11, -14], [11, -14], [16, 22], [4, 14], [-6, 22]], '#232c38'); // cloak
      torso(ctx, c.main, c.trim);
      limb(ctx, -9, -10, -18, -2, 5.4, c.main);
      limb(ctx, 9, -10, 18, -4, 5.4, c.main);
      blade(ctx, -18, -2, 2.5, 13, 2);
      blade(ctx, 18, -4, 0.5, 13, 2);
      head(ctx, c.skin, -22);
      poly(ctx, [[-10, -19], [0, -34], [10, -19], [8, -13], [-8, -13]], c.main); // hood
      rect(ctx, -8, -20.5, 16, 5.4, '#1d2530');                // mask
      circ(ctx, -3.2, -18.4, 1.5, c.trim);
      circ(ctx, 3.2, -18.4, 1.5, c.trim);
    },
    cavalry: function (ctx, c) {
      limb(ctx, -14, 8, -17, 23, 5.4, '#5a4030');              // horse legs
      limb(ctx, -7, 9, -6, 23, 5.4, '#6e4f38');
      limb(ctx, 10, 9, 12, 23, 5.4, '#5a4030');
      limb(ctx, 16, 8, 19, 23, 5.4, '#6e4f38');
      poly(ctx, [[-19, -2], [13, -5], [19, 3], [13, 11], [-14, 11], [-20, 5]], '#7d5a3d'); // body
      poly(ctx, [[12, -4], [24, -16], [30, -12], [26, -3], [17, 4]], '#8a6847'); // neck+head
      poly(ctx, [[21, -15], [24, -21], [26, -14]], '#5a4030'); // ear
      circ(ctx, 25.5, -11, 1.5, '#1c1c26');
      poly(ctx, [[-19, -2], [-27, 4], [-24, 16], [-17, 8]], '#3d2b1e'); // tail
      poly(ctx, [[-9, -5], [7, -6], [8, 5], [-8, 6]], c.main); // caparison
      rect(ctx, -9, 3, 17, 3, c.trim);
      torso(ctx, c.main, c.trim);                              // rider (legs overlap horse)
      limb(ctx, 9, -11, 17, -14, 5.8, c.main);
      limb(ctx, 17, -14, 34, -26, 3.6, '#8a6a34');             // lance
      poly(ctx, [[34, -26], [41, -30], [37, -21]], '#dfe6ee');
      poly(ctx, [[26, -21], [36, -24], [27, -16]], c.trim);    // pennant
      head(ctx, c.skin, -22);
      ctx.beginPath(); ctx.arc(0, -23, 9.4, Math.PI, Math.PI * 2);
      ctx.fillStyle = '#c8d2dc'; ctx.fill();
      ctx.strokeStyle = OUTLINE; ctx.lineWidth = 1.6; ctx.stroke();
      poly(ctx, [[-1.5, -32], [3, -32], [9, -40], [5, -30]], c.main);
    },
    raider: function (ctx, c) {
      torso(ctx, c.main, c.trim);
      poly(ctx, [[-13, -15], [13, -15], [10, -7], [-10, -7]], '#6e5540'); // fur mantle
      limb(ctx, 10, -10, 18, -16, 6.6, c.skin);
      axe(ctx, 18, -16, -0.7, 0.95, '#b9c4d0');
      limb(ctx, -10, -10, -16, 0, 6.6, c.skin);
      circ(ctx, -17, 2, 7.5, '#7a5230');                       // round shield
      circ(ctx, -17, 2, 2.8, '#b9c4d0');
      head(ctx, c.skin, -22);
      ctx.beginPath(); ctx.arc(0, -23, 9.4, Math.PI, Math.PI * 2);
      ctx.fillStyle = '#5d646e'; ctx.fill();
      ctx.strokeStyle = OUTLINE; ctx.lineWidth = 1.6; ctx.stroke();
      poly(ctx, [[-9, -27], [-17, -33], [-15, -23], [-8, -21]], '#e8e0cc'); // horns
      poly(ctx, [[9, -27], [17, -33], [15, -23], [8, -21]], '#e8e0cc');
    },
    brute: function (ctx, c) {
      ctx.save();
      ctx.scale(1.18, 1.12);
      torso(ctx, c.main, c.trim);
      circ(ctx, -14, -13, 8.5, c.skin);                        // huge shoulders
      circ(ctx, 14, -13, 8.5, c.skin);
      limb(ctx, 15, -12, 24, -20, 8, c.skin);
      axe(ctx, 24, -20, -0.55, 1.25, '#9aa6b4');
      limb(ctx, -15, -12, -21, 2, 8, c.skin);
      rect(ctx, -12, -16, 24, 7, '#4a3421');                   // harness
      circ(ctx, 0, -12.5, 3.4, '#c8d2dc');
      head(ctx, c.skin, -24);
      poly(ctx, [[-9, -28], [9, -28], [7, -33], [-7, -33]], '#2e2a26'); // mohawk band
      poly(ctx, [[-3, -33], [3, -33], [2, -42], [-2, -42]], '#8e3b34');
      ctx.restore();
    },
    darkArcher: function (ctx, c) {
      torso(ctx, c.main, c.trim);
      limb(ctx, -9, -10, 6, -6, 5.6, c.main);
      limb(ctx, 9, -10, 13, -4, 5.6, c.main);
      bow(ctx, 15, -6, '#3d2b33', c.trim);
      head(ctx, c.skin, -22);
      poly(ctx, [[-10, -20], [0, -34], [11, -21], [7, -14], [-7, -14]], c.main);
      poly(ctx, [[-10, -20], [0, -34], [11, -21], [8, -19], [0, -29], [-7, -19]], c.trim);
    },
    warlock: function (ctx, c) {
      robe(ctx, c.main, c.trim, -13, 31);
      limb(ctx, -8, -10, -15, -2, 5.6, c.main);
      limb(ctx, 8, -10, 15, -14, 5.6, c.main);
      limb(ctx, 16, 14, 17, -28, 3.8, '#2e2238');
      var glow = ctx.createRadialGradient(17, -32, 1, 17, -32, 12);
      glow.addColorStop(0, 'rgba(240,180,255,0.95)');
      glow.addColorStop(0.5, 'rgba(160,80,220,0.7)');
      glow.addColorStop(1, 'rgba(160,80,220,0)');
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(17, -32, 12, 0, Math.PI * 2); ctx.fill();
      circ(ctx, 17, -32, 5, '#c77dff');
      head(ctx, c.skin, -21);
      poly(ctx, [[-11, -18], [-4, -30], [0, -24], [4, -30], [11, -18], [7, -13], [-7, -13]], c.main); // horned cowl
      circ(ctx, -3, -20.5, 1.5, '#ff5d7a');
      circ(ctx, 3, -20.5, 1.5, '#ff5d7a');
    },
    cultist: function (ctx, c) {
      robe(ctx, c.main, c.trim, -13, 29);
      limb(ctx, 8, -10, 17, -6, 5.4, c.main);
      blade(ctx, 17, -6, 0.25, 14, 2);
      limb(ctx, -8, -10, -14, 0, 5.4, c.main);
      head(ctx, c.skin, -21);
      poly(ctx, [[-9, -19], [0, -40], [9, -19], [6, -14], [-6, -14]], c.main); // tall hood
      circ(ctx, 0, -9, 3.4, c.trim);                           // amulet
      circ(ctx, 0, -9, 1.5, '#ff5d7a');
    },
    warlord: function (ctx, c) {
      ctx.save();
      ctx.scale(1.22, 1.18);
      poly(ctx, [[-13, -16], [13, -16], [20, 24], [6, 16], [-8, 24]], '#3d1418'); // cape
      torso(ctx, '#4a3438', c.trim);
      poly(ctx, [[-12, -15], [12, -15], [10, -4], [-10, -4]], c.main); // breastplate
      poly(ctx, [[-4, -14], [4, -14], [0, -5]], c.trim);       // ember sigil
      circ(ctx, -14, -14, 8, '#5d646e');                       // pauldrons
      circ(ctx, 14, -14, 8, '#5d646e');
      poly(ctx, [[-19, -19], [-12, -26], [-10, -17]], '#e8873a');
      poly(ctx, [[19, -19], [12, -26], [10, -17]], '#e8873a');
      limb(ctx, 14, -11, 22, -18, 7, '#4a3438');
      blade(ctx, 22, -18, -1.05, 32, 3.6);                     // greatsword
      limb(ctx, -14, -11, -20, 0, 7, '#4a3438');
      head(ctx, c.skin, -24);
      ctx.beginPath(); ctx.arc(0, -25, 10, Math.PI, Math.PI * 2);
      ctx.fillStyle = '#3a3f4d'; ctx.fill();
      ctx.strokeStyle = OUTLINE; ctx.lineWidth = 1.6; ctx.stroke();
      poly(ctx, [[-10, -29], [-20, -38], [-16, -25], [-8, -23]], '#2e2a26'); // crown horns
      poly(ctx, [[10, -29], [20, -38], [16, -25], [8, -23]], '#2e2a26');
      circ(ctx, 0, -33, 3.2, '#ff8c42');                       // ember gem
      circ(ctx, -3.4, -23.5, 1.6, '#ffb347');
      circ(ctx, 3.4, -23.5, 1.6, '#ffb347');
      ctx.restore();
    }
  };

  /* Draw a unit centered at (cx, cy) — cy is the tile center; feet land
     near cy+24. opts: {scale, alpha, gray (already acted), flash}. */
  CB.drawUnitSprite = function (ctx, unit, cx, cy, opts) {
    opts = opts || {};
    var scale = opts.scale || 1;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);
    if (opts.alpha !== undefined) ctx.globalAlpha = opts.alpha;
    /* ground shadow + team ring */
    ctx.beginPath();
    ctx.ellipse(0, 23, 19, 6, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(10,14,20,0.35)';
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(0, 23, 19, 6, 0, 0, Math.PI * 2);
    ctx.strokeStyle = unit.side === 'player' ? 'rgba(64,200,190,0.9)' : 'rgba(232,80,80,0.9)';
    ctx.lineWidth = 2.4;
    ctx.stroke();
    if (unit.facing === 'W') ctx.scale(-1, 1);
    DRAW[unit.classKey](ctx, unit.def.colors);
    if (opts.gray) {
      ctx.globalCompositeOperation = 'saturation';
      ctx.fillStyle = 'rgba(128,128,128,0.55)';
      ctx.fillRect(-34, -52, 68, 78);
      ctx.globalCompositeOperation = 'source-over';
    }
    if (unit.flash > 0) {
      ctx.globalAlpha = Math.min(0.75, unit.flash);
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(0, -8, 20, 30, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
    }
    ctx.restore();
  };

  /* Small class glyph used in the turn-order strip and panels. */
  CB.drawClassGlyph = function (ctx, classKey, cx, cy, scale) {
    var fake = { classKey: classKey, def: CB.CLASSES[classKey],
                 side: CB.CLASSES[classKey].side, facing: 'E', flash: 0 };
    CB.drawUnitSprite(ctx, fake, cx, cy, { scale: scale || 0.62 });
  };
})(window.CB = window.CB || {});
