/** The fight plane is deliberately separate from the parallax artwork. */
export const W = 960,
  H = 540,
  TOP = 331,
  BOTTOM = 489
export const LOCKS = [0, 842, 1690, 2540, 3390, 4240] as const
export const ROAD = LOCKS[5] + W
export const GUN_X = LOCKS[2] + 75

export const CREW = {
  boxer: { name: 'Bruiser', hp: 58, power: 8, speed: 118, reach: 86, warn: 33, body: 138 },
  rush: { name: 'Runner', hp: 47, power: 7, speed: 163, reach: 96, warn: 28, body: 135 },
  iron: { name: 'Wrecker', hp: 78, power: 12, speed: 98, reach: 124, warn: 40, body: 146 },
  shooter: { name: 'Lookout', hp: 49, power: 9, speed: 106, reach: 420, warn: 50, body: 138 },
  ox: { name: 'Rook', hp: 366, power: 17, speed: 110, reach: 117, warn: 38, body: 177 },
  razor: { name: 'Switch', hp: 416, power: 14, speed: 174, reach: 120, warn: 29, body: 154 },
  king: { name: 'Kiln', hp: 490, power: 17, speed: 142, reach: 103, warn: 31, body: 162 },
  wild: { name: 'Wild card', hp: 44, power: 9, speed: 178, reach: 115, warn: 27, body: 137 },
  chime: { name: 'Chime', hp: 510, power: 18, speed: 114, reach: 120, warn: 36, body: 174 },
  sable: { name: 'Sable', hp: 548, power: 15, speed: 176, reach: 126, warn: 27, body: 154 },
  voss: { name: 'Voss', hp: 735, power: 17, speed: 149, reach: 119, warn: 31, body: 168 },
} as const
export type Foe = keyof typeof CREW
export type Boss = 'ox' | 'razor' | 'king' | 'chime' | 'sable' | 'voss'
export type Mob = Exclude<Foe, Boss>
export type Skin = Foe | 'hero'
export type Drop = 'med' | 'credit' | 'sidearm'
export const HERO = { name: 'Kade', body: 145, maxHp: 160, tiers: [0, 16, 45, 86] }
export const FURNITURE = [
  'Park bench',
  'Iron bin',
  'Boathouse crate',
  'Café set',
  'Bollard',
  'City bin',
  'Market crate',
  'Oil drum',
  'Pallets',
  'Brewery crate',
  'Alley bin',
]
export type District = {
  name: string
  time: string
  boss: Boss
  accent: string
  weather: 'motes' | 'rain' | 'haze' | 'leaves' | 'embers' | 'dawn'
  places: string[]
  ammo: number
  waves: Mob[][][]
  props: [number, number, number, Exclude<Drop, 'sidearm'>][]
}

