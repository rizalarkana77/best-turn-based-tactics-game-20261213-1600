/* Cinder Banner Tactics — the three campaign stages.
   Each map is 12x9 tiles written as terrain characters (see data.js):
   . plain  = road  F forest  H hill  T fort  R ruin  ~ river  B bridge  K throne
   Heroes always enter from the south; the enemy holds the north. */
(function (CB) {
  'use strict';

  CB.STAGES = [
    {
      id: 'ember-ford',
      title: 'Stage 1 — Ember Ford',
      objective: 'Defeat all enemies',
      objectiveKind: 'rout',
      par: 7,
      intro: 'Raiders burned the ford villages at dawn. Cross the bridge, ' +
             'use the forest cover, and drive them from the north bank.',
      rows: [
        'F..H....H..F',
        '..F..R...F..',
        '.H..F..T..H.',
        '~~~~~B~~~~~~',
        '..F.===.F...',
        '...H=..=H...',
        'F...=.F=...F',
        '..R.====.R..',
        '...F....F...'
      ],
      heroes: [
        ['knight', 5, 7], ['cavalry', 4, 8], ['archer', 6, 8],
        ['mage', 7, 7], ['cleric', 5, 8], ['rogue', 3, 7]
      ],
      enemies: [
        ['raider', 3, 1], ['raider', 8, 1], ['brute', 6, 2],
        ['darkArcher', 3, 0], ['warlock', 9, 2], ['raider', 5, 1]
      ]
    },
    {
      id: 'ruins-of-vhal',
      title: 'Stage 2 — Ruins of Vhal',
      objective: 'Defeat all enemies',
      objectiveKind: 'rout',
      par: 9,
      intro: 'Cultists nest in the drowned ruins east of the river. The ' +
             'bridge is a killing lane — soften it with volleys and meteor fire.',
      rows: [
        'R.F..~~.H.FR',
        '...R.~~..R..',
        'F.H..~~F..H.',
        '....TBB.....',
        '.R.F.~~.F.R.',
        '..H..~~..H..',
        'F..R.~~R...F',
        '.....~~.T...',
        'R.F.H~~H.F.R'
      ],
      heroes: [
        ['knight', 3, 3], ['cavalry', 2, 5], ['archer', 1, 4],
        ['mage', 2, 3], ['cleric', 1, 5], ['rogue', 3, 6]
      ],
      enemies: [
        ['cultist', 8, 2], ['warlock', 10, 3], ['brute', 8, 4],
        ['darkArcher', 9, 1], ['darkArcher', 8, 6], ['raider', 9, 5],
        ['cultist', 10, 6]
      ]
    },
    {
      id: 'throne-of-ash',
      title: 'Stage 3 — Throne of Ash',
      objective: 'Defeat Warlord Vex',
      objectiveKind: 'boss',
      par: 10,
      intro: 'Warlord Vex waits on his ash throne, ringed by brutes and ' +
             'hexers. Break the guard, surround him, and end the war.',
      rows: [
        'R..F.K.F...R',
        '..H.R.R.H...',
        'F....=.....F',
        '..R.====.R..',
        '.H..=TT=..H.',
        '..F.=..=.F..',
        'R...=..=...R',
        '..H.====.H..',
        '.F........F.'
      ],
      heroes: [
        ['knight', 5, 7], ['cavalry', 4, 8], ['archer', 6, 8],
        ['mage', 7, 7], ['cleric', 5, 8], ['rogue', 3, 7]
      ],
      enemies: [
        ['warlord', 5, 0], ['brute', 3, 1], ['brute', 7, 1],
        ['darkArcher', 2, 1], ['darkArcher', 8, 1], ['warlock', 4, 2],
        ['cultist', 6, 2], ['raider', 2, 3]
      ]
    }
  ];

  /* Parse a stage definition into a tile grid of terrain keys. */
  CB.parseStageTiles = function (stage) {
    return stage.rows.map(function (row) {
      return row.split('').map(function (ch) { return CB.TERRAIN_CHARS[ch] || 'plain'; });
    });
  };
})(window.CB = window.CB || {});
