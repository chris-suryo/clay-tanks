// Arena coordinates are measured from the inside of the upper left wall.
export const W = 30,
  H = 17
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
  {
    name: 'Crosswind',
    biome: 'rain',
    hint: 'Cut through the middle before the flanks close in.',
    start: [12, 12],
    foes: [
      ['mint', 2, 2],
      ['red', 22, 2],
      ['plum', 12, 2],
      ['gold', 3, 8],
      ['amber', 21, 8],
      ['brown', 12, 6],
    ],
    blocks: [
      [4, 3, 4, 1],
      [16, 3, 4, 1],
      [7, 4, 1, 3],
      [16, 4, 1, 3],
      [10, 8.5, 1.4, 1, 1],
      [11.4, 8.5, 1.2, 1],
      [12.6, 8.5, 1.4, 1, 1],
      [4, 10, 3, 1],
      [17, 10, 3, 1],
    ],
  },
  {
    name: 'Salt Quarry',
    biome: 'sand',
    hint: 'Shots cross the pits. Use the stone islands for cover.',
    start: [2, 7],
    foes: [
      ['ivory', 22, 7],
      ['mint', 18, 2],
      ['red', 6, 12],
      ['plum', 12, 7],
      ['coal', 8, 2],
      ['coal', 20, 12],
    ],
    pits: [
      [5, 4, 3, 2],
      [5, 8, 3, 2],
      [10, 2, 4, 2],
      [10, 10, 4, 2],
      [16, 5, 3, 4],
    ],
    blocks: [
      [3.8, 6, 1, 2],
      [9, 6, 1, 2, 1],
      [14, 5.5, 1, 3],
      [17, 10, 1.2, 1.2],
      [20, 3, 1.2, 1.2],
    ],
  },
  {
    name: 'Switchback',
    biome: 'snow',
    hint: 'Punch a shortcut through the red seams.',
    start: [2, 12],
    foes: [
      ['gold', 2, 2],
      ['plum', 7, 11],
      ['mint', 8, 3],
      ['red', 13, 7],
      ['ivory', 17, 2],
      ['coal', 22, 12],
      ['amber', 22, 4],
    ],
    blocks: [
      [4, 4, 1.2, 5],
      [4, 9, 1.2, 1.4, 1],
      [4, 10.4, 1.2, 3.6],
      [9, 0, 1.2, 4],
      [9, 4, 1.2, 1.4, 1],
      [9, 5.4, 1.2, 4],
      [14, 4, 1.2, 4.6],
      [14, 8.6, 1.2, 1.4, 1],
      [14, 10, 1.2, 4],
      [19, 0, 1.2, 3.6],
      [19, 3.6, 1.2, 1.4, 1],
      [19, 5, 1.2, 4],
    ],
  },
  {
    name: 'Pinwheel',
    biome: 'garden',
    hint: 'Circle the hub. Watch for shots across the corners.',
    start: [12, 7],
    foes: [
      ['coal', 2, 7],
      ['plum', 22, 7],
      ['ivory', 12, 1.5],
      ['mint', 12, 12.5],
      ['ivory', 3, 2],
      ['coal', 21, 12],
      ['plum', 3, 12],
      ['red', 21, 2],
    ],
    blocks: [
      [6, 4, 6, 1],
      [12, 4, 1, 1, 1],
      [15, 2, 1, 5],
      [15, 7, 1, 1, 1],
      [12, 9, 6, 1],
      [11, 9, 1, 1, 1],
      [8, 7, 1, 5],
      [8, 6, 1, 1, 1],
    ],
  },
  {
    name: 'Black Guard',
    biome: 'rain',
    hint: 'Two black aces guard the keep. Split their escort first.',
    start: [2, 7],
    foes: [
      ['coal', 21, 4],
      ['coal', 21, 10],
      ['ivory', 17, 7],
      ['amber', 6, 2],
      ['plum', 12, 2],
      ['mint', 6, 12],
      ['plum', 12, 12],
      ['gold', 10, 7],
    ],
    blocks: [
      [4, 5.3, 1.2, 3.4],
      [7, 3.6, 4, 1.1],
      [7, 9.3, 4, 1.1],
      [13.8, 3.6, 1.2, 2.8],
      [13.8, 6.4, 1.2, 1.2, 1],
      [13.8, 7.6, 1.2, 2.8],
      [18, 2, 1.1, 3],
      [18, 9, 1.1, 3],
      [20, 6.4, 2, 1.2],
    ],
    pits: [
      [8, 5.8, 1, 2.4],
      [17, 0, 3, 1],
      [17, 13, 3, 1],
    ],
  },
]
// Expand the original authored plans, retaining flush edges and connected walls.
for (const [index, l] of levels.entries()) {
  l.biome = index < 5 ? 'garden' : 'sand'
  const sx = W / 24,
    sy = H / 14
  l.start[0] *= sx
  l.start[1] *= sy
  for (const pt of l.foes) {
    pt[1] *= sx
    pt[2] *= sy
  }
  if (l.pickup) {
    l.pickup[1] *= sx
    l.pickup[2] *= sy
  }
  for (const b of [...l.blocks, ...(l.pits ?? [])]) {
    b[0] *= sx
    b[1] *= sy
    b[2] *= sx
    b[3] *= sy
  }
}
