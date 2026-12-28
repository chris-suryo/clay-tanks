import { levels } from './levels'
// Slot positions shared by the studio renderer and the canvas player.
export const sheetSize = 192,
  columns = 16,
  units = 3.52,
  pivot = 0.55
export const colors = ['blue', 'amber', 'red', 'mint', 'plum', 'shard', 'smoke', 'gold'] as const
export const softSizes = [
  ...new Set(levels.flatMap((l) => l.blocks.filter((b) => b[4]).map((b) => b[2] + 'x' + b[3]))),
]
export const blockSlot = (w: number, d: number) => 16 + softSizes.indexOf(w + 'x' + d)