export const DISTRICTS: District[] = [
  {
    name: 'Handsworth Park',
    time: '18:42',
    boss: 'ox',
    accent: '#ffbf45',
    weather: 'motes',
    places: ['Grove Lane', 'Broad Walk', 'Boathouse', 'The Bandstand'],
    ammo: 9,
    waves: [
      [
        ['boxer', 'rush'],
        ['boxer', 'boxer'],
      ],
      [
        ['iron', 'rush', 'boxer'],
        ['rush', 'iron'],
      ],
      [
        ['shooter', 'shooter'],
        ['boxer', 'shooter', 'rush'],
      ],
      [],
    ],
    props: [
      [0, 436, 350, 'credit'],
      [1, 826, 454, 'med'],
      [2, 1140, 373, 'credit'],
      [0, 1540, 471, 'med'],
      [2, 2024, 348, 'med'],
      [1, 2477, 464, 'credit'],
      [2, 2850, 375, 'med'],
      [0, 3288, 465, 'credit'],
    ],
  },
  {
    name: 'The Bullring',
    time: '20:16',
    boss: 'razor',
    accent: '#63ddff',
    weather: 'rain',
    places: ['West Mall', 'Rotunda', 'The Skyplane', 'St Martin’s Square'],
    ammo: 11,
    waves: [
      [
        ['rush', 'boxer', 'rush'],
        ['iron', 'boxer'],
      ],
      [
        ['rush', 'iron', 'boxer'],
        ['iron', 'rush', 'rush'],
      ],
      [
        ['shooter', 'rush', 'shooter'],
        ['iron', 'shooter', 'shooter'],
      ],
      [],
    ],
    props: [
      [3, 485, 349, 'credit'],
      [4, 855, 463, 'med'],
      [5, 1120, 378, 'med'],
      [6, 1550, 474, 'credit'],
      [4, 1975, 353, 'med'],
      [6, 2420, 458, 'credit'],
      [3, 2860, 351, 'med'],
      [5, 3300, 468, 'med'],
    ],
  },
  {
    name: 'Digbeth',
    time: '00:08',
    boss: 'king',
    accent: '#fc6caa',
    weather: 'haze',
    places: ['Bordesley Viaduct', 'Floodgate Street', 'Gibb Street', 'Custard Factory'],
    ammo: 13,
    waves: [
      [
        ['iron', 'rush', 'boxer'],
        ['rush', 'boxer', 'rush'],
      ],
      [
        ['iron', 'boxer', 'iron'],
        ['rush', 'iron', 'rush'],
      ],
      [
        ['shooter', 'shooter', 'rush'],
        ['iron', 'shooter', 'boxer', 'shooter'],
      ],
      [],
    ],
    props: [
      [7, 436, 348, 'credit'],
      [8, 846, 460, 'med'],
      [9, 1076, 470, 'credit'],
      [10, 1525, 366, 'med'],
      [7, 2070, 456, 'med'],
      [8, 2450, 345, 'credit'],
      [9, 2805, 468, 'med'],
      [10, 3275, 374, 'med'],
    ],
  },
  {
    name: 'Erdington',
    time: '01:17',
    boss: 'chime',
    accent: '#60edcb',
    weather: 'leaves',
    places: ['Orphanage Road', 'High Street', 'Wilton Market', 'The Clock Tower'],
    ammo: 12,
    waves: [
      [
        ['wild', 'boxer'],
        ['wild', 'rush', 'iron'],
      ],
      [
        ['iron', 'iron'],
        ['boxer', 'wild', 'rush'],
      ],
      [
        ['shooter', 'wild', 'shooter'],
        ['iron', 'shooter', 'boxer'],
      ],
      [],
    ],
    props: [
      [0, 432, 345, 'credit'],
      [5, 842, 466, 'med'],
      [6, 1125, 371, 'med'],
      [4, 1514, 473, 'credit'],
      [8, 2042, 354, 'credit'],
      [6, 2426, 457, 'med'],
      [1, 2816, 470, 'med'],
      [0, 3276, 353, 'med'],
    ],
  },
  {
    name: 'Ladypool Road',
    time: '02:35',
    boss: 'sable',
    accent: '#ff9871',
    weather: 'embers',
    places: ['Alder Road', 'The Sweet Shops', 'Birchwood Road', 'The Night Kitchen'],
    ammo: 14,
    waves: [
      [
        ['rush', 'boxer', 'boxer'],
        ['iron', 'rush'],
      ],
      [
        ['rush', 'iron', 'rush'],
        ['boxer', 'rush', 'iron'],
      ],
      [
        ['shooter', 'rush', 'shooter'],
        ['boxer', 'shooter', 'shooter', 'rush'],
      ],
      [],
    ],
    props: [
      [3, 495, 350, 'credit'],
      [6, 850, 466, 'med'],
      [5, 1120, 361, 'credit'],
      [3, 1592, 457, 'med'],
      [6, 2087, 345, 'med'],
      [6, 2480, 462, 'med'],
      [4, 2820, 479, 'med'],
      [3, 3298, 345, 'med'],
    ],
  },
  {
    name: 'Broad Street',
    time: '04:46',
    boss: 'voss',
    accent: '#ffda69',
    weather: 'dawn',
    places: [
      'Five Ways',
      'The Marquee',
      'Brindleyplace',
      'Canal Bridge',
      'Symphony Hall',
      'Centenary Square',
    ],
    ammo: 16,
    waves: [
      [
        ['boxer', 'iron', 'wild'],
        ['wild', 'wild'],
      ],
      [
        ['rush', 'rush', 'iron'],
        ['boxer', 'iron'],
      ],
      [
        ['shooter', 'wild', 'shooter'],
        ['shooter', 'rush', 'shooter', 'iron'],
      ],
      [
        ['iron', 'wild', 'boxer'],
        ['wild', 'rush'],
      ],
      [
        ['boxer', 'rush', 'boxer'],
        ['iron', 'rush', 'iron'],
      ],
      [],
    ],
    props: [
      [4, 417, 367, 'credit'],
      [5, 851, 457, 'med'],
      [3, 1172, 354, 'med'],
      [7, 1576, 462, 'credit'],
      [10, 2013, 474, 'med'],
      [8, 2439, 369, 'med'],
      [7, 2773, 361, 'med'],
      [1, 3287, 466, 'credit'],
      [5, 3664, 461, 'med'],
      [6, 4125, 362, 'med'],
      [4, 4511, 462, 'med'],
      [4, 4958, 367, 'med'],
    ],
  },
]
export const LAST = DISTRICTS.length - 1

// Local crews have their own drawn performers, not a palette filter or a change
// to stats. Cases not assigned to a local crew use the city-wide atlas.
export const kitchenCast = { boxer: 'ember', iron: 'anchor', rush: 'jet', shooter: 'indigo' }
export function costume(stage: number, skin: Foe): string {
  if (DISTRICTS[stage].boss !== 'sable') return skin
  return kitchenCast[skin as keyof typeof kitchenCast] ?? skin
}
