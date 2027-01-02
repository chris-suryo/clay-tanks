// Arena coordinates are measured from the inside of the upper left wall.
export const W = 30,
  H = 17
export type Biome = 'garden' | 'rain' | 'snow' | 'sand'
export type Enemy =
  | 'viper'
  | 'oracle'
  | 'warden'
  | 'guard'
  | 'king'
  | 'brown'
  | 'gold'
  | 'ivory'
  | 'coal'
  | 'amber'
  | 'red'
  | 'mint'
  | 'plum'
export interface Level {
  wheels?: [number, number, number][]
  waves?: number[]
  line?: 'siding' | 'trestle' | 'yard' | 'junction' | 'terminal'
  rulers?: [number, number, number, number, number, number, number][]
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
    hint: 'Mines break cracked clay. Bank a shot down the lane.',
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
      [10, 3, 1.25, 3.3],
      [10, 6.3, 1.25, 1.4, 1],
      [10, 7.7, 1.25, 3.3],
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
    hint: 'Use a mine to open a shortcut.',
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
      [13.8, 3.6, 1.2, 2.7],
      [13.8, 6.3, 1.2, 1.4, 1],
      [13.8, 7.7, 1.2, 2.7],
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

// Drafting table. Rails specify the two ends of a slide by origin and displacement.
levels.push(
  {
    name: 'Slide Rule',
    biome: 'garden',
    hint: '',
    start: [2, 8.5],
    foes: [
      ['red', 9, 2],
      ['amber', 11, 14],
      ['plum', 19, 8],
      ['gold', 22, 2],
      ['mint', 27, 13],
      ['ivory', 27, 5],
    ],
    blocks: [
      [5, 5, 1.25, 7],
      [10, 5, 3, 1.25],
      [10, 10.75, 3, 1.25],
      [20, 4, 5, 1.25],
      [20, 11.75, 5, 1.25],
      [24, 7.8, 1.5, 1.5, 1],
    ],
    rulers: [[15, 1, 1.2, 6, 0, 9, 10]],
  },
  {
    name: 'Sight Lines',
    biome: 'garden',
    hint: '',
    start: [2, 14],
    foes: [
      ['amber', 3, 2],
      ['red', 14, 2],
      ['mint', 18, 9],
      ['gold', 11, 14],
      ['plum', 27, 2],
      ['ivory', 27, 9],
      ['red', 27, 15],
    ],
    blocks: [
      [0, 10, 5, 1.25],
      [7, 6, 1.25, 7],
      [11, 4, 5, 1.25],
      [16, 12, 8, 1.25],
      [21, 3, 1.25, 5],
      [21, 8, 1.5, 1.5, 1],
    ],
    pits: [
      [11, 7, 3, 3],
      [24, 5, 6, 1],
    ],
    rulers: [[9, 10.5, 4, 1, 7, 0, 8]],
  },
  {
    name: 'Offset',
    biome: 'garden',
    hint: '',
    start: [2, 8],
    foes: [
      ['red', 7, 3],
      ['plum', 8, 14],
      ['gold', 16, 3],
      ['mint', 16, 14],
      ['amber', 22, 9],
      ['ivory', 28, 2],
      ['coal', 27, 15],
    ],
    blocks: [
      [4, 6, 2, 4],
      [9, 5, 1.5, 1.5, 1],
      [9, 10, 1.5, 1.5, 1],
      [14, 6, 2, 5],
      [19, 4, 5, 1.25],
      [19, 12, 5, 1.25],
      [25, 6, 1.25, 5],
    ],
    rulers: [
      [11.5, 0, 1.25, 5, 0, 12, 12],
      [17, 12, 1.25, 5, 0, -12, 12],
    ],
  },
  {
    name: 'Crosshatch',
    biome: 'garden',
    hint: '',
    start: [3, 3],
    foes: [
      ['gold', 3, 14],
      ['red', 12, 3],
      ['mint', 12, 14],
      ['coal', 17, 8],
      ['coal', 19, 14],
      ['plum', 27, 8],
      ['ivory', 28, 2],
      ['red', 28, 14],
    ],
    blocks: [
      [6, 0, 1.25, 2],
      [6, 5, 1.5, 1.5, 1],
      [5, 11, 5, 1.25],
      [13, 6, 1.25, 5],
      [18, 2, 1.25, 4],
      [18, 10, 2.5, 1.25],
      [24, 4, 1.25, 4],
      [25, 13, 1.5, 1.5, 1],
    ],
    pits: [
      [0, 8, 2, 1],
      [15, 12, 1, 5],
    ],
    rulers: [
      [8, 8, 4, 1, 0, -6, 8],
      [21, 9, 1, 5, 0, -8, 9],
    ],
  },
  {
    name: 'Master Plan',
    biome: 'garden',
    hint: '',
    start: [2, 8.5],
    foes: [
      ['mint', 8.65, 2],
      ['gold', 8, 15],
      ['amber', 27, 11],
      ['red', 14, 5],
      ['red', 14, 12],
      ['coal', 20, 8],
      ['plum', 26, 2],
      ['ivory', 28, 8],
      ['coal', 26, 15],
    ],
    blocks: [
      [4, 6, 1.25, 5],
      [8, 4, 3, 1.25],
      [8, 12, 3, 1.25],
      [13, 7, 1.5, 1.5, 1],
      [13, 8.5, 1.5, 1.5, 1],
      [18, 3, 1.25, 3],
      [18, 11, 1.25, 3],
      [24, 5, 1.25, 7],
    ],
    rulers: [
      [6, 1, 1.25, 5, 0, 10, 10],
      [16, 11, 1.25, 5, 0, -10, 9],
      [22, 1, 1.25, 6, 0, 9, 8],
    ],
  },
)

export const siding: Level = {
  name: 'Siding',
  line: 'siding',
  biome: 'garden',
  hint: '',
  start: [3, 14],
  foes: [
    ['brown', 11, 2],
    ['red', 21, 4],
    ['amber', 28, 6],
    ['plum', 16, 15],
  ],
  blocks: [
    [6, 9, 1.25, 4],
    [3, 8, 4.25, 1],
    [10, 10, 4, 1.25],
    [13, 11.25, 1, 1, 1],
    [17, 5, 5, 1.25],
    [22, 2, 1, 4.25],
    [24, 7.25, 2, 1],
    [18, 14, 3, 1.25],
    [5, 1, 2, 1.25],
  ],
}
levels.push(
  siding,
  {
    name: 'Trestle',
    line: 'trestle',
    biome: 'garden',
    hint: '',
    start: [2, 12],
    foes: [
      ['red', 9, 3],
      ['mint', 20, 13],
      ['plum', 27, 4],
      ['amber', 26, 14],
      ['brown', 17, 2],
    ],
    pits: [
      [12, 0, 3, 3],
      [12, 6.5, 3, 4],
      [12, 14, 3, 3],
    ],
    blocks: [
      [5, 9, 1, 2],
      [6, 10, 3, 1],
      [8, 14, 2, 1],
      [4, 2, 2, 1],
      [17, 5, 4, 1],
      [18, 11, 1, 4],
      [23, 3, 1, 3],
      [23, 11, 4, 1],
    ],
  },
  {
    name: 'Freight Yard',
    line: 'yard',
    biome: 'garden',
    hint: '',
    start: [2, 5],
    foes: [
      ['gold', 11, 2],
      ['red', 10, 15],
      ['plum', 19, 8],
      ['mint', 27, 14],
      ['ivory', 27, 2],
      ['amber', 21, 13],
    ],
    blocks: [
      [5, 0, 1, 3],
      [5, 3, 1, 3, 1],
      [5, 6, 1, 1],
      [5, 7, 1, 1],
      [5, 8, 1, 1],
      [9, 6, 4, 1],
      [13, 6, 1, 1, 1],
      [9, 7, 1, 1, 1],
      [14, 13, 1, 4],
      [17, 2, 1, 3],
      [18, 4, 1, 1],
      [19, 3, 2, 1],
      [21, 10, 2, 1, 1],
      [23, 10, 4, 1],
      [24, 11, 1, 3],
    ],
  },
  {
    name: 'Junction',
    line: 'junction',
    biome: 'garden',
    hint: 'Shoot the arrow sign to switch the train’s track.',
    start: [2, 3],
    foes: [
      ['red', 4, 14],
      ['mint', 13, 3],
      ['amber', 17, 14],
      ['gold', 21, 9],
      ['plum', 27, 8],
      ['ivory', 27, 15],
      ['brown', 26, 2],
    ],
    blocks: [
      [5, 2, 1, 4],
      [6, 5, 3, 1],
      [4, 11, 4, 1],
      [10, 13, 1, 4],
      [14, 8, 3, 1],
      [19, 7, 1, 3],
      [23, 7, 1, 3],
      [16, 0, 1, 3],
      [24, 8, 1, 1, 1],
    ],
  },
  {
    name: 'Last Train',
    line: 'terminal',
    biome: 'garden',
    hint: '',
    start: [3, 8],
    foes: [
      ['coal', 26, 8],
      ['gold', 14, 8],
      ['ivory', 16, 15],
      ['red', 8, 2],
      ['mint', 22, 2],
      ['plum', 28, 15],
      ['amber', 9, 14],
      ['red', 3, 15],
    ],
    blocks: [
      [6, 11, 1, 2],
      [7, 10, 3, 1],
      [10, 8, 1, 1, 1],
      [13, 11, 4, 1],
      [18, 7, 1, 1, 1],
      [19, 9, 3, 1],
      [23, 11, 1, 2],
      [11, 0, 1, 2],
      [18, 0, 1, 2],
      [24, 14, 1, 3],
      [12, 6, 1, 1, 1],
    ],
  },
)
levels.push(
  {
    name: 'First Firing',
    biome: 'sand',
    hint: '',
    start: [3, 9],
    wheels: [[15, 8.5, 0]],
    foes: [
      ['viper', 9, 3],
      ['viper', 23, 13],
      ['oracle', 26, 4],
    ],
    blocks: [
      [6, 5, 1, 4],
      [7, 5, 3, 1],
      [10, 11, 1, 4],
      [19, 4, 1, 3],
      [20, 11, 4, 1],
      [24, 7, 1, 5],
    ],
  },
  {
    name: 'Soft Clay',
    biome: 'sand',
    hint: '',
    start: [2, 4],
    wheels: [[20, 9, 0]],
    foes: [
      ['warden', 10, 3],
      ['viper', 12, 14],
      ['oracle', 26, 11],
    ],
    blocks: [
      [6, 0, 1, 3],
      [6, 3, 1, 3, 1],
      [6, 6, 1, 5],
      [3, 10, 3, 1],
      [10, 7, 2, 1, 1],
      [12, 7, 3, 1],
      [13, 10, 1, 4],
      [17, 3, 4, 1],
      [24, 7, 1, 3, 1],
      [24, 10, 1, 5],
    ],
  },
  {
    name: 'The Duelists',
    biome: 'sand',
    hint: '',
    start: [15, 8.5],
    foes: [
      ['guard', 9, 2],
      ['guard', 21, 15],
    ],
    blocks: [
      [5, 3, 4, 1],
      [5, 13, 4, 1],
      [10, 6, 1, 5],
      [19, 6, 1, 5],
      [21, 3, 4, 1],
      [21, 13, 4, 1],
      [14, 4, 2, 1],
      [14, 12, 2, 1],
    ],
  },
  {
    name: 'Spin Cycle',
    biome: 'sand',
    hint: '',
    start: [3, 13],
    wheels: [
      [10, 6, 0],
      [20, 11, 270],
    ],
    foes: [
      ['guard', 3, 3],
      ['warden', 13, 14],
      ['viper', 26, 6],
      ['oracle', 27, 13],
    ],
    blocks: [
      [0, 8, 5, 1],
      [7, 11, 1, 4],
      [14.5, 2, 1, 5],
      [15, 11, 1, 5],
      [19, 5, 4, 1],
      [24, 9, 3, 1],
      [10, 10.5, 2, 1, 1],
    ],
  },
  {
    name: 'Masterpiece',
    biome: 'sand',
    hint: '',
    start: [3, 8.5],
    wheels: [[15, 8.5, 0]],
    waves: [3, 5, 6],
    foes: [
      ['viper', 9, 3],
      ['warden', 21, 14],
      ['oracle', 26, 7],
      ['guard', 20, 3],
      ['guard', 18, 14],
      ['king', 27, 8.5],
    ],
    blocks: [
      [6, 3, 1, 4],
      [6, 10, 1, 4],
      [7, 6, 3, 1, 1],
      [7, 10, 3, 1, 1],
      [13, 3, 4, 1],
      [13, 13, 4, 1],
      [20, 6, 3, 1, 1],
      [20, 10, 3, 1, 1],
      [23, 3, 1, 4],
      [23, 10, 1, 4],
    ],
  },
)

// Introduce complete specialists one at a time alongside familiar opponents.
levels[5].foes = [
  ['viper', 8, 2],
  ['amber', 26.25, 9.714285714285714],
]
levels[10].foes = [
  ['oracle', 9, 2],
  ['red', 11, 14],
  ['warden', 22, 2],
]
levels[18].foes = [
  ['guard', 4, 14],
  ['mint', 13, 3],
  ['warden', 21, 9],
  ['plum', 27, 8],
]

// Where the second player starts each mission, in table units. Chosen well away
// from player one and every enemy, clear of trains, rulers and wheels, out of
// player one's first shot, and about as safe as player one is alone.
// tests/coop.test.ts checks all of them.
export const partners: [number, number][] = [
  [10.75, 15],
  [10, 14.25],
  [8.75, 8.5],
  [9.75, 2],
  [1.75, 15.25],
  [5.25, 15],
  [2, 2],
  [14.25, 14.25],
  [20.5, 15],
  [2.25, 15.5],
  [2, 15],
  [9.75, 8.5],
  [9.75, 8.25],
  [5.5, 9.25],
  [1.75, 1.75],
  [2, 2],
  [10.75, 12.25],
  [2, 14.5],
  [13, 13],
  [1.5, 1.5],
  [8.5, 15],
  [2, 13],
  [5.25, 10.25],
  [13.25, 1.75],
  [9.75, 14.25],
]
