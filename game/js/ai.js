/* Cinder Banner Tactics — enemy AI.
   For each activation the AI scores every reachable tile against every
   hero it could strike from there: expected damage, kill bonuses,
   focus-fire on the wounded, terrain cover, and the danger of hero
   counter-threats. Abilities fire when they clearly pay off. */
(function (CB) {
  'use strict';

  function dangerAt(state, unit, x, y) {
    /* Rough incoming damage if heroes get to swing at this tile. */
    var danger = 0;
    var savedX = unit.x, savedY = unit.y;
    unit.x = x; unit.y = y;
    CB.livingUnits(state, 'player').forEach(function (hero) {
      var reach = CB.effectiveMove(hero) + hero.def.rng[1];
      if (CB.manhattan(hero.x, hero.y, x, y) <= reach) {
        var f = CB.strikeForecast(state, hero, unit, {});
        danger += f.expected * 0.55;
        if (f.lethal) danger += 14;
      }
    });
    unit.x = savedX; unit.y = savedY;
    return danger;
  }

  function bestStrikeFrom(state, unit, x, y) {
    var terrain = CB.TERRAIN[state.tiles[y][x]];
    var bonus = unit.def.rng[1] > 1 ? terrain.rangeBonus : 0;
    var range = [unit.def.rng[0], unit.def.rng[1] + bonus];
    var best = null;
    CB.livingUnits(state, 'player').forEach(function (hero) {
      var d = CB.manhattan(x, y, hero.x, hero.y);
      if (d < range[0] || d > range[1]) return;
      var f = CB.strikeForecast(state, unit, hero, { fromX: x, fromY: y });
      var score = f.expected * 2.2;
      if (f.lethal && f.hit >= 60) score += 34;          // secure the kill
      score += (1 - hero.hp / hero.maxHp) * 9;            // focus the wounded
      if (hero.classKey === 'cleric') score += 6;         // kill the healer
      if (hero.classKey === 'mage') score += 4;
      /* Price the counterattack we would eat. */
      var heroRange = CB.weaponRange(state, hero);
      if (d >= heroRange[0] && d <= heroRange[1] && !f.lethal) {
        var savedX = unit.x, savedY = unit.y;
        unit.x = x; unit.y = y;
        score -= CB.strikeForecast(state, hero, unit, {}).expected * 0.8;
        unit.x = savedX; unit.y = savedY;
      }
      if (!best || score > best.score) best = { target: hero, score: score, forecast: f };
    });
    return best;
  }

  /* Area abilities: worth it when 2+ heroes would be caught. */
  function areaPlan(state, unit, moves) {
    var ability = CB.ABILITIES[unit.def.ability];
    if (!ability || ability.kind !== 'aoe' || !CB.abilityReady(unit)) return null;
    var best = null;
    Object.keys(moves).forEach(function (k) {
      var m = moves[k];
      var adjacent = CB.livingUnits(state, 'player').filter(function (hero) {
        return CB.manhattan(m.x, m.y, hero.x, hero.y) <= 1;
      });
      if (adjacent.length >= 2) {
        var score = adjacent.length * ability.power * 2 + 10;
        if (!best || score > best.score) {
          best = { score: score, move: m,
                   action: { type: 'ability', tx: m.x, ty: m.y } };
        }
      }
    });
    return best;
  }

  /* Returns {move:{x,y,path}, action:{type, target?, tx?, ty?}}. */
  CB.planEnemyActivation = function (state, unit) {
    var moves = CB.movementRange(state, unit);
    var area = areaPlan(state, unit, moves);
    var best = null;

    Object.keys(moves).forEach(function (k) {
      var m = moves[k];
      var terrain = CB.TERRAIN[state.tiles[m.y][m.x]];
      var strike = bestStrikeFrom(state, unit, m.x, m.y);
      var nearest = 99;
      CB.livingUnits(state, 'player').forEach(function (hero) {
        nearest = Math.min(nearest, CB.manhattan(m.x, m.y, hero.x, hero.y));
      });
      var score = 0;
      if (strike) score += strike.score;
      else score -= nearest * 2.1;                       // advance on the heroes
      score += terrain.def * 1.7 + terrain.avoid * 0.06; // prefer cover
      if (terrain.heal) score += 4;
      if (unit.def.boss && state.tiles[m.y][m.x] === 'throne') score += 8;
      score -= dangerAt(state, unit, m.x, m.y) * (unit.hp < unit.maxHp * 0.35 ? 0.8 : 0.32);
      score -= m.cost * 0.12;                            // mild preference to stay put
      if (!best || score > best.score) {
        best = { score: score, move: m,
                 action: strike ? { type: 'attack', target: strike.target }
                                : { type: 'wait' } };
      }
    });

    if (area && area.score > best.score) return area;

    /* Single-target abilities upgrade a plain attack when ready. */
    if (best.action.type === 'attack' && CB.abilityReady(unit)) {
      var ability = CB.ABILITIES[unit.def.ability];
      if (ability && ability.kind === 'damage') {
        best.action = { type: 'ability', target: best.action.target };
      }
    }
    return best;
  };
})(window.CB = window.CB || {});
