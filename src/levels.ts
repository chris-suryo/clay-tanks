// Arena coordinates are measured from the inside of the upper left wall.
export const W = 24,
  H = 14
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
    name: 'Split Rail',
    biome: 'garden',
    hint: 'Fire across the middle. Watch the red flank.',
    start: [2, 10],
    foes: [
      ['brown', 21, 4],
      ['red', 19, 11],
    ],
    blocks: [
      [5, 0, 1.25, 5],
      [5, 5, 4, 1.25],
      [11, 1.7, 3, 1.25],
      [10, 9, 3, 1.25],
      [13, 9, 1.25, 5],
      [17, 7, 2, 1.25],
      [19, 7, 1.25, 1.25, 1],
    ],
  },
  {
    name: 'Salt Flats',
    biome: 'sand',
    hint: 'Shots cross the pits. Tanks go around.',
    start: [2, 7],
    foes: [
      ['ivory', 22, 7],
      ['mint', 15, 2],
      ['red', 17, 12.8],
    ],
    pits: [
      [6, 4, 4, 6],
      [14, 4, 4, 6],
    ],
    blocks: [
      [4, 2, 2.5, 1.25],
      [4, 10.75, 2.5, 1.25],
      [11.4, 5, 1.25, 4],
      [18, 2, 2, 1.25],
      [18, 10.75, 2, 1.25],
    ],
  },
  {
    name: 'Cut Through',
    biome: 'rain',
    hint: 'Break a shortcut or bank a shot down a lane.',
    start: [2, 12],
    foes: [
      ['amber', 21, 2],
      ['gold', 14, 6.6],
      ['red', 21, 11],
      ['plum', 2, 2],
    ],
    blocks: [
      [0, 4, 5, 1.25],
      [5, 4, 1.25, 1.25, 1],
      [6.25, 4, 4, 1.25],
      [14, 4, 6, 1.25],
      [4, 8.75, 6, 1.25],
      [14, 8.75, 3, 1.25],
      [17, 8.75, 1.25, 1.25, 1],
      [18.25, 8.75, 5.75, 1.25],
    ],
  },
  {
    name: 'Cold Storage',
    biome: 'snow',
    hint: 'Leave a mine behind as you turn a corner.',
    start: [2, 6.5],
    foes: [
      ['mint', 21, 2],
      ['plum', 12, 7],
      ['gold', 21, 12],
      ['red', 3, 12],
      ['ivory', 22, 7],
    ],
    blocks: [
      [5, 0, 1.2, 6],
      [5, 6, 1.2, 1.25, 1],
      [0, 8, 3, 1.2],
      [9, 3, 6, 1.2],
      [9, 4.2, 1.2, 2],
      [13.8, 7.8, 1.2, 2],
      [9, 9.8, 6, 1.2],
      [17.8, 6.75, 1.2, 7.25],
      [21, 4.8, 3, 1.2],
    ],
  },
  {
    name: 'The Citadel',
    biome: 'garden',
    hint: 'Black can bank shots and lay mines. Keep moving.',
    start: [2, 7],
    foes: [
      ['coal', 15, 7],
      ['plum', 22, 7],
      ['red', 8, 2],
      ['mint', 8, 12],
      ['ivory', 21, 2],
      ['amber', 21, 12],
    ],
    pits: [[6, 5, 2, 4]],
    blocks: [
      [3, 3.5, 2, 1.2],
      [3, 9.3, 2, 1.2],
      [10, 3, 1.25, 3.4],
      [10, 6.4, 1.25, 1.25, 1],
      [10, 7.65, 1.25, 3.35],
      [11.25, 3, 6, 1.2],
      [11.25, 9.8, 6, 1.2],
      [17.25, 3, 1.25, 1.2, 1],
      [17.25, 9.8, 1.25, 1.2, 1],
      [18.5, 3, 1.2, 2.6],
      [18.5, 8.4, 1.2, 2.6],
    ],
  },
]
