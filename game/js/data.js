/* Cinder Banner Tactics — static game data.
   Terrain rules, hero/enemy classes, abilities and status effects.
   Everything balance-related lives here so combat, AI and UI all read
   the same numbers the forecast panel shows the player. */
(function (CB) {
  'use strict';

  /* Terrain: moveCost = movement points to enter (99 = impassable),
     def = damage soaked, avoid = hit-chance penalty for attackers,
     atk = damage bonus for a unit standing here, rangeBonus extends
     ranged weapons, heal = HP restored at the start of the unit's turn. */
  CB.TERRAIN = {
    plain:  { name: 'Plain',  moveCost: 1,  def: 0, avoid: 0,  atk: 0, rangeBonus: 0, heal: 0,
              blurb: 'Open ground. No bonuses.' },
    road:   { name: 'Road',   moveCost: 1,  def: 0, avoid: 5,  atk: 0, rangeBonus: 0, heal: 0,
              blurb: 'Firm footing: +5 avoid.' },
    forest: { name: 'Forest', moveCost: 2,  def: 2, avoid: 20, atk: 0, rangeBonus: 0, heal: 0,
              blurb: 'Cover: +2 DEF, +20 avoid. Slow to cross.' },
    hill:   { name: 'Hill',   moveCost: 2,  def: 1, avoid: 10, atk: 1, rangeBonus: 1, heal: 0,
              blurb: 'High ground: +1 ATK, +1 DEF, +1 range for bows & spells.' },
    fort:   { name: 'Fort',   moveCost: 1,  def: 3, avoid: 10, atk: 0, rangeBonus: 0, heal: 5,
              blurb: 'Stronghold: +3 DEF, +10 avoid, heals 5 HP each turn.' },
    ruin:   { name: 'Ruin',   moveCost: 1,  def: 2, avoid: 15, atk: 0, rangeBonus: 0, heal: 0,
              blurb: 'Broken walls: +2 DEF, +15 avoid.' },
    water:  { name: 'River',  moveCost: 99, def: 0, avoid: 0,  atk: 0, rangeBonus: 0, heal: 0,
              blurb: 'Deep water. Impassable — use the bridge.' },
    bridge: { name: 'Bridge', moveCost: 1,  def: 0, avoid: 0,  atk: 0, rangeBonus: 0, heal: 0,
              blurb: 'A narrow crossing. Hold it or lose it.' },
    throne: { name: 'Throne', moveCost: 1,  def: 3, avoid: 10, atk: 1, rangeBonus: 0, heal: 5,
              blurb: 'Seat of the Ashen Warlord: +3 DEF, +1 ATK, heals 5 HP.' }
  };
  CB.TERRAIN_CHARS = { '.': 'plain', '=': 'road', 'F': 'forest', 'H': 'hill',
                       'T': 'fort', 'R': 'ruin', '~': 'water', 'B': 'bridge', 'K': 'throne' };

  /* Abilities: one signature skill per class, each on a cooldown.
     kind: damage | aoe | heal | buff | debuff. range = [min, max] in tiles. */
  CB.ABILITIES = {
    shieldWall: { name: 'Shield Wall', kind: 'buff', range: [0, 0], cooldown: 3,
                  text: 'Gain Shield (+4 DEF) for 2 turns. Adjacent allies gain it too.' },
    volley:     { name: 'Arrow Volley', kind: 'aoe', range: [2, 3], cooldown: 3, power: 6, radius: 1,
                  text: 'Rain arrows on a 3x3 area: 6 damage, ignores forest cover.' },
    meteor:     { name: 'Meteor', kind: 'aoe', range: [1, 3], cooldown: 4, power: 11, radius: 1,
                  text: 'Call a meteor onto a 3x3 area: 11 damage and sets survivors Burning.' },
    sanctuary:  { name: 'Sanctuary', kind: 'heal', range: [0, 2], cooldown: 3, power: 14,
                  text: 'Restore 14 HP to an ally and cleanse poison and burn.' },
    poisonBlade:{ name: 'Poison Blade', kind: 'damage', range: [1, 1], cooldown: 3, power: 4,
                  text: 'Strike for weapon damage +4 and Poison the target (3 HP/turn).' },
    charge:     { name: 'Cinder Charge', kind: 'damage', range: [1, 1], cooldown: 3, power: 5,
                  text: 'A burning lance charge: weapon damage +5, +25 crit. Move first for full effect.' },
    cleave:     { name: 'Cleave', kind: 'aoe', range: [1, 1], cooldown: 3, power: 7, radius: 1,
                  text: 'A sweeping axe blow hitting every adjacent foe for 7 damage.' },
    hexBolt:    { name: 'Hex Bolt', kind: 'damage', range: [1, 2], cooldown: 3, power: 3,
                  text: 'Dark magic: weapon damage +3 and sets the target Burning.' },
    slam:       { name: 'Ashen Slam', kind: 'aoe', range: [1, 1], cooldown: 4, power: 10, radius: 1,
                  text: 'The Warlord slams the ground: 10 damage to all adjacent foes.' }
  };

  /* Classes. spd drives the initiative turn order (higher acts earlier).
     rng = weapon range [min, max]; hit/crit are base percentages. */
  CB.CLASSES = {
    knight:  { name: 'Knight',  side: 'player', hp: 34, atk: 11, def: 7, mov: 4, spd: 5,
               rng: [1, 1], hit: 92, crit: 5,  weapon: 'Oathblade', ability: 'shieldWall',
               colors: { main: '#2e7f9e', trim: '#e8c15a', skin: '#e8b98d' },
               blurb: 'Armored wall of the banner. Holds bridges and forts.' },
    archer:  { name: 'Archer',  side: 'player', hp: 24, atk: 10, def: 3, mov: 5, spd: 8,
               rng: [2, 3], hit: 88, crit: 12, weapon: 'Longbow', ability: 'volley',
               colors: { main: '#3f8f57', trim: '#d9a441', skin: '#c98a5a' },
               blurb: 'Strikes from 2-3 tiles. Hills stretch the bow to 4.' },
    mage:    { name: 'Mage',    side: 'player', hp: 22, atk: 13, def: 2, mov: 4, spd: 6,
               rng: [1, 2], hit: 90, crit: 8,  weapon: 'Ember Staff', ability: 'meteor',
               colors: { main: '#7a3fa0', trim: '#e8873a', skin: '#f0c8a0' },
               blurb: 'Glass cannon. Meteor clears clustered enemies.' },
    cleric:  { name: 'Cleric',  side: 'player', hp: 26, atk: 7,  def: 4, mov: 5, spd: 7,
               rng: [1, 2], hit: 85, crit: 0,  weapon: 'Dawn Mace', ability: 'sanctuary',
               heals: 12,
               colors: { main: '#e8e0cc', trim: '#e8c15a', skin: '#8a5a3b' },
               blurb: 'Heals 12 HP with a basic action; Sanctuary mends 14 and cleanses.' },
    rogue:   { name: 'Rogue',   side: 'player', hp: 25, atk: 10, def: 3, mov: 6, spd: 10,
               rng: [1, 1], hit: 94, crit: 18, weapon: 'Twin Fangs', ability: 'poisonBlade',
               colors: { main: '#33404f', trim: '#9fd8c9', skin: '#d9a878' },
               blurb: 'Fastest on the field. Attacks from behind a foe\'s facing: +30 crit.' },
    cavalry: { name: 'Cavalry', side: 'player', hp: 30, atk: 12, def: 5, mov: 7, spd: 9,
               rng: [1, 1], hit: 90, crit: 10, weapon: 'Cinder Lance', ability: 'charge',
               colors: { main: '#b0532e', trim: '#e8c15a', skin: '#e8b98d' },
               blurb: 'Seven tiles of thunder. Charge rewards a long run-up.' },

    raider:    { name: 'Raider',    side: 'enemy', hp: 26, atk: 10, def: 3, mov: 5, spd: 6,
                 rng: [1, 1], hit: 88, crit: 6,  weapon: 'Hand Axe', ability: null,
                 colors: { main: '#8e3b34', trim: '#5a2c28', skin: '#c98a5a' },
                 blurb: 'Ashen raider. Rushes the nearest hero.' },
    brute:     { name: 'Brute',     side: 'enemy', hp: 40, atk: 12, def: 5, mov: 4, spd: 3,
                 rng: [1, 1], hit: 82, crit: 5,  weapon: 'War Axe', ability: 'cleave',
                 colors: { main: '#6e2f2a', trim: '#3d1d1a', skin: '#a8764f' },
                 blurb: 'Slow mountain of muscle. Do not stand next to it in a group.' },
    darkArcher:{ name: 'Dark Archer', side: 'enemy', hp: 22, atk: 10, def: 2, mov: 5, spd: 8,
                 rng: [2, 3], hit: 86, crit: 10, weapon: 'Ash Bow', ability: null,
                 colors: { main: '#4a3040', trim: '#b03a4a', skin: '#d9b48f' },
                 blurb: 'Picks off wounded heroes from the treeline.' },
    warlock:   { name: 'Warlock',   side: 'enemy', hp: 23, atk: 12, def: 2, mov: 4, spd: 6,
                 rng: [1, 2], hit: 88, crit: 6,  weapon: 'Hex Rod', ability: 'hexBolt',
                 colors: { main: '#3a2a52', trim: '#c94f6d', skin: '#cbb59a' },
                 blurb: 'Hex Bolt leaves heroes Burning. Kill it fast.' },
    cultist:   { name: 'Cultist',   side: 'enemy', hp: 24, atk: 9,  def: 3, mov: 5, spd: 7,
                 rng: [1, 1], hit: 90, crit: 14, weapon: 'Ritual Knife', ability: 'poisonBlade',
                 colors: { main: '#51304a', trim: '#8e6db8', skin: '#e0c0a0' },
                 blurb: 'A poisoned knife and a fanatic\'s grin.' },
    warlord:   { name: 'Warlord Vex', side: 'enemy', hp: 54, atk: 13, def: 6, mov: 4, spd: 5,
                 rng: [1, 1], hit: 90, crit: 10, weapon: 'Ashen Greatsword', ability: 'slam',
                 boss: true,
                 colors: { main: '#571f24', trim: '#e8873a', skin: '#b98a68' },
                 blurb: 'The Ashen Warlord. Defeat him to end the campaign.' }
  };

  /* Status effects tick at the start of the afflicted unit's turn. */
  CB.STATUSES = {
    poison: { name: 'Poison', icon: '☠', color: '#7ed957', text: 'Loses 3 HP at turn start.' },
    burn:   { name: 'Burning', icon: '♨', color: '#ff8c42', text: 'Loses 4 HP at turn start.' },
    shield: { name: 'Shield', icon: '⛨', color: '#7ec8e3', text: '+4 DEF while it lasts.' },
    haste:  { name: 'Haste', icon: '»', color: '#ffe066', text: '+2 movement while it lasts.' }
  };

  CB.HERO_NAMES = { knight: 'Ser Branna', archer: 'Wren', mage: 'Odile',
                    cleric: 'Mother Sefa', rogue: 'Pell', cavalry: 'Captain Rook' };
})(window.CB = window.CB || {});
