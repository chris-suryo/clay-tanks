// Arena coordinates are measured from the inside of the upper left wall.
export const W = 20,
  H = 12
export type Biome = 'garden' | 'rain' | 'snow' | 'sand'
export type Enemy = 'brown' | 'gold' | 'ivory' | 'coal' | 'amber' | 'red' | 'mint' | 'plum'
export interface Level {
  name: string
  biome: Biome
  hint: string
  start: [number, number]
  foes: [Enemy, number, number][]
  pickup?: ['heart' | 'shield' | 'fire' | 'bank', number, number]
  pits?: [number, number, number, number][]
  // Top left, width, depth, optional crumbling clay
  blocks: [number, number, number, number, 1?][]
}

export const levels: Level[] = [
  {
    name: 'First Press',
    biome: 'garden',
    hint: 'Hit brown first. One hit ends a life.',
    start: [2.3, 9],
    foes: [['brown', 17.3, 3.1]],
    blocks: [
      [3, 2.1, 1.8, 1.8],
      [7.2, 1.45, 4.6, 1.25],
      [10.55, 2.7, 1.25, 1.45],
      [8.2, 9.3, 4.6, 1.25],
      [8.2, 7.85, 1.25, 1.45],
      [15.2, 8.1, 1.8, 1.8],
    ],
  },
  {
    name: 'Split Pea',
    biome: 'garden',
    hint: 'Bank shots off the top and bottom walls.',
    start: [2, 6],
    foes: [
      ['amber', 17.9, 2.2],
      ['amber', 17.9, 9.8],
    ],
    blocks: [
      [4.5, 1, 1.5, 2],
      [4.5, 9, 1.5, 2],
      [8.4, 4.6, 3.2, 2.8],
      [14.2, 4, 1.25, 4],
    ],
  },
  {
    name: 'Jam Sandwich',
    biome: 'garden',
    hint: 'Cracked blocks crumble. Red will chase you.',
    start: [2, 9.7],
    foes: [
      ['red', 17.6, 9.6],
      ['amber', 16.7, 2],
    ],
    blocks: [
      [3, 2, 4.5, 1.3],
      [6.2, 3.3, 1.3, 2.2],
      [6.2, 5.5, 1.3, 1.3, 1],
      [6.2, 9, 1.3, 3],
      [12.5, 0, 1.3, 2.5],
      [12.5, 4.8, 1.3, 1.3, 1],
      [12.5, 6.1, 1.3, 2.5],
      [13.8, 7.3, 3.5, 1.3],
    ],
  },
  {
    name: 'Drip Drop',
    biome: 'rain',
    hint: 'Drop a mine, then drive clear.',
    start: [10, 10],
    foes: [
      ['red', 2, 2],
      ['red', 18, 2],
    ],
    blocks: [
      [0, 5.4, 3.3, 1.2],
      [16.7, 5.4, 3.3, 1.2],
      [6, 3.3, 1.4, 4.8],
      [12.6, 3.3, 1.4, 4.8],
      [7.4, 6.7, 1.4, 1.4, 1],
      [11.2, 6.7, 1.4, 1.4, 1],
      [9.2, 2.4, 1.6, 1.6],
    ],
  },
  {
    name: 'Lily Steps',
    biome: 'rain',
    hint: 'Purple dodges incoming shots. Try a spread.',
    start: [2, 2],
    foes: [
      ['mint', 17.5, 9.6],
      ['amber', 17.8, 2.8],
    ],
    blocks: [
      [0, 5, 4.8, 1.2],
      [4.8, 5, 1.2, 1.2, 1],
      [6, 5, 1.2, 4.3],
      [9.6, 1.1, 1.6, 1.6],
      [11, 7.8, 1.2, 1.2, 1],
      [12.2, 7.8, 2.4, 1.2],
      [14, 3.9, 4, 1.1],
    ],
  },
  {
    name: 'The Labyrinth',
    biome: 'rain',
    hint: 'Shoot an incoming pellet to stop it.',
    start: [2, 6],
    foes: [
      ['amber', 13.8, 1.5],
      ['red', 18, 9.8],
      ['mint', 18, 2.2],
    ],
    blocks: [
      [0, 3, 4.2, 1.15],
      [4.2, 3, 1.2, 1.2, 1],
      [5.4, 3, 1.2, 5.6],
      [2.8, 7.4, 2.6, 1.2],
      [9.2, 0, 1.2, 3.7],
      [9.2, 3.7, 1.2, 1.2, 1],
      [10.4, 3.7, 3.6, 1.2],
      [9.2, 7.4, 1.2, 4.6],
      [10.4, 7.4, 2.6, 1.2],
      [13, 7.4, 1.2, 1.2, 1],
      [16.5, 4.7, 3.5, 1.2],
    ],
  },
  {
    name: 'Sugar Drift',
    biome: 'snow',
    hint: 'Green can bank shots twice.',
    start: [2, 9.6],
    foes: [
      ['plum', 17.6, 2],
      ['red', 17.6, 10],
    ],
    blocks: [
      [2.5, 2.7, 1.9, 1.9],
      [5.8, 7, 2.3, 1.25],
      [8.1, 4, 1.25, 4.25],
      [9.35, 4, 1.3, 1.25, 1],
      [10.65, 4, 3.55, 1.25],
      [12.95, 5.25, 1.25, 2.65],
      [15.5, 8.4, 1.3, 1.3, 1],
    ],
  },
  {
    name: 'Snow Fence',
    biome: 'snow',
    hint: '',
    start: [10, 1.6],
    foes: [
      ['mint', 2.1, 10],
      ['mint', 17.9, 10],
      ['amber', 10, 10.4],
    ],
    blocks: [
      [0, 3.1, 4.8, 1.2],
      [4.8, 3.1, 1.2, 1.2, 1],
      [6, 3.1, 1.2, 1.2, 1],
      [7.2, 3.1, 4.1, 1.2],
      [11.3, 3.1, 1.2, 1.2, 1],
      [12.5, 3.1, 3.6, 1.2],
      [3.6, 7.6, 3.9, 1.2],
      [7.5, 7.6, 1.2, 1.2, 1],
      [8.7, 7.6, 4.3, 1.2],
      [13, 7.6, 1.2, 1.2, 1],
      [14.2, 7.6, 1.2, 1.2, 1],
      [15.4, 7.6, 4.6, 1.2],
    ],
  },
  {
    name: 'Cold Snap',
    biome: 'snow',
    hint: '',
    start: [2, 2],
    foes: [
      ['plum', 18, 10],
      ['red', 17, 2],
      ['gold', 2, 10],
    ],
    blocks: [
      [0, 5.4, 3.2, 1.2],
      [3.2, 5.4, 1.25, 1.2, 1],
      [7, 2.3, 1.2, 4.3],
      [7, 6.6, 1.2, 1.2, 1],
      [11.8, 4.2, 1.2, 1.2, 1],
      [11.8, 5.4, 1.2, 4.3],
      [15.55, 5.4, 1.25, 1.2, 1],
      [16.8, 5.4, 3.2, 1.2],
    ],
  },
  {
    name: 'Ochre Quarry',
    biome: 'sand',
    hint: 'Shots cross pits. Tanks go around.',
    start: [2, 6],
    foes: [
      ['plum', 18, 6],
      ['mint', 17.9, 10.4],
      ['red', 17.7, 1.7],
    ],
    pits: [
      [3.9, 1.5, 2.6, 2.3],
      [8.2, 5.1, 4.1, 2.15],
      [4.4, 8.4, 1.9, 2.3],
      [13.5, 2.1, 2.3, 1.8],
      [14.4, 8.6, 2.45, 1.58],
    ],
    blocks: [
      [5.4, 5.7, 1.2, 1.2, 1],
      [9.9, 1.45, 1.5, 1.5],
      [10, 9.55, 1.5, 1.5],
      [15.2, 5.7, 1.2, 1.2, 1],
    ],
  },
  {
    name: 'The Kiln',
    biome: 'sand',
    hint: '',
    start: [9, 9],
    foes: [
      ['plum', 2, 1.7],
      ['gold', 2, 10.2],
      ['red', 18, 10.2],
      ['ivory', 17.8, 2],
    ],
    pits: [
      [1.7, 5.3, 3.4, 1.8],
      [12.7, 4.8, 2.15, 2.05],
    ],
    blocks: [
      [4.3, 0, 1.2, 2.8],
      [4.3, 2.8, 1.2, 1.2, 1],
      [5.5, 2.8, 2.4, 1.2],
      [5.8, 7.3, 1.2, 4.7],
      [9.5, 6.1, 1.2, 1.2, 1],
      [10.7, 6.1, 1.2, 2.5],
      [11.9, 7.4, 3.7, 1.2],
      [15.6, 7.4, 1.2, 1.2, 1],
      [12.1, 1.8, 1.2, 1.2],
      [16.9, 4.2, 3.1, 1.2],
    ],
  },
  {
    name: 'Crossfire',
    biome: 'sand',
    hint: '',
    start: [2, 6],
    foes: [
      ['plum', 18, 1.8],
      ['plum', 18, 10.2],
      ['mint', 17.6, 6],
      ['red', 10, 6],
    ],
    blocks: [
      [3.5, 2.4, 2, 1.35],
      [3.5, 8.25, 2, 1.35],
      [7.6, 1.8, 1.2, 2.7],
      [7.6, 7.5, 1.2, 2.7],
      [8.8, 3.3, 2.4, 1.2],
      [8.8, 7.5, 2.4, 1.2],
      [11.2, 3.3, 1.2, 1.2, 1],
      [11.2, 7.5, 1.2, 1.2, 1],
      [14.5, 1.8, 1.2, 3],
      [14.5, 7.2, 1.2, 3],
    ],
  },
  {
    name: 'Honeycomb',
    biome: 'garden',
    hint: 'Yellow leaves mines. Watch the fuse.',
    start: [2, 6],
    foes: [
      ['gold', 10, 6],
      ['amber', 18, 2],
      ['mint', 18, 10],
    ],
    blocks: [
      [4, 0, 1.3, 4],
      [4, 8, 1.3, 4],
      [8, 3, 4, 1.2],
      [8, 7.8, 4, 1.2],
      [15, 4, 1.2, 4],
      [6, 5.4, 1.2, 1.2, 1],
    ],
  },
  {
    name: 'Waterwheel',
    biome: 'rain',
    start: [2, 10],
    hint: 'Ivory fires fast, straight shots.',
    foes: [
      ['ivory', 18, 2],
      ['red', 2, 2],
      ['red', 18, 10],
    ],
    blocks: [
      [5, 2, 1.2, 6],
      [5, 8, 4, 1.2],
      [11, 3, 4, 1.2],
      [13.8, 4.2, 1.2, 6],
      [9.4, 5.4, 1.2, 1.2, 1],
    ],
  },
  {
    name: 'Thin Ice',
    biome: 'snow',
    hint: '',
    start: [10, 10],
    foes: [
      ['plum', 2, 2],
      ['mint', 18, 2],
      ['gold', 10, 2],
    ],
    pits: [
      [2, 5, 4, 2],
      [14, 5, 4, 2],
    ],
    blocks: [
      [7, 0, 1.2, 4],
      [11.8, 0, 1.2, 4],
      [7, 7, 2.4, 1.2],
      [9.4, 7, 1.2, 1.2, 1],
      [10.6, 7, 2.4, 1.2],
    ],
  },
  {
    name: 'Black Pearl',
    biome: 'sand',
    hint: 'Charcoal fires hot bank shots and lays mines.',
    start: [2, 6],
    foes: [
      ['coal', 18, 6],
      ['brown', 10, 2],
      ['brown', 10, 10],
    ],
    blocks: [
      [4, 3, 4, 1.2],
      [4, 7.8, 4, 1.2],
      [12, 3, 4, 1.2],
      [12, 7.8, 4, 1.2],
      [9.4, 4.8, 1.2, 2.4],
    ],
  },
  {
    name: 'Switchback',
    biome: 'garden',
    hint: '',
    start: [2, 2],
    foes: [
      ['gold', 8, 9],
      ['ivory', 18, 10],
      ['mint', 13, 2],
    ],
    blocks: [
      [4, 0, 1.2, 5],
      [4, 5, 1.2, 1.2, 1],
      [4, 6.2, 1.2, 2],
      [9.4, 4, 1.2, 8],
      [15, 0, 1.2, 4],
      [15, 4, 1.2, 1.2, 1],
      [15, 5.2, 1.2, 3],
    ],
  },
  {
    name: 'High Tide',
    biome: 'rain',
    start: [10, 6],
    hint: '',
    foes: [
      ['amber', 2, 2],
      ['plum', 18, 2],
      ['red', 2, 10],
      ['ivory', 18, 10],
    ],
    blocks: [
      [6, 2, 1.2, 3],
      [6, 7, 1.2, 3],
      [12.8, 2, 1.2, 3],
      [12.8, 7, 1.2, 3],
      [8, 3, 4, 1.2],
      [8, 7.8, 4, 1.2],
    ],
  },
  {
    name: 'Avalanche',
    biome: 'snow',
    start: [2, 6],
    hint: '',
    foes: [
      ['coal', 18, 10],
      ['gold', 10, 2],
      ['mint', 18, 2],
    ],
    blocks: [
      [3, 3, 6, 1.2],
      [9, 3, 1.2, 1.2, 1],
      [10.2, 3, 3, 1.2],
      [6, 7.8, 3, 1.2],
      [9, 7.8, 1.2, 1.2, 1],
      [10.2, 7.8, 6, 1.2],
      [14, 5.4, 1.2, 1.2, 1],
    ],
  },
  {
    name: 'Last Impression',
    biome: 'sand',
    start: [2, 6],
    hint: '',
    foes: [
      ['coal', 18, 6],
      ['ivory', 18, 2],
      ['plum', 18, 10],
      ['red', 10, 6],
    ],
    pits: [
      [8, 1, 4, 1.6],
      [8, 9.4, 4, 1.6],
    ],
    blocks: [
      [4, 2, 1.2, 3],
      [4, 7, 1.2, 3],
      [7, 4, 6, 1.2],
      [7, 6.8, 6, 1.2],
      [15, 3, 1.2, 2.4],
      [15, 5.4, 1.2, 1.2, 1],
      [15, 6.6, 1.2, 2.4],
    ],
  },
]
levels[3].pickup = ['shield', 10, 6]
levels[5].pickup = ['bank', 8, 6]
levels[7].pickup = ['heart', 2, 6]
levels[9].pickup = ['fire', 7.5, 4]
levels[12].pickup = ['shield', 13, 6]
levels[14].pickup = ['heart', 10, 5]
levels[16].pickup = ['fire', 7, 3]
levels[18].pickup = ['bank', 10, 6]
levels[8].hint = 'Yellow drops mines. Keep moving.'
levels[10].hint = 'Ivory fires fast, straight shots.'
