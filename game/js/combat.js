/* Cinder Banner Tactics — combat math and resolution.
   forecast() is pure: the UI shows exactly what resolveAttack() rolls.
   Misses always carry a human-readable reason (forest cover, high
   ground, a shield wall) so the player learns the terrain rules. */
(function (CB) {
  'use strict';

  /* Deterministic per-battle RNG (mulberry32) so scenes and tests are
     reproducible; real battles seed from the clock. */
  CB.makeRng = function (seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };

  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

  /* One strike's numbers: damage if it lands, hit %, crit %.
     opts: {powerBonus, critBonus, ignoreCover, fromX, fromY} — fromX/Y
     lets the forecast price a move-then-attack before committing. */
  CB.strikeForecast = function (state, attacker, defender, opts) {
    opts = opts || {};
    var ax = opts.fromX !== undefined ? opts.fromX : attacker.x;
    var ay = opts.fromY !== undefined ? opts.fromY : attacker.y;
    var atkTerrain = CB.TERRAIN[state.tiles[ay][ax]];
    var defTerrain = CB.TERRAIN[state.tiles[defender.y][defender.x]];
    var coverAvoid = opts.ignoreCover ? 0 : defTerrain.avoid;
    var damage = Math.max(1,
      attacker.atk + atkTerrain.atk + (opts.powerBonus || 0) -
      (defender.defStat + defTerrain.def + (defender.statuses.shield ? 4 : 0)));
    var hit = clamp(attacker.def.hit - coverAvoid +
      (attacker.level - defender.level) * 2, 5, 100);
    var crit = clamp(attacker.def.crit + (opts.critBonus || 0) +
      (attacker.classKey === 'rogue' && CB.isBackstab(attacker, defender) ? 30 : 0), 0, 80);
    return {
      damage: damage, hit: hit, crit: crit,
      expected: damage * hit / 100 * (1 + crit / 100 * 0.5),
      lethal: damage >= defender.hp,
      coverName: coverAvoid >= 10 ? defTerrain.name : null,
      backstab: attacker.classKey === 'rogue' && CB.isBackstab(attacker, defender)
    };
  };

  /* Full exchange forecast including the defender's counterattack. */
  CB.forecast = function (state, attacker, defender, opts) {
    var strike = CB.strikeForecast(state, attacker, defender, opts);
    var counter = null;
    var range = CB.weaponRange(state, defender);
    var dist = CB.manhattan(
      opts && opts.fromX !== undefined ? opts.fromX : attacker.x,
      opts && opts.fromY !== undefined ? opts.fromY : attacker.y,
      defender.x, defender.y);
    if (defender.def.heals && defender.side === attacker.side) counter = null;
    else if (dist >= range[0] && dist <= range[1] && !strike.lethal) {
      counter = CB.strikeForecast(state, defender, attacker, {});
    }
    return { strike: strike, counter: counter };
  };

  function missReason(state, defender, forecast) {
    if (defender.statuses.shield) return 'Shield Wall turned the blow!';
    if (forecast.coverName === 'Forest') return 'Missed — forest cover!';
    if (forecast.coverName === 'Hill') return 'Missed — high ground!';
    if (forecast.coverName === 'Ruin') return 'Missed — broken walls!';
    if (forecast.coverName === 'Fort' || forecast.coverName === 'Throne') {
      return 'Missed — fortifications!';
    }
    return 'Missed — dodged!';
  }

  /* Roll one strike. Returns an event the renderer animates:
     {kind:'hit'|'crit'|'miss', damage, text, killed} */
  CB.rollStrike = function (state, attacker, defender, opts) {
    var f = CB.strikeForecast(state, attacker, defender, opts);
    CB.faceToward(attacker, defender.x, defender.y);
    if (state.rng() * 100 >= f.hit) {
      return { kind: 'miss', damage: 0, killed: false, forecast: f,
               text: missReason(state, defender, f) };
    }
    var crit = state.rng() * 100 < f.crit;
    var damage = crit ? Math.round(f.damage * 1.5) : f.damage;
    defender.hp = Math.max(0, defender.hp - damage);
    defender.flash = 1;
    attacker.stats.dealt += damage;
    defender.stats.taken += damage;
    var killed = defender.hp <= 0;
    if (killed) {
      defender.alive = false;
      attacker.stats.kills++;
    }
    return { kind: crit ? 'crit' : 'hit', damage: damage, killed: killed, forecast: f,
             text: crit ? 'CRIT ' + damage + '!' : '-' + damage };
  };

  /* Attack + counterattack. Events are returned in order for animation. */
  CB.resolveAttack = function (state, attacker, defender, opts) {
    var events = [];
    var first = CB.rollStrike(state, attacker, defender, opts);
    first.actor = attacker; first.target = defender;
    events.push(first);
    if (!first.killed) {
      var range = CB.weaponRange(state, defender);
      var dist = CB.manhattan(attacker.x, attacker.y, defender.x, defender.y);
      if (dist >= range[0] && dist <= range[1]) {
        var counter = CB.rollStrike(state, defender, attacker, {});
        counter.actor = defender; counter.target = attacker; counter.isCounter = true;
        events.push(counter);
      }
    }
    return events;
  };

  /* Fixed-damage area ability (volley / meteor / cleave / slam).
     Friendly fire is off: only the caster's enemies are hurt. */
  CB.resolveArea = function (state, caster, cx, cy, ability) {
    var events = [];
    CB.areaTiles(cx, cy, ability.radius || 1).forEach(function (t) {
      var victim = CB.unitAt(state, t.x, t.y);
      if (!victim || victim.side === caster.side) return;
      var terrain = CB.TERRAIN[state.tiles[t.y][t.x]];
      var damage = Math.max(1, ability.power - Math.floor(terrain.def / 2));
      victim.hp = Math.max(0, victim.hp - damage);
      victim.flash = 1;
      caster.stats.dealt += damage;
      victim.stats.taken += damage;
      var killed = victim.hp <= 0;
      if (killed) { victim.alive = false; caster.stats.kills++; }
      if (!killed && ability === CB.ABILITIES.meteor) CB.addStatus(victim, 'burn', 2);
      events.push({ kind: 'aoe', actor: caster, target: victim, damage: damage,
                    killed: killed, text: '-' + damage });
    });
    return events;
  };

  CB.applyHeal = function (state, healer, target, amount) {
    var healed = Math.min(amount, target.maxHp - target.hp);
    target.hp += healed;
    healer.stats.healed += healed;
    return { kind: 'heal', actor: healer, target: target, damage: -healed,
             killed: false, text: '+' + healed + ' HP' };
  };

  /* Start-of-turn upkeep: terrain healing, poison/burn ticks,
     cooldown and status countdown. Returns events for floating text. */
  CB.startOfTurn = function (state, unit) {
    var events = [];
    var terrain = CB.TERRAIN[state.tiles[unit.y][unit.x]];
    if (terrain.heal && unit.hp < unit.maxHp) {
      var healed = Math.min(terrain.heal, unit.maxHp - unit.hp);
      unit.hp += healed;
      events.push({ kind: 'heal', target: unit, damage: -healed, killed: false,
                    text: terrain.name + ' +' + healed });
    }
    [['poison', 3], ['burn', 4]].forEach(function (pair) {
      if (unit.statuses[pair[0]] > 0 && unit.alive) {
        unit.hp = Math.max(0, unit.hp - pair[1]);
        unit.flash = 1;
        var killed = unit.hp <= 0;
        if (killed) unit.alive = false;
        events.push({ kind: pair[0], target: unit, damage: pair[1], killed: killed,
                      text: CB.STATUSES[pair[0]].name + ' -' + pair[1] });
      }
    });
    Object.keys(unit.statuses).forEach(function (k) {
      unit.statuses[k]--;
      if (unit.statuses[k] <= 0) delete unit.statuses[k];
    });
    if (unit.cooldown > 0) unit.cooldown--;
    unit.movedTiles = 0;
    return events;
  };

  /* Has the stage ended? Returns 'victory' | 'defeat' | null. */
  CB.battleOutcome = function (state) {
    if (CB.livingUnits(state, 'player').length === 0) return 'defeat';
    if (state.stage.objectiveKind === 'boss') {
      var bossAlive = state.units.some(function (u) { return u.def.boss && u.alive; });
      return bossAlive ? null : 'victory';
    }
    return CB.livingUnits(state, 'enemy').length === 0 ? 'victory' : null;
  };

  /* Initiative order for a round: speed desc, heroes win ties. */
  CB.initiativeOrder = function (state) {
    return CB.livingUnits(state).slice().sort(function (a, b) {
      if (b.def.spd !== a.def.spd) return b.def.spd - a.def.spd;
      if (a.side !== b.side) return a.side === 'player' ? -1 : 1;
      return a.id - b.id;
    });
  };
})(window.CB = window.CB || {});
