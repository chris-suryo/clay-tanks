import { sanitized, type Habits } from './tactics'
import { levels, type Enemy } from './levels'
type Counts = Partial<Record<Enemy, number>>
export type Run = {
  habits?: Habits
  stage: number
  lives: number
  tally: Counts
  checkpoint: Counts
  dead: number[]
  broken: number[]
  taken: boolean
}
export const milestones = [0, 1, 2, 3, 4, 5, 5, 5, 5, 5]
export function earned(save: Save) {
  return milestones.filter((n) => n < save.unlocked || save.won).length
}
function readRun(r: Run): Run | null {
  if (
    !r ||
    !Number.isInteger(r.stage) ||
    !levels[r.stage] ||
    !Number.isInteger(r.lives) ||
    r.lives < 0 ||
    r.lives > 5
  )
    return null
  const counts = (v: Counts) =>
    Object.fromEntries(
      Object.entries(v || {}).filter(
        ([k, n]) =>
          ['brown', 'gold', 'ivory', 'coal', 'amber', 'red', 'mint', 'plum'].includes(k) &&
          Number.isInteger(n) &&
          n > 0 &&
          n < 10000,
      ),
    )
  const ids = (a: number[]) => (Array.isArray(a) ? a.filter(Number.isInteger) : [])
  return {
    habits: sanitized(r.habits),
    stage: r.stage,
    lives: r.lives,
    tally: counts(r.tally),
    checkpoint: counts(r.checkpoint),
    dead: ids(r.dead),
    broken: ids(r.broken),
    taken: !!r.taken,
  }
}
export type Save = {
  run: Run | null
  paint: number
  hat: number
  pilot: boolean
  learned: number
  unlocked: number
  shake: number
  quality: 'fine' | 'fast'
  muted: boolean
  won: boolean
}
export const initial: Save = {
  run: null,
  paint: 0,
  hat: 0,
  pilot: false,
  learned: 0,
  unlocked: 1,
  shake: 70,
  quality: 'fine',
  muted: false,
  won: false,
}
export const key = 'clay-tanks.five.v1'
export function load(storage?: Pick<Storage, 'getItem'>): Save {
  try {
    const v = JSON.parse((storage ?? localStorage).getItem(key) ?? '{}')
    const unlocked = Number.isInteger(v.unlocked) ? Math.max(1, Math.min(levels.length, v.unlocked)) : 1
    const run = readRun(v.run)
    return {
      run: run && run.stage < unlocked ? run : null,
      paint: [1, 2, 3].includes(v.paint) ? v.paint : 0,
      hat:
        Number.isInteger(v.hat) &&
        v.hat > 0 &&
        v.hat < milestones.length &&
        (v.won === true || milestones[v.hat] < unlocked)
          ? v.hat
          : 0,
      pilot: v.pilot === true,
      learned: Number.isInteger(v.learned) ? v.learned & ((1 << levels.length) - 1) : 0,
      unlocked,
      shake: Number.isFinite(v.shake) ? Math.max(0, Math.min(100, v.shake)) : initial.shake,
      quality: v.quality === 'fast' || v.quality === 'fine' ? v.quality : initial.quality,
      muted: v.muted === true,
      won: v.won === true,
    }
  } catch {
    return { ...initial }
  }
}
export function persist(save: Save, storage?: Pick<Storage, 'setItem'>) {
  try {
    ;(storage ?? localStorage).setItem(key, JSON.stringify(save))
    return true
  } catch {
    return false
  }
}
