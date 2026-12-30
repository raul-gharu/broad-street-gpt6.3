/** The fight plane is deliberately separate from the parallax artwork. */
export const W = 960,
  H = 540,
  TOP = 331,
  BOTTOM = 489
export const LOCKS = [0, 842, 1690, 2540] as const
export const ROAD = LOCKS[3] + W
export const GUN_X = LOCKS[2] + 75

export const CREW = {
  boxer: { name: 'Bruiser', hp: 58, power: 8, speed: 118, reach: 86, warn: 33, body: 138 },
  rush: { name: 'Runner', hp: 47, power: 7, speed: 163, reach: 96, warn: 28, body: 135 },
  iron: { name: 'Wrecker', hp: 78, power: 12, speed: 98, reach: 124, warn: 40, body: 146 },
  shooter: { name: 'Lookout', hp: 49, power: 9, speed: 106, reach: 420, warn: 50, body: 138 },
  ox: { name: 'Rook', hp: 366, power: 17, speed: 110, reach: 117, warn: 38, body: 177 },
  razor: { name: 'Switch', hp: 416, power: 14, speed: 174, reach: 120, warn: 29, body: 154 },
  king: { name: 'Kiln', hp: 490, power: 17, speed: 142, reach: 103, warn: 31, body: 162 },
} as const
export type Foe = keyof typeof CREW
export type Boss = 'ox' | 'razor' | 'king'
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
  weather: 'motes' | 'rain' | 'haze'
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
]
