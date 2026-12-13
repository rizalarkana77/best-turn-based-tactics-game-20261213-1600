/* Cinder Banner Tactics — game state machine and turn flow.
   Screens: menu → stage intro → battle → victory/defeat, with help and
   pause overlays. Battle flow per activation: start-of-turn upkeep,
   move (blue range, path preview), then attack / heal / ability / wait
   with a damage forecast before anything is committed. Enemy
   activations run the AI planner with the same animations. */
(function (CB) {
  'use strict';

  var state = {
    screen: 'menu', overlay: null, // overlay: 'help' | 'pause' | null
    stageIndex: 0, campaignStage: 0, stage: CB.STAGES[0],
    tiles: [], units: [], queue: [], queueIndex: 0, activeUnit: null,
    round: 1, phase: 'player', mode: 'move', // move | action | target
    targetKind: null, // attack | heal | ability
    pendingTarget: null, movedThisTurn: false, undoSnapshot: null,
    cursor: { x: 5, y: 7 }, hover: null, inspected: null,
    log: [], floaters: [], particles: [], banner: null,
    animating: false, sceneMode: false, rng: CB.makeRng(1234567),
    stats: { rounds: 0 }
  };
  CB.state = state;

  /* ---------- tiny sequential animation runner ---------- */
  var animQueue = [], animCurrent = null, animTime = 0;
  function pushAnim(dur, update, done) {
    animQueue.push({ dur: dur, update: update, done: done });
    state.animating = true;
  }
  function delay(sec, done) { pushAnim(sec, null, done); }
  function updateAnims(dt) {
    if (!animCurrent) {
      animCurrent = animQueue.shift() || null;
      animTime = 0;
      if (!animCurrent) { state.animating = false; return; }
    }
    animTime += dt;
    var p = Math.min(1, animTime / animCurrent.dur);
    if (animCurrent.update) animCurrent.update(p);
    if (p >= 1) {
      var done = animCurrent.done;
      animCurrent = null;
      if (done) done();
      if (!animQueue.length) state.animating = false;
    }
  }
  CB.pushAnim = pushAnim;
  CB.delay = delay;

  function log(line) {
    state.log.push(line);
    if (state.log.length > 30) state.log.shift();
  }
  CB.log = log;

  function banner(text, color, ms) {
    state.banner = { text: text, color: color || '#e8c15a',
                     until: performance.now() + (ms || 1300) };
  }
  CB.banner = banner;

  /* ---------- stage setup ---------- */
  function buildStage(index) {
    CB.resetUnitIds();
    state.stageIndex = index;
    state.stage = CB.STAGES[index];
    state.tiles = CB.parseStageTiles(state.stage);
    state.units = [];
    state.stage.heroes.forEach(function (h) {
      state.units.push(CB.makeUnit(h[0], h[1], h[2], { growth: index }));
    });
    state.stage.enemies.forEach(function (e) {
      state.units.push(CB.makeUnit(e[0], e[1], e[2], {}));
    });
    state.round = 1;
    state.queue = CB.initiativeOrder(state);
    state.queueIndex = 0;
    state.activeUnit = state.queue[0];
    state.phase = state.activeUnit.side;
    state.mode = 'move';
    state.pendingTarget = null;
    state.movedThisTurn = false;
    state.log = [];
    state.floaters = [];
    state.particles = [];
    state.cursor = { x: state.activeUnit.x, y: state.activeUnit.y };
    state.inspected = null;
    log(state.stage.title + ' — ' + state.stage.objective + '.');
  }

  function startStage(index, skipIntro) {
    buildStage(index);
    state.rng = CB.makeRng((Date.now() % 2147483647) || 987654321);
    state.screen = skipIntro ? 'battle' : 'intro';
    if (skipIntro) beginActivation();
  }

  function startCampaign() {
    state.campaignStage = 0;
    CB.sfx.confirm();
    startStage(0, false);
  }

  /* ---------- activation flow ---------- */
  function checkOutcome() {
    var outcome = CB.battleOutcome(state);
    if (!outcome) return false;
    if (outcome === 'victory') {
      CB.sfx.victory();
      banner('VICTORY!', '#7ee8a2', 1600);
      state.campaignStage = Math.max(state.campaignStage, state.stageIndex + 1);
      delay(1.1, function () { state.screen = 'victory'; });
    } else {
      CB.sfx.defeat();
      banner('DEFEAT', '#ff6b6b', 1600);
      delay(1.1, function () { state.screen = 'defeat'; });
    }
    return true;
  }

  function beginActivation() {
    var unit = state.activeUnit;
    if (!unit || !unit.alive) { advanceQueue(); return; }
    state.mode = 'move';
    state.targetKind = null;
    state.pendingTarget = null;
    state.movedThisTurn = false;
    state.undoSnapshot = null;
    state.phase = unit.side;
    state.cursor = { x: unit.x, y: unit.y };
    var events = CB.startOfTurn(state, unit);
    events.forEach(function (ev) {
      CB.spawnFloater(state, unit, ev.text,
        ev.kind === 'heal' ? '#7ee8a2' : '#ff9d5c', false);
      log(unit.name + ': ' + ev.text + '.');
    });
    if (checkOutcome()) return;
    if (!unit.alive) { endActivation(); return; }
    if (unit.side === 'enemy') {
      delay(0.5, function () { runEnemyActivation(unit); });
    } else {
      CB.sfx.turn();
      log(unit.name + ' (' + unit.def.name + ') to act.');
    }
  }

  function endActivation() {
    if (state.activeUnit) state.activeUnit.acted = true;
    if (checkOutcome()) return;
    advanceQueue();
  }

  function advanceQueue() {
    state.queueIndex++;
    while (state.queueIndex < state.queue.length &&
           !state.queue[state.queueIndex].alive) state.queueIndex++;
    if (state.queueIndex >= state.queue.length) {
      state.round++;
      state.units.forEach(function (u) { u.acted = false; });
      state.queue = CB.initiativeOrder(state);
      state.queueIndex = 0;
      banner('ROUND ' + state.round, '#e8c15a', 1100);
      log('— Round ' + state.round + ' —');
      delay(0.55, function () {
        state.activeUnit = state.queue[0];
        beginActivation();
      });
      return;
    }
    state.activeUnit = state.queue[state.queueIndex];
    beginActivation();
  }

  /* ---------- movement & combat animation ---------- */
  function animateMove(unit, path, done) {
    if (!path || path.length <= 1) { done(); return; }
    var steps = path.slice(1);
    var total = steps.length;
    unit.movedTiles = total;
    var from = { x: unit.px, y: unit.py };
    var seg = 0, segT = 0;
    CB.faceToward(unit, steps[0].x, steps[0].y);
    pushAnim(total * 0.14, function (p) {
      var pos = p * total;
      seg = Math.min(total - 1, Math.floor(pos));
      segT = pos - seg;
      var a = seg === 0 ? from : steps[seg - 1];
      var b = steps[seg];
      unit.px = a.x + (b.x - a.x) * segT;
      unit.py = a.y + (b.y - a.y) * segT;
      if (Math.random() < 0.35) CB.sfx.move();
    }, function () {
      unit.px = unit.x;
      unit.py = unit.y;
      done();
    });
  }

  function applyEvents(events, done) {
    if (!events.length) { done(); return; }
    events.forEach(function (ev, i) {
      delay(i === 0 ? 0.05 : 0.42, function () {
        var color = ev.kind === 'heal' ? '#7ee8a2' :
          ev.kind === 'miss' ? '#cfd8e6' :
          ev.kind === 'crit' ? '#ffd23e' : '#ff8a7a';
        CB.spawnFloater(state, ev.target, ev.text, color, ev.kind === 'crit');
        if (ev.kind === 'hit' || ev.kind === 'crit' || ev.kind === 'aoe') {
          CB.spawnParticles(state, ev.target.x, ev.target.y,
            ev.kind === 'crit' ? '#ffd23e' : '#e8574a', ev.kind === 'crit' ? 22 : 13, 85);
          if (ev.actor && ev.actor.def.rng[1] > 1 && ev.kind !== 'aoe') CB.sfx.bow();
          else if (ev.kind === 'crit') CB.sfx.crit();
          else CB.sfx.slash();
        } else if (ev.kind === 'miss') CB.sfx.miss();
        else if (ev.kind === 'heal') {
          CB.spawnParticles(state, ev.target.x, ev.target.y, '#7ee8a2', 14, 45);
          CB.sfx.heal();
        }
        if (ev.killed) {
          CB.spawnParticles(state, ev.target.x, ev.target.y, '#f0e2c4', 26, 95);
          CB.sfx.death();
          log(ev.target.name + ' has fallen!');
        } else if (ev.actor) {
          log(ev.actor.name + ' → ' + ev.target.name + ': ' + ev.text +
              (ev.isCounter ? ' (counter)' : ''));
        }
      });
    });
    delay(events.length * 0.42 + 0.35, done);
  }

  function doAttack(attacker, target, opts, after) {
    CB.faceToward(attacker, target.x, target.y);
    var events = CB.resolveAttack(state, attacker, target, opts || {});
    /* lunge animation toward the target */
    var ox = attacker.px, oy = attacker.py;
    var dx = Math.sign(target.x - attacker.x) * 0.32;
    var dy = Math.sign(target.y - attacker.y) * 0.32;
    pushAnim(0.3, function (p) {
      var k = Math.sin(p * Math.PI);
      attacker.px = ox + dx * k;
      attacker.py = oy + dy * k;
    }, function () { attacker.px = ox; attacker.py = oy; });
    applyEvents(events, after);
    return events;
  }

  function doAbility(unit, targetInfo, after) {
    var ability = CB.ABILITIES[unit.def.ability];
    unit.cooldown = ability.cooldown;
    banner('✦ ' + ability.name, '#ffd98a', 950);
    log(unit.name + ' uses ' + ability.name + '!');
    if (ability.kind === 'buff') { // Shield Wall
      var allies = CB.livingUnits(state, unit.side).filter(function (a) {
        return CB.manhattan(unit.x, unit.y, a.x, a.y) <= 1;
      });
      allies.forEach(function (a) {
        CB.addStatus(a, 'shield', 2);
        CB.spawnFloater(state, a, '⛨ Shield', '#7ec8e3', false);
        CB.spawnParticles(state, a.x, a.y, '#7ec8e3', 10, 40);
      });
      CB.sfx.shield();
      delay(0.7, after);
    } else if (ability.kind === 'aoe') {
      var cx = targetInfo.tx !== undefined ? targetInfo.tx : unit.x;
      var cy = targetInfo.ty !== undefined ? targetInfo.ty : unit.y;
      if (unit.def.ability === 'meteor') {
        CB.sfx.fire();
        CB.spawnParticles(state, cx, cy, '#ff8c42', 42, 130);
        CB.spawnParticles(state, cx, cy, '#ffd23e', 24, 80);
      } else if (unit.def.ability === 'volley') {
        CB.sfx.bow();
        CB.spawnParticles(state, cx, cy, '#d9c9a8', 26, 90);
      } else {
        CB.sfx.slash();
        CB.spawnParticles(state, unit.x, unit.y, '#c8d2dc', 30, 110);
      }
      var events = CB.resolveArea(state, unit, cx, cy, ability);
      if (!events.length) log(ability.name + ' hits nothing!');
      applyEvents(events, after);
    } else if (ability.kind === 'heal') { // Sanctuary
      var target = targetInfo.target;
      delete target.statuses.poison;
      delete target.statuses.burn;
      var ev = CB.applyHeal(state, unit, target, ability.power);
      CB.spawnFloater(state, target, '✚ Cleansed', '#7ee8a2', false);
      applyEvents([ev], after);
    } else { // single-target damage ability
      var opts = { powerBonus: ability.power };
      if (unit.def.ability === 'charge') {
        opts.critBonus = unit.movedTiles >= 3 ? 25 : 5;
      }
      var evs = doAttack(unit, targetInfo.target, opts, after);
      var first = evs[0];
      if (first.kind !== 'miss' && !first.killed) {
        if (unit.def.ability === 'poisonBlade') {
          CB.addStatus(targetInfo.target, 'poison', 2);
          CB.sfx.poison();
          delay(0.5, function () {
            CB.spawnFloater(state, targetInfo.target, '☠ Poisoned', '#7ed957', false);
          });
        }
        if (unit.def.ability === 'hexBolt') {
          CB.addStatus(targetInfo.target, 'burn', 2);
          delay(0.5, function () {
            CB.spawnFloater(state, targetInfo.target, '♨ Burning', '#ff8c42', false);
          });
        }
      }
    }
  }

  /* ---------- enemy activation ---------- */
  function runEnemyActivation(unit) {
    if (!unit.alive || state.screen !== 'battle') return;
    var plan = CB.planEnemyActivation(state, unit);
    var dest = plan.move;
    unit.x = dest.x;
    unit.y = dest.y;
    animateMove(unit, dest.path, function () {
      if (plan.action.type === 'attack') {
        doAttack(unit, plan.action.target, {}, endActivation);
      } else if (plan.action.type === 'ability') {
        doAbility(unit, plan.action, endActivation);
      } else {
        log(unit.name + ' waits, watching.');
        delay(0.35, endActivation);
      }
    });
  }

  /* ---------- player commands ---------- */
  function playerUnit() {
    return state.phase === 'player' && state.activeUnit &&
           state.activeUnit.side === 'player' && !state.animating &&
           state.screen === 'battle' && !state.overlay ? state.activeUnit : null;
  }

  function attackableTargets(unit) {
    return CB.targetsInRange(state, unit, CB.weaponRange(state, unit), 'enemy');
  }
  function healableTargets(unit) {
    return CB.livingUnits(state, 'player').filter(function (a) {
      return CB.manhattan(unit.x, unit.y, a.x, a.y) <= 2 &&
             (a.hp < a.maxHp || a.statuses.poison || a.statuses.burn);
    });
  }

  function confirmAttack(unit, target) {
    state.pendingTarget = null;
    doAttack(unit, target, {}, endActivation);
  }
  function confirmHeal(unit, target) {
    state.pendingTarget = null;
    var ev = CB.applyHeal(state, unit, target, unit.def.heals || 12);
    log(unit.name + ' heals ' + target.name + ' for ' + (-ev.damage) + ' HP.');
    applyEvents([ev], endActivation);
  }

  CB.clickTile = function (x, y) {
    var unit = playerUnit();
    if (!unit) return;
    state.cursor = { x: x, y: y };
    var clicked = CB.unitAt(state, x, y);

    /* ability targeting */
    if (state.mode === 'target' && state.targetKind === 'ability') {
      var ability = CB.ABILITIES[unit.def.ability];
      var dist = CB.manhattan(unit.x, unit.y, x, y);
      if (ability.kind === 'aoe' && dist >= ability.range[0] && dist <= ability.range[1]) {
        state.mode = 'action';
        doAbility(unit, { tx: x, ty: y }, endActivation);
        return;
      }
      if (ability.kind === 'damage' && clicked && clicked.side === 'enemy' &&
          dist >= ability.range[0] && dist <= ability.range[1]) {
        state.mode = 'action';
        doAbility(unit, { target: clicked }, endActivation);
        return;
      }
      if (ability.kind === 'heal' && clicked && clicked.side === 'player' &&
          dist <= ability.range[1]) {
        state.mode = 'action';
        doAbility(unit, { target: clicked }, endActivation);
        return;
      }
      CB.sfx.cancel();
      return;
    }

    /* heal targeting */
    if (state.mode === 'target' && state.targetKind === 'heal') {
      if (clicked && clicked.side === 'player' &&
          CB.manhattan(unit.x, unit.y, x, y) <= 2) {
        confirmHeal(unit, clicked);
      } else CB.sfx.cancel();
      return;
    }

    /* strike an enemy in weapon range (forecast first, click again) */
    if (clicked && clicked.side === 'enemy' &&
        attackableTargets(unit).indexOf(clicked) >= 0) {
      if (state.pendingTarget === clicked) confirmAttack(unit, clicked);
      else {
        state.pendingTarget = clicked;
        state.inspected = clicked;
        CB.sfx.select();
      }
      return;
    }
    /* cleric: click wounded ally to heal */
    if (clicked && clicked.side === 'player' && unit.def.heals &&
        healableTargets(unit).indexOf(clicked) >= 0 && state.mode !== 'move') {
      confirmHeal(unit, clicked);
      return;
    }
    if (clicked && clicked !== unit) { // inspect anyone else
      state.inspected = clicked;
      CB.sfx.select();
      return;
    }

    /* movement */
    if (state.mode === 'move') {
      var moves = CB.movementRange(state, unit);
      var dest = moves[CB.key(x, y)];
      if (dest && (x !== unit.x || y !== unit.y)) {
        state.undoSnapshot = { x: unit.x, y: unit.y, facing: unit.facing };
        state.pendingTarget = null;
        unit.x = x;
        unit.y = y;
        state.movedThisTurn = true;
        state.mode = 'action';
        animateMove(unit, dest.path, function () {
          log(unit.name + ' moves to ' + CB.TERRAIN[state.tiles[y][x]].name + '.');
        });
        return;
      }
      if (x === unit.x && y === unit.y) {
        state.mode = 'action'; // stay and act
        CB.sfx.select();
        return;
      }
    }
    state.pendingTarget = null;
  };

  CB.cancelAction = function () {
    if (state.overlay) { state.overlay = null; return; }
    if (state.pendingTarget) { state.pendingTarget = null; CB.sfx.cancel(); return; }
    if (state.mode === 'target') { state.mode = state.movedThisTurn ? 'action' : 'move'; CB.sfx.cancel(); return; }
    if (state.mode === 'action' && state.movedThisTurn) { CB.undoMove(); return; }
    if (state.mode === 'action') { state.mode = 'move'; CB.sfx.cancel(); }
  };

  CB.undoMove = function () {
    var unit = playerUnit();
    if (!unit || !state.undoSnapshot || !state.movedThisTurn) return;
    unit.x = state.undoSnapshot.x;
    unit.y = state.undoSnapshot.y;
    unit.px = unit.x;
    unit.py = unit.y;
    unit.facing = state.undoSnapshot.facing;
    unit.movedTiles = 0;
    state.movedThisTurn = false;
    state.mode = 'move';
    state.pendingTarget = null;
    CB.sfx.cancel();
    log(unit.name + ' steps back. Move undone.');
  };

  CB.pressButton = function (id) {
    var unit = playerUnit();
    switch (id) {
      case 'help': state.overlay = state.overlay === 'help' ? null : 'help'; CB.sfx.select(); break;
      case 'help-close': state.overlay = null; CB.sfx.select(); break;
      case 'mute': CB.toggleMute(); break;
      case 'menu-mute': CB.toggleMute(); break;
      case 'menu':
        state.overlay = null;
        state.screen = 'menu';
        buildStage(state.stageIndex);
        CB.sfx.select();
        break;
      case 'menu-campaign': startCampaign(); break;
      case 'menu-help': state.overlay = 'help'; CB.sfx.select(); break;
      case 'intro-start':
        state.screen = 'battle';
        banner(state.stage.title.toUpperCase(), '#e8c15a', 1200);
        CB.sfx.confirm();
        beginActivation();
        break;
      case 'victory-next': startStage(state.stageIndex + 1, false); break;
      case 'victory-again': startCampaign(); break;
      case 'victory-menu': case 'defeat-menu': case 'pause-menu':
        state.overlay = null;
        state.screen = 'menu';
        buildStage(0);
        break;
      case 'defeat-retry': startStage(state.stageIndex, false); break;
      case 'pause-resume': state.overlay = null; break;
      case 'pause-restart': state.overlay = null; startStage(state.stageIndex, false); break;
      case 'act-wait':
        if (unit) { log(unit.name + ' waits.'); CB.sfx.confirm(); endActivation(); }
        break;
      case 'act-undo': CB.undoMove(); break;
      case 'act-attack':
        if (!unit) break;
        if (unit.def.heals && healableTargets(unit).length &&
            !attackableTargets(unit).length) {
          state.mode = 'target'; state.targetKind = 'heal';
        } else {
          state.mode = 'target'; state.targetKind = 'attack';
          var targets = attackableTargets(unit);
          if (targets.length === 1) state.pendingTarget = targets[0];
        }
        CB.sfx.select();
        break;
      case 'act-ability':
        if (!unit || !CB.abilityReady(unit)) break;
        var ability = CB.ABILITIES[unit.def.ability];
        if (ability.kind === 'buff') {
          doAbility(unit, {}, endActivation);
        } else {
          state.mode = 'target';
          state.targetKind = 'ability';
          CB.sfx.select();
        }
        break;
    }
  };

  CB.cycleTarget = function () {
    var unit = playerUnit();
    if (!unit) return;
    var targets = attackableTargets(unit);
    if (!targets.length) return;
    var idx = targets.indexOf(state.pendingTarget);
    var next = targets[(idx + 1) % targets.length];
    state.pendingTarget = next;
    state.inspected = next;
    state.cursor = { x: next.x, y: next.y };
    CB.sfx.select();
  };

  /* ---------- view model for render/ui ---------- */
  CB.getView = function () {
    var view = { cursor: state.cursor, inspected: state.inspected, hint: null,
                 forecast: null, hasTargets: false };
    var unit = state.activeUnit;
    var hoverUnit = state.hover ? CB.unitAt(state, state.hover.x, state.hover.y) : null;
    if (hoverUnit) view.inspected = hoverUnit;
    if (!unit || state.screen !== 'battle') return view;

    if (unit.side === 'player' && state.phase === 'player' && !state.animating) {
      var targets = attackableTargets(unit);
      view.hasTargets = targets.length > 0 ||
        (unit.def.heals && healableTargets(unit).length > 0);
      if (state.mode === 'move') {
        view.moveTiles = CB.movementRange(state, unit);
        var hoverDest = state.hover && view.moveTiles[CB.key(state.hover.x, state.hover.y)];
        if (hoverDest && hoverDest.path.length > 1) {
          view.path = hoverDest.path;
          view.attackTiles = CB.attackTilesFrom(state, unit, hoverDest.x, hoverDest.y);
          view.hint = 'Move to ' + CB.TERRAIN[state.tiles[hoverDest.y][hoverDest.x]].name +
            ' (' + hoverDest.cost + ' move). Red brackets = weapon range from there.';
        } else {
          view.attackTiles = CB.attackTilesFrom(state, unit, unit.x, unit.y);
        }
        view.targetUnits = targets;
      } else if (state.mode === 'action' || state.mode === 'target') {
        if (state.targetKind === 'ability' && unit.def.ability) {
          var ability = CB.ABILITIES[unit.def.ability];
          view.attackTiles = CB.ringTiles(unit.x, unit.y, ability.range[0], ability.range[1]);
          if (ability.kind === 'aoe' && state.hover &&
              CB.manhattan(unit.x, unit.y, state.hover.x, state.hover.y) <= ability.range[1]) {
            view.areaTiles = CB.areaTiles(state.hover.x, state.hover.y, ability.radius || 1);
          }
          view.hint = '✦ ' + ability.name + ': ' + ability.text + ' Click a highlighted tile.';
          if (ability.kind === 'damage') {
            view.targetUnits = CB.targetsInRange(state, unit, ability.range, 'enemy');
          } else if (ability.kind === 'heal') {
            view.targetUnits = healableTargets(unit);
          }
        } else if (state.targetKind === 'heal') {
          view.attackTiles = CB.ringTiles(unit.x, unit.y, 0, 2);
          view.targetUnits = healableTargets(unit);
          view.hint = 'Choose an ally to heal for ' + (unit.def.heals || 12) + ' HP.';
        } else {
          view.attackTiles = CB.attackTilesFrom(state, unit, unit.x, unit.y);
          view.targetUnits = targets;
          view.hint = targets.length
            ? 'Click a marked enemy to preview the strike, click again to attack. Or Wait.'
            : 'No enemy in weapon range. Wait, use an ability, or undo the move (U).';
        }
      }
      /* forecast: pending target wins, else hovered attackable enemy */
      var forecastTarget = state.pendingTarget ||
        (hoverUnit && hoverUnit.side === 'enemy' && targets.indexOf(hoverUnit) >= 0
          ? hoverUnit : null);
      if (forecastTarget && forecastTarget.alive) {
        view.forecast = {
          attacker: unit, defender: forecastTarget,
          data: CB.forecast(state, unit, forecastTarget, {}),
          note: state.pendingTarget
            ? 'Click ' + forecastTarget.name + ' again or press Enter to strike. Esc cancels.'
            : 'Forecast preview — click the enemy to lock this strike in.'
        };
        view.inspected = forecastTarget;
      }
      /* danger zone when inspecting an enemy we cannot hit */
      if (hoverUnit && hoverUnit.side === 'enemy' && targets.indexOf(hoverUnit) < 0 &&
          state.mode === 'move') {
        view.threatTiles = CB.threatTiles(state, hoverUnit);
        view.hint = hoverUnit.name + ' danger zone (move + weapon range). ' +
                    'Keep wounded heroes out of the red.';
      }
    }
    return view;
  };

  /* ---------- frame update + draw ---------- */
  CB.update = function (dt) {
    if (state.overlay === 'pause') return;
    updateAnims(dt);
    CB.updateFx(state, dt);
  };

  CB.draw = function (ctx, time) {
    CB.uiButtons = [];
    var grad = ctx.createLinearGradient(0, 0, 0, CB.LAYOUT.H);
    grad.addColorStop(0, '#1b2438');
    grad.addColorStop(1, '#101623');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, CB.LAYOUT.W, CB.LAYOUT.H);

    var view = CB.getView();
    CB.drawBoard(ctx, state, view, time);
    CB.drawSidePanel(ctx, state, view);
    CB.drawTurnOrder(ctx, state);
    CB.drawTopBar(ctx, state);
    CB.drawFooter(ctx, state);
    CB.drawBanner(ctx, state, time);

    if (state.screen === 'menu') CB.drawMenu(ctx, state);
    else if (state.screen === 'intro') CB.drawStageIntro(ctx, state);
    else if (state.screen === 'victory') CB.drawVictory(ctx, state);
    else if (state.screen === 'defeat') CB.drawDefeat(ctx, state);
    if (state.overlay === 'help') CB.drawHelp(ctx);
    else if (state.overlay === 'pause') CB.drawPause(ctx);
  };

  /* ---------- boot ---------- */
  CB.boot = function () {
    buildStage(0);
    state.screen = 'menu';
    var params = new URLSearchParams(window.location.search);
    var scene = params.get('scene');
    if (scene && CB.applyScene) CB.applyScene(scene);
    var canvas = document.getElementById('game');
    var ctx = canvas.getContext('2d');
    CB.attachInput(canvas);
    var last = performance.now();
    function frame(now) {
      var dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!state.sceneMode) CB.update(dt);
      CB.draw(ctx, state.sceneMode ? 1000 : now);
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
    canvas.focus();
  };

  CB.startStage = startStage;
  CB.beginActivation = beginActivation;
  CB.buildStage = buildStage;

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', CB.boot);
    } else CB.boot();
  }
})(window.CB = window.CB || {});
