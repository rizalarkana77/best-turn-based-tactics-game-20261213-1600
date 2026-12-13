/* Cinder Banner Tactics — deterministic showcase scenes.
   ?scene=cover|forecast|ability|victory rebuilds a real mid-battle
   state through the same state machine the player uses (no mock UI),
   so screenshots always show the actual game. Scene mode freezes
   animation timers for a stable frame. */
(function (CB) {
  'use strict';

  function find(state, classKey, nth) {
    var seen = 0;
    for (var i = 0; i < state.units.length; i++) {
      if (state.units[i].classKey === classKey) {
        if (seen === (nth || 0)) return state.units[i];
        seen++;
      }
    }
    return null;
  }

  function place(unit, x, y, hp) {
    unit.x = x; unit.y = y; unit.px = x; unit.py = y;
    if (hp !== undefined) unit.hp = hp;
    return unit;
  }

  function setupBattle(stageIndex, round) {
    var state = CB.state;
    CB.buildStage(stageIndex);
    state.screen = 'battle';
    state.sceneMode = true;
    state.rng = CB.makeRng(20261213);
    state.round = round;
    state.log = [];
    return state;
  }

  /* Make `unit` the active hero with a believable turn-order strip:
     faster units before it have already acted this round. */
  function setActive(state, unit) {
    state.queue = CB.initiativeOrder(state);
    state.queueIndex = state.queue.indexOf(unit);
    state.queue.forEach(function (u, i) { u.acted = i < state.queueIndex; });
    unit.acted = false;
    state.activeUnit = unit;
    state.phase = 'player';
    state.mode = 'move';
    state.cursor = { x: unit.x, y: unit.y };
    state.hover = null;
    state.inspected = null;
    state.pendingTarget = null;
    state.movedThisTurn = false;
  }

  var SCENES = {
    /* The cover shot: bridge clash, move range + attack brackets +
       path preview + turn order + objective all on screen at once. */
    cover: function () {
      var state = setupBattle(0, 3);
      place(find(state, 'knight'), 5, 4, 26);
      CB.addStatus(find(state, 'knight'), 'shield', 2);
      place(find(state, 'cavalry'), 4, 5, 22);
      var archer = place(find(state, 'archer'), 6, 5, 24);
      place(find(state, 'mage'), 7, 6, 19);
      place(find(state, 'cleric'), 5, 6, 26);
      place(find(state, 'rogue'), 6, 4, 21);
      place(find(state, 'brute'), 5, 2, 29);
      var raider = place(find(state, 'raider', 0), 4, 2, 14);
      CB.addStatus(raider, 'poison', 2);
      place(find(state, 'raider', 1), 7, 2, 26);
      place(find(state, 'raider', 2), 5, 1, 18);
      place(find(state, 'darkArcher'), 6, 1, 22);
      place(find(state, 'warlock'), 8, 2, 23);
      setActive(state, archer);
      state.hover = { x: 7, y: 4 };
      state.cursor = { x: 7, y: 4 };
      CB.log('Ser Branna holds the bridge with Shield Wall.');
      CB.log('Pell poisons a raider: ☠ Poisoned.');
      CB.log('Wren to act — blue tiles move, red brackets strike.');
      CB.spawnFloater(state, find(state, 'brute'), '-9', '#ff8a7a', false);
    },

    /* Damage forecast before committing: knight vs brute on the bridge. */
    forecast: function () {
      var state = setupBattle(0, 4);
      var knight = place(find(state, 'knight'), 5, 4, 24);
      CB.addStatus(knight, 'shield', 2);
      place(find(state, 'rogue'), 4, 4, 25);
      place(find(state, 'archer'), 6, 6, 17);
      place(find(state, 'mage'), 7, 5, 22);
      place(find(state, 'cleric'), 5, 6, 26);
      place(find(state, 'cavalry'), 3, 5, 30);
      var brute = place(find(state, 'brute'), 5, 3, 18);
      CB.addStatus(brute, 'burn', 1);
      place(find(state, 'raider', 0), 4, 2, 20);
      place(find(state, 'raider', 1), 8, 1, 26);
      place(find(state, 'raider', 2), 6, 2, 11);
      place(find(state, 'darkArcher'), 6, 1, 22);
      place(find(state, 'warlock'), 7, 2, 23);
      setActive(state, knight);
      state.mode = 'action';
      state.movedThisTurn = true;
      state.pendingTarget = brute;
      state.inspected = brute;
      state.cursor = { x: 5, y: 3 };
      state.hover = { x: 5, y: 3 };
      CB.log('Odile\'s Meteor sets the Brute Burning.');
      CB.log('Ser Branna steps onto the road, shield raised.');
      CB.log('Forecast locked — click the Brute again to strike.');
    },

    /* Mage aiming Meteor at a clustered enemy group in the ruins. */
    ability: function () {
      var state = setupBattle(1, 5);
      var mage = place(find(state, 'mage'), 4, 3, 22);
      var knight = place(find(state, 'knight'), 4, 4, 28);
      CB.addStatus(knight, 'shield', 1);
      place(find(state, 'archer'), 2, 3, 24);
      place(find(state, 'cleric'), 3, 5, 20);
      place(find(state, 'rogue'), 4, 5, 25);
      place(find(state, 'cavalry'), 2, 6, 26);
      var brute = place(find(state, 'brute'), 7, 3, 35);
      CB.addStatus(brute, 'burn', 2);
      place(find(state, 'cultist', 0), 8, 2, 24);
      var raider = place(find(state, 'raider'), 8, 4, 19);
      CB.addStatus(raider, 'poison', 1);
      place(find(state, 'warlock'), 8, 3, 23);
      place(find(state, 'darkArcher', 0), 9, 1, 22);
      place(find(state, 'darkArcher', 1), 8, 6, 16);
      place(find(state, 'cultist', 1), 10, 6, 24);
      setActive(state, mage);
      state.mode = 'target';
      state.targetKind = 'ability';
      state.hover = { x: 7, y: 3 };
      state.cursor = { x: 7, y: 3 };
      CB.log('Cultists cluster on the east bridge…');
      CB.log('Odile raises the Ember Staff — Meteor ready!');
      CB.log('Orange tiles: everyone caught in the blast.');
    },

    /* Stage-clear report card over the won battlefield. */
    victory: function () {
      var state = setupBattle(0, 6);
      var heroes = [
        ['knight', 5, 2, 21, 34, 2], ['archer', 6, 4, 17, 28, 1],
        ['mage', 7, 4, 22, 41, 2], ['cleric', 5, 4, 26, 9, 0],
        ['rogue', 4, 2, 14, 26, 1], ['cavalry', 6, 2, 19, 30, 0]
      ];
      heroes.forEach(function (h) {
        var u = place(find(state, h[0]), h[1], h[2], h[3]);
        u.stats.dealt = h[4];
        u.stats.kills = h[5];
      });
      find(state, 'cleric').stats.healed = 24;
      state.units.forEach(function (u) {
        if (u.side === 'enemy') { u.alive = false; u.hp = 0; }
      });
      state.queue = CB.initiativeOrder(state);
      state.activeUnit = find(state, 'archer');
      state.screen = 'victory';
      CB.log('The north bank is ours. Ember Ford is free!');
    }
  };

  CB.applyScene = function (name) {
    if (SCENES[name]) SCENES[name]();
  };
})(window.CB = window.CB || {});
