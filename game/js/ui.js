/* Cinder Banner Tactics — HUD and panels.
   Top bar, initiative turn-order strip, right-hand command panel
   (objective, unit card, damage forecast, action buttons, terrain
   readout, battle log) and the menu / help / victory overlays.
   Buttons register hit-rects in CB.uiButtons for input.js. */
(function (CB) {
  'use strict';

  var L = CB.LAYOUT;
  CB.uiButtons = [];

  var INK = '#141a28', PANEL = '#1d2638', PANEL2 = '#243048';
  var GOLD = '#e8c15a', PARCH = '#f0e2c4', MUTED = '#a9b4c8';
  var TEAL = '#40c8be', RED = '#ff6b6b', GREEN = '#7ee8a2';

  function panel(ctx, x, y, w, h, title) {
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.45)';
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 4;
    ctx.fillStyle = PANEL;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 10);
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = 'rgba(232,193,90,0.38)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 10);
    ctx.stroke();
    if (title) {
      ctx.font = 'bold 13px Georgia, serif';
      ctx.textAlign = 'left';
      ctx.fillStyle = GOLD;
      ctx.fillText(title, x + 14, y + 20);
      ctx.strokeStyle = 'rgba(232,193,90,0.25)';
      ctx.beginPath();
      ctx.moveTo(x + 14, y + 27);
      ctx.lineTo(x + w - 14, y + 27);
      ctx.stroke();
    }
  }

  function text(ctx, str, x, y, font, color, align) {
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.textAlign = align || 'left';
    ctx.fillText(str, x, y);
  }

  function wrap(ctx, str, x, y, maxWidth, lineHeight, font, color) {
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.textAlign = 'left';
    var words = str.split(' '), line = '', yy = y;
    words.forEach(function (word) {
      var trial = line ? line + ' ' + word : word;
      if (ctx.measureText(trial).width > maxWidth && line) {
        ctx.fillText(line, x, yy);
        line = word;
        yy += lineHeight;
      } else line = trial;
    });
    if (line) ctx.fillText(line, x, yy);
    return yy + lineHeight;
  }

  CB.drawButton = function (ctx, id, x, y, w, h, label, opts) {
    opts = opts || {};
    var enabled = opts.enabled !== false;
    var hover = CB.hoverButton === id && enabled;
    ctx.save();
    ctx.fillStyle = !enabled ? '#2a3142' : (opts.primary ? (hover ? '#c96a2e' : '#a85524')
                                                        : (hover ? '#31415f' : PANEL2));
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 8);
    ctx.fill();
    ctx.strokeStyle = opts.primary ? GOLD : 'rgba(169,180,200,0.45)';
    ctx.lineWidth = opts.primary ? 1.8 : 1.2;
    ctx.stroke();
    ctx.font = 'bold ' + (opts.fontSize || 15) + 'px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = enabled ? (opts.primary ? '#fff3cf' : PARCH) : '#6b768c';
    ctx.fillText(label, x + w / 2, y + h / 2 + 5.5);
    if (opts.hotkey) {
      ctx.font = 'bold 11px Georgia, serif';
      ctx.textAlign = 'left';
      ctx.fillStyle = enabled ? GOLD : '#6b768c';
      ctx.fillText('[' + opts.hotkey + ']', x + 8, y + h / 2 + 4);
    }
    ctx.restore();
    if (enabled) CB.uiButtons.push({ id: id, x: x, y: y, w: w, h: h });
  };

  CB.drawTopBar = function (ctx, state) {
    ctx.fillStyle = INK;
    ctx.fillRect(0, 0, L.W, 54);
    ctx.fillStyle = 'rgba(232,135,58,0.9)';
    ctx.fillRect(0, 52, L.W, 2);
    text(ctx, '⚔ CINDER BANNER TACTICS', 20, 35, 'bold 23px Georgia, serif', GOLD);
    if (state.screen === 'battle' || state.screen === 'victory' || state.screen === 'defeat') {
      text(ctx, state.stage.title, 452, 35, 'bold 18px Georgia, serif', PARCH);
      var enemies = CB.livingUnits(state, 'enemy').length;
      var heroes = CB.livingUnits(state, 'player').length;
      text(ctx, 'Round ' + state.round + '   ·   Heroes ' + heroes + '   ·   Enemies ' + enemies,
           700, 35, 'bold 16px Georgia, serif', MUTED);
    }
    CB.drawButton(ctx, 'help', 1046, 10, 66, 34, 'Help', { fontSize: 14 });
    CB.drawButton(ctx, 'mute', 1120, 10, 66, 34, CB.muted ? 'Muted' : 'Sound', { fontSize: 14 });
    CB.drawButton(ctx, 'menu', 1194, 10, 66, 34, 'Menu', { fontSize: 14 });
  };

  /* Initiative strip: every living unit in acting order. */
  CB.drawTurnOrder = function (ctx, state) {
    ctx.fillStyle = '#182034';
    ctx.fillRect(0, 54, L.W, 54);
    text(ctx, 'TURN', 16, 76, 'bold 12px Georgia, serif', GOLD);
    text(ctx, 'ORDER', 16, 92, 'bold 12px Georgia, serif', GOLD);
    var queue = state.queue || [];
    var chipW = Math.min(96, (L.W - 84) / Math.max(1, queue.length));
    queue.forEach(function (unit, i) {
      var x = 72 + i * chipW, y = 59, w = chipW - 5, h = 44;
      var isActive = state.activeUnit === unit;
      ctx.save();
      ctx.globalAlpha = unit.alive ? (unit.acted && !isActive ? 0.42 : 1) : 0.18;
      ctx.fillStyle = isActive ? '#5a4318' : (unit.side === 'player' ? '#1e3a44' : '#44222a');
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, 7);
      ctx.fill();
      ctx.strokeStyle = isActive ? GOLD : (unit.side === 'player' ? TEAL : RED);
      ctx.lineWidth = isActive ? 2.6 : 1.3;
      ctx.stroke();
      CB.drawClassGlyph(ctx, unit.classKey, x + 21, y + 27, 0.52);
      text(ctx, unit.name.split(' ').pop(), x + 40, y + 19, 'bold 11.5px Georgia, serif', PARCH);
      text(ctx, unit.def.name, x + 40, y + 33, '10.5px Georgia, serif', MUTED);
      /* mini HP */
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.fillRect(x + 40, y + 37, w - 47, 4);
      ctx.fillStyle = unit.hp / unit.maxHp > 0.35 ? '#58c96b' : '#e84a4a';
      ctx.fillRect(x + 40, y + 37, (w - 47) * Math.max(0, unit.hp / unit.maxHp), 4);
      if (isActive) text(ctx, '▼', x + w / 2, y - 1, 'bold 12px Georgia, serif', GOLD, 'center');
      ctx.restore();
    });
  };

  function statBox(ctx, x, y, label, value, color) {
    ctx.fillStyle = 'rgba(10,14,22,0.55)';
    ctx.beginPath();
    ctx.roundRect(x, y, 62, 40, 6);
    ctx.fill();
    text(ctx, label, x + 31, y + 15, 'bold 10px Georgia, serif', MUTED, 'center');
    text(ctx, String(value), x + 31, y + 33, 'bold 17px Georgia, serif', color || PARCH, 'center');
  }

  function drawUnitCard(ctx, state, unit, x, y, w) {
    panel(ctx, x, y, w, 158, unit.side === 'player' ? 'HERO' : 'ENEMY');
    CB.drawClassGlyph(ctx, unit.classKey, x + 44, y + 78, 1.0);
    var sideColor = unit.side === 'player' ? TEAL : RED;
    text(ctx, unit.name, x + 102, y + 52, 'bold 21px Georgia, serif', PARCH);
    text(ctx, unit.def.name + '  ·  Lv ' + unit.level + '  ·  ' + unit.def.weapon,
         x + 102, y + 72, '13.5px Georgia, serif', sideColor);
    /* HP bar */
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.beginPath(); ctx.roundRect(x + 102, y + 80, w - 122, 15, 4); ctx.fill();
    var frac = Math.max(0, unit.hp / unit.maxHp);
    ctx.fillStyle = frac > 0.5 ? '#58c96b' : (frac > 0.25 ? '#e8b93e' : '#e84a4a');
    ctx.beginPath(); ctx.roundRect(x + 103, y + 81, (w - 124) * frac, 13, 4); ctx.fill();
    text(ctx, 'HP ' + unit.hp + ' / ' + unit.maxHp, x + 102 + (w - 122) / 2, y + 92,
         'bold 12px Georgia, serif', '#ffffff', 'center');
    var range = CB.weaponRange(state, unit);
    var stats = [['ATK', unit.atk], ['DEF', CB.effectiveDef(state, unit)],
                 ['MOVE', CB.effectiveMove(unit)], ['SPEED', unit.def.spd],
                 ['RANGE', range[0] + '-' + range[1]]];
    stats.forEach(function (s, i) { statBox(ctx, x + 100 + i * 68, y + 102, s[0], s[1]); });
    var statuses = CB.statusList(unit);
    if (statuses.length) {
      text(ctx, statuses.map(function (k) {
        return CB.STATUSES[k].icon + ' ' + CB.STATUSES[k].name + ' (' + unit.statuses[k] + ')';
      }).join('   '), x + 16, y + 148, 'bold 12.5px Georgia, serif', '#ffd98a');
    } else if (unit.def.ability) {
      var ab = CB.ABILITIES[unit.def.ability];
      text(ctx, '✦ ' + ab.name + (unit.cooldown > 0 ? ' — ready in ' + unit.cooldown + ' turn(s)' : ' — READY'),
           x + 16, y + 148, 'bold 12.5px Georgia, serif',
           unit.cooldown > 0 ? MUTED : GREEN);
    }
  }

  function forecastColumn(ctx, x, y, title, unit, strike, color) {
    text(ctx, title, x, y, 'bold 12px Georgia, serif', MUTED);
    text(ctx, unit.name, x, y + 21, 'bold 16px Georgia, serif', color);
    if (!strike) {
      text(ctx, 'No counter', x, y + 45, '14px Georgia, serif', MUTED);
      text(ctx, '(out of range)', x, y + 65, '12.5px Georgia, serif', MUTED);
      return;
    }
    text(ctx, 'DMG  ' + strike.damage + (strike.lethal ? '  ☠ LETHAL' : ''),
         x, y + 45, 'bold 16px Georgia, serif', strike.lethal ? RED : PARCH);
    text(ctx, 'HIT  ' + strike.hit + '%', x, y + 67, '14.5px Georgia, serif', PARCH);
    text(ctx, 'CRIT ' + strike.crit + '%' + (strike.backstab ? '  (backstab!)' : ''),
         x, y + 88, '14.5px Georgia, serif', strike.crit >= 30 ? '#ffd98a' : PARCH);
    if (strike.coverName) {
      text(ctx, 'Cover: ' + strike.coverName, x, y + 109, '12.5px Georgia, serif', '#9fd8c9');
    }
  }

  CB.drawSidePanel = function (ctx, state, view) {
    var x = L.panelX, w = L.panelW;
    /* objective */
    panel(ctx, x, L.boardY, w, 56, null);
    text(ctx, '🎯 ' + state.stage.objective, x + 16, L.boardY + 25,
         'bold 18px Georgia, serif', GOLD);
    var phaseText = state.phase === 'enemy' ? 'Enemy turn…' :
      (state.activeUnit ? state.activeUnit.name + ' to act' : '');
    text(ctx, phaseText, x + 16, L.boardY + 46, '13.5px Georgia, serif',
         state.phase === 'enemy' ? RED : TEAL);
    text(ctx, 'Par ' + state.stage.par + ' rounds', x + w - 16, L.boardY + 46,
         '13px Georgia, serif', MUTED, 'right');

    var inspected = view.inspected || state.activeUnit;
    if (inspected) drawUnitCard(ctx, state, inspected, x, L.boardY + 64, w);

    /* forecast or actions */
    var ay = L.boardY + 230;
    if (view.forecast) {
      panel(ctx, x, ay, w, 178, '⚔ DAMAGE FORECAST — click target again / Enter to strike');
      forecastColumn(ctx, x + 18, ay + 52, 'ATTACKER', view.forecast.attacker,
                     view.forecast.data.strike, TEAL);
      text(ctx, '➤', x + w / 2, ay + 96, 'bold 26px Georgia, serif', GOLD, 'center');
      forecastColumn(ctx, x + w / 2 + 34, ay + 52, 'DEFENDER (counter)',
                     view.forecast.defender, view.forecast.data.counter, RED);
      text(ctx, view.forecast.note || 'Esc / right-click cancels. Terrain cover lowers HIT.',
           x + 18, ay + 168, '12.5px Georgia, serif', MUTED);
    } else {
      panel(ctx, x, ay, w, 178, 'COMMANDS');
      var unit = state.activeUnit;
      var canAct = state.phase === 'player' && unit && unit.side === 'player' && !state.animating;
      var bw = (w - 44) / 2;
      var ability = unit && unit.def.ability ? CB.ABILITIES[unit.def.ability] : null;
      CB.drawButton(ctx, 'act-attack', x + 16, ay + 38, bw, 40,
        unit && unit.def.heals ? '✚ Heal' : '⚔ Attack',
        { hotkey: '1', enabled: canAct && view.hasTargets });
      CB.drawButton(ctx, 'act-ability', x + 28 + bw, ay + 38, bw, 40,
        ability ? '✦ ' + ability.name : '✦ No ability',
        { hotkey: '2', enabled: canAct && ability && unit.cooldown <= 0 });
      CB.drawButton(ctx, 'act-undo', x + 16, ay + 86, bw, 40, '↩ Undo move',
        { hotkey: 'U', enabled: canAct && state.movedThisTurn });
      CB.drawButton(ctx, 'act-wait', x + 28 + bw, ay + 86, bw, 40, '⏳ Wait / End turn',
        { hotkey: 'E', enabled: canAct, primary: true });
      var hint = view.hint || 'Blue tiles: move. Red brackets: weapon range. ' +
        'Click a tile to move, then strike — or attack without moving.';
      wrap(ctx, hint, x + 16, ay + 146, w - 32, 17, '13px Georgia, serif', MUTED);
    }

    /* terrain + log */
    var ty = ay + 186;
    panel(ctx, x, ty, w, 168, 'TERRAIN & BATTLE LOG');
    if (view.cursor) {
      var kind = state.tiles[view.cursor.y][view.cursor.x];
      var terr = CB.TERRAIN[kind];
      text(ctx, terr.name, x + 16, ty + 50, 'bold 16px Georgia, serif', '#9fd8c9');
      wrap(ctx, terr.blurb, x + 110, ty + 50, w - 126, 16, '12.5px Georgia, serif', MUTED);
    }
    var log = state.log.slice(-5);
    log.forEach(function (line, i) {
      text(ctx, '· ' + line, x + 16, ty + 88 + i * 17, '13px Georgia, serif',
           i === log.length - 1 ? PARCH : MUTED);
    });
  };

  CB.drawFooter = function (ctx, state) {
    ctx.fillStyle = INK;
    ctx.fillRect(0, 694, L.W, 26);
    text(ctx, 'Mouse: click to move / strike · hover previews path & forecast    ' +
              'Keys: Arrows/WASD cursor · Enter confirm · Esc cancel · Tab next target · ' +
              '1 Attack · 2 Ability · U Undo · E Wait · H Help · M Mute',
         L.W / 2, 712, '13px Georgia, serif', MUTED, 'center');
  };

  function dim(ctx, alpha) {
    ctx.fillStyle = 'rgba(8,11,18,' + alpha + ')';
    ctx.fillRect(0, 0, L.W, L.H);
  }

  CB.drawMenu = function (ctx, state) {
    /* menu floats over a live board backdrop (drawn by main) */
    dim(ctx, 0.55);
    var x = L.W / 2 - 330, y = 92, w = 660, h = 536;
    panel(ctx, x, y, w, h, null);
    text(ctx, '⚔', L.W / 2, y + 74, '44px Georgia, serif', GOLD, 'center');
    text(ctx, 'CINDER BANNER', L.W / 2, y + 126, 'bold 52px Georgia, serif', GOLD, 'center');
    text(ctx, 'T A C T I C S', L.W / 2, y + 162, 'bold 26px Georgia, serif', PARCH, 'center');
    wrap(ctx, 'Six heroes. Three battlefields. Terrain that changes your plan, ' +
              'forecasts before every strike, and a warlord waiting on his ash throne.',
         x + 70, y + 196, w - 140, 21, '15.5px Georgia, serif', MUTED);
    var heroes = ['knight', 'archer', 'mage', 'cleric', 'rogue', 'cavalry'];
    heroes.forEach(function (key, i) {
      var hx = x + 78 + i * 86;
      CB.drawClassGlyph(ctx, key, hx, y + 286, 0.95);
      text(ctx, CB.CLASSES[key].name, hx, y + 330, 'bold 12px Georgia, serif', PARCH, 'center');
    });
    CB.drawButton(ctx, 'menu-campaign', L.W / 2 - 190, y + 356, 380, 54,
      '▶  Start Campaign (3 stages)', { primary: true, fontSize: 18 });
    CB.drawButton(ctx, 'menu-help', L.W / 2 - 190, y + 422, 184, 46, 'How to play', { hotkey: 'H' });
    CB.drawButton(ctx, 'menu-mute', L.W / 2 + 6, y + 422, 184, 46,
      CB.muted ? '🔇 Sound off' : '🔊 Sound on', { hotkey: 'M' });
    text(ctx, 'Keyboard + mouse · plays fully offline · progress: stage ' +
              (state.campaignStage + 1) + ' of 3',
         L.W / 2, y + 502, '13px Georgia, serif', MUTED, 'center');
  };

  CB.drawHelp = function (ctx) {
    dim(ctx, 0.72);
    var x = L.W / 2 - 430, y = 64, w = 860, h = 592;
    panel(ctx, x, y, w, h, 'HOW TO PLAY — CINDER BANNER TACTICS');
    var lines = [
      ['Turn order', 'Units act one at a time in SPEED order (strip at the top). On a hero\'s turn: move (blue tiles), then attack, heal, use the ✦ ability, or Wait. Attacking without moving is allowed; U undoes a move before you commit.'],
      ['Forecasts', 'Hover or click an enemy to see exact DMG / HIT / CRIT and the counterattack before you commit. Misses explain themselves — forest cover, high ground, shield walls.'],
      ['Terrain', 'Forest +2 DEF/+20 avoid · Hill +1 ATK and +1 range for bows & spells · Fort/Throne heal 5 HP a turn · Ruins +2 DEF/+15 avoid · Rivers block movement — hold the bridge.'],
      ['Combos', 'Knight Shield Wall protects neighbours · Archer Volley and Mage Meteor punish clusters · Rogue crits from behind (+30) and poisons · Cavalry Charge loves a long run-up · Cleric Sanctuary cleanses poison & burn.'],
      ['Enemies', 'Raiders rush, Dark Archers snipe the wounded, Warlocks set you Burning, Brutes cleave groups, and Warlord Vex slams everyone adjacent. Hover an enemy to see its full danger zone.'],
      ['Keys', 'Arrows/WASD move cursor · Enter/Space confirm · Esc cancel · Tab cycle targets · 1 Attack · 2 Ability · U Undo · E Wait · H Help · M Mute · P Pause.'],
      ['Campaign', 'Win all 3 stages. Heroes level up between stages (+3 HP, +1 ATK). Beat the par round count for a ★★★ rating.']
    ];
    var yy = y + 58;
    lines.forEach(function (pair) {
      text(ctx, pair[0], x + 28, yy, 'bold 15.5px Georgia, serif', GOLD);
      yy = wrap(ctx, pair[1], x + 150, yy, w - 182, 19, '14px Georgia, serif', PARCH) + 10;
    });
    CB.drawButton(ctx, 'help-close', L.W / 2 - 110, y + h - 62, 220, 44, 'Back to battle',
      { primary: true, hotkey: 'Esc' });
  };

  CB.drawStageIntro = function (ctx, state) {
    dim(ctx, 0.6);
    var x = L.W / 2 - 360, y = 150, w = 720, h = 400;
    panel(ctx, x, y, w, h, null);
    text(ctx, state.stage.title, L.W / 2, y + 66, 'bold 36px Georgia, serif', GOLD, 'center');
    text(ctx, '🎯 ' + state.stage.objective + '   ·   Par ' + state.stage.par + ' rounds',
         L.W / 2, y + 104, 'bold 18px Georgia, serif', TEAL, 'center');
    wrap(ctx, state.stage.intro, x + 60, y + 146, w - 120, 23, '16px Georgia, serif', PARCH);
    var enemies = CB.livingUnits(state, 'enemy');
    text(ctx, 'Enemy force: ' + enemies.length + ' units' +
              (enemies.some(function (u) { return u.def.boss; }) ? ' + Warlord Vex' : ''),
         L.W / 2, y + 238, '15px Georgia, serif', RED, 'center');
    CB.drawButton(ctx, 'intro-start', L.W / 2 - 160, y + 272, 320, 54, '⚔  To battle!',
      { primary: true, fontSize: 19, hotkey: 'Enter' });
    text(ctx, 'Fastest hero acts first — watch the turn-order strip.',
         L.W / 2, y + 360, '13px Georgia, serif', MUTED, 'center');
  };

  function starRating(state) {
    if (state.round <= state.stage.par) return '★★★';
    if (state.round <= state.stage.par + 3) return '★★☆';
    return '★☆☆';
  }

  CB.drawVictory = function (ctx, state) {
    dim(ctx, 0.52);
    var x = L.W / 2 - 370, y = 104, w = 740, h = 500;
    panel(ctx, x, y, w, h, null);
    var campaignDone = state.stageIndex >= CB.STAGES.length - 1;
    text(ctx, campaignDone ? '👑 THE BANNER PREVAILS' : '🏆 STAGE CLEAR!',
         L.W / 2, y + 68, 'bold 38px Georgia, serif', GOLD, 'center');
    text(ctx, state.stage.title + '  ·  cleared in ' + state.round + ' rounds (par ' +
              state.stage.par + ')  ·  ' + starRating(state),
         L.W / 2, y + 102, '16px Georgia, serif', PARCH, 'center');
    /* hero report card */
    var heroes = state.units.filter(function (u) { return u.side === 'player'; });
    heroes.forEach(function (u, i) {
      var hx = x + 66 + i * 104;
      CB.drawClassGlyph(ctx, u.classKey, hx, y + 176, u.alive ? 0.95 : 0.95);
      text(ctx, u.name.split(' ').pop(), hx, y + 222, 'bold 13px Georgia, serif',
           u.alive ? PARCH : RED, 'center');
      text(ctx, u.alive ? 'HP ' + u.hp + '/' + u.maxHp : 'FALLEN', hx, y + 242,
           '12px Georgia, serif', u.alive ? GREEN : RED, 'center');
      text(ctx, '⚔ ' + u.stats.dealt + ' dmg', hx, y + 262, '12px Georgia, serif', MUTED, 'center');
      text(ctx, '☠ ' + u.stats.kills + ' kills', hx, y + 280, '12px Georgia, serif', MUTED, 'center');
    });
    if (!campaignDone) {
      text(ctx, 'Heroes level up: +3 HP, +1 ATK. Next: ' + CB.STAGES[state.stageIndex + 1].title,
           L.W / 2, y + 326, '15px Georgia, serif', TEAL, 'center');
      CB.drawButton(ctx, 'victory-next', L.W / 2 - 190, y + 352, 380, 54,
        '▶  March to ' + CB.STAGES[state.stageIndex + 1].title.split('—')[1].trim(),
        { primary: true, fontSize: 18, hotkey: 'Enter' });
    } else {
      text(ctx, 'Warlord Vex has fallen and the cinder banner flies over a free land.',
           L.W / 2, y + 326, '15.5px Georgia, serif', TEAL, 'center');
      CB.drawButton(ctx, 'victory-again', L.W / 2 - 190, y + 352, 380, 54,
        '↻  Play campaign again', { primary: true, fontSize: 18, hotkey: 'Enter' });
    }
    CB.drawButton(ctx, 'victory-menu', L.W / 2 - 110, y + 420, 220, 42, 'Main menu', {});
  };

  CB.drawDefeat = function (ctx, state) {
    dim(ctx, 0.66);
    var x = L.W / 2 - 330, y = 150, w = 660, h = 400;
    panel(ctx, x, y, w, h, null);
    text(ctx, '💀 THE BANNER FALLS', L.W / 2, y + 78, 'bold 38px Georgia, serif', RED, 'center');
    wrap(ctx, 'The heroes were overwhelmed on ' + state.stage.title + ' in round ' +
              state.round + '. Use forest cover, focus fire on one enemy at a time, ' +
              'and keep Mother Sefa behind the knight.',
         x + 60, y + 124, w - 120, 23, '16px Georgia, serif', PARCH);
    CB.drawButton(ctx, 'defeat-retry', L.W / 2 - 170, y + 238, 340, 54, '↻  Retry stage',
      { primary: true, fontSize: 18, hotkey: 'Enter' });
    CB.drawButton(ctx, 'defeat-menu', L.W / 2 - 110, y + 308, 220, 42, 'Main menu', {});
  };

  CB.drawPause = function (ctx) {
    dim(ctx, 0.6);
    var x = L.W / 2 - 220, y = 190, w = 440, h = 320;
    panel(ctx, x, y, w, h, null);
    text(ctx, '⏸ PAUSED', L.W / 2, y + 70, 'bold 34px Georgia, serif', GOLD, 'center');
    CB.drawButton(ctx, 'pause-resume', L.W / 2 - 150, y + 104, 300, 50, '▶  Resume',
      { primary: true, hotkey: 'P' });
    CB.drawButton(ctx, 'pause-restart', L.W / 2 - 150, y + 166, 300, 46, '↻  Restart stage', {});
    CB.drawButton(ctx, 'pause-menu', L.W / 2 - 150, y + 224, 300, 46, 'Main menu', {});
  };

  /* Big center banner: "ROUND 2", "ENEMY TURN", ability names... */
  CB.drawBanner = function (ctx, state, time) {
    if (!state.banner || state.banner.until < time) return;
    var remain = state.banner.until - time;
    var alpha = Math.min(1, remain / 350);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = 'rgba(12,16,26,0.78)';
    ctx.fillRect(0, 300, L.W, 86);
    ctx.fillStyle = state.banner.color || GOLD;
    ctx.fillRect(0, 300, L.W, 3);
    ctx.fillRect(0, 383, L.W, 3);
    text(ctx, state.banner.text, L.W / 2, 356, 'bold 44px Georgia, serif',
         state.banner.color || GOLD, 'center');
    ctx.restore();
  };
})(window.CB = window.CB || {});
