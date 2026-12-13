/* Cinder Banner Tactics — unit instances.
   A unit wraps a class definition with position, HP, cooldowns,
   status effects, facing (for rogue backstabs) and battle statistics. */
(function (CB) {
  'use strict';

  var nextId = 1;

  CB.makeUnit = function (classKey, x, y, opts) {
    opts = opts || {};
    var def = CB.CLASSES[classKey];
    var growth = opts.growth || 0; // campaign stages survived
    return {
      id: nextId++,
      classKey: classKey,
      def: def,
      name: opts.name || CB.HERO_NAMES[classKey] || def.name,
      side: def.side,
      x: x, y: y,
      px: x, py: y,               // render position (tiles, fractional while animating)
      facing: def.side === 'player' ? 'N' : 'S',
      level: 1 + growth,
      maxHp: def.hp + growth * 3,
      hp: def.hp + growth * 3,
      atk: def.atk + growth,
      defStat: def.def + Math.floor(growth / 2),
      alive: true,
      acted: false,               // has finished this round's activation
      movedTiles: 0,              // tiles moved this activation (charge bonus)
      cooldown: 0,                // ability cooldown in own turns
      statuses: {},               // key -> turns remaining
      flash: 0,                   // hit-flash timer for rendering
      bobSeed: (nextId * 37) % 100 / 100,
      stats: { dealt: 0, taken: 0, kills: 0, healed: 0 }
    };
  };

  CB.resetUnitIds = function () { nextId = 1; };

  CB.unitAt = function (state, x, y) {
    for (var i = 0; i < state.units.length; i++) {
      var u = state.units[i];
      if (u.alive && u.x === x && u.y === y) return u;
    }
    return null;
  };

  CB.livingUnits = function (state, side) {
    return state.units.filter(function (u) {
      return u.alive && (!side || u.side === side);
    });
  };

  CB.effectiveMove = function (unit) {
    return unit.def.mov + (unit.statuses.haste ? 2 : 0);
  };

  CB.effectiveDef = function (state, unit) {
    var terrain = CB.TERRAIN[state.tiles[unit.y][unit.x]];
    return unit.defStat + terrain.def + (unit.statuses.shield ? 4 : 0);
  };

  /* Weapon range, stretched by high ground for bows and spells. */
  CB.weaponRange = function (state, unit) {
    var terrain = CB.TERRAIN[state.tiles[unit.y][unit.x]];
    var bonus = unit.def.rng[1] > 1 ? terrain.rangeBonus : 0;
    return [unit.def.rng[0], unit.def.rng[1] + bonus];
  };

  CB.abilityReady = function (unit) {
    return !!unit.def.ability && unit.cooldown <= 0;
  };

  CB.addStatus = function (unit, key, turns) {
    unit.statuses[key] = Math.max(unit.statuses[key] || 0, turns);
  };

  CB.statusList = function (unit) {
    return Object.keys(unit.statuses).filter(function (k) { return unit.statuses[k] > 0; });
  };

  /* Direction a unit faces after moving/attacking toward (tx, ty). */
  CB.faceToward = function (unit, tx, ty) {
    var dx = tx - unit.x, dy = ty - unit.y;
    if (Math.abs(dx) > Math.abs(dy)) unit.facing = dx > 0 ? 'E' : 'W';
    else if (dy !== 0) unit.facing = dy > 0 ? 'S' : 'N';
  };

  /* Is the attacker striking from behind the defender's facing? */
  CB.isBackstab = function (attacker, defender) {
    var dx = attacker.x - defender.x, dy = attacker.y - defender.y;
    if (defender.facing === 'N') return dy > 0;
    if (defender.facing === 'S') return dy < 0;
    if (defender.facing === 'E') return dx < 0;
    return dx > 0; // facing W
  };
})(window.CB = window.CB || {});
