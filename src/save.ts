import { cleanName, readStats, checkpointFree, type RunStats } from './records'
import { encounters } from './guide'
import { sanitized, type Habits } from './tactics'
import { levels, type Enemy } from './levels'
type Counts = Partial<Record<Enemy, number>>
export type Run = {
  stats?: RunStats
  habits?: Habits
  stage: number
  lives: number
  tally: Counts
  checkpoint: Counts
  dead: number[]
  broken: number[]
  taken: boolean
}
export const milestones = [0, 1, 0, 3, 4, 5, 6, 7, 8, 10, 20, 25]
export function available(save: Save) {
  return milestones.flatMap((n, i) =>
    n === 25
      ? save.crown
        ? [i]
        : []
      : n === 20
        ? save.engineer
          ? [i]
          : []
        : n < save.unlocked || save.won
          ? [i]
          : [],
  )
}
export function earned(save: Save) {
  return available(save).length
}
// Squashed tanks by kind, and nothing else.
export const counts = (v: unknown): Counts =>
  Object.fromEntries(
    Object.entries(v && typeof v === 'object' ? (v as Counts) : {}).filter(
      ([k, n]) =>
        [
          'brown',
          'gold',
          'ivory',
          'coal',
          'amber',
          'red',
          'mint',
          'plum',
          'viper',
          'oracle',
          'guard',
          'king',
          'warden',
        ].includes(k) &&
        Number.isInteger(n) &&
        n > 0 &&
        n < 10000,
    ),
  )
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
  const ids = (a: number[]) => (Array.isArray(a) ? a.filter(Number.isInteger) : [])
  return {
    stats: readStats(r.stats) ?? undefined,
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
  encountered: Enemy[]
  nickname: string
  records: RunStats[]
  paint: number
  hat: number
  pilot: boolean
  learned: number
  unlocked: number
  shake: number
  twin: boolean
  quality: 'fine' | 'fast'
  muted: boolean
  sfx: number
  musicVolume: number
  musicOff: boolean
  track: 'march' | 'pulse'
  trackOverride?: boolean
  crown?: boolean
  engineer?: boolean
  won: boolean
}
export const initial: Save = {
  run: null,
  encountered: [],
  nickname: 'PLAYER',
  records: [],
  paint: 0,
  hat: 0,
  pilot: false,
  learned: 0,
  unlocked: 1,
  shake: 70,
  twin: false,
  quality: 'fine',
  muted: false,
  sfx: 75,
  musicVolume: 48,
  musicOff: false,
  track: 'march',
  crown: false,
  engineer: false,
  won: false,
}
export const devMode =
  typeof location !== 'undefined' && new URLSearchParams(location.search).get('dev') === '1'
export function hatPiece(id: number) {
  return id === 11 ? 15 : id === 10 ? 14 : id
}
export const key = devMode
  ? 'clay-tanks.dev.1'
  : 'clay-tanks.five.v1' +
    (typeof location !== 'undefined' &&
    ['15', '16'].includes(new URLSearchParams(location.search).get('practice') || '')
      ? new URLSearchParams(location.search).get('practice') === '16'
        ? '.siding'
        : '.finale'
      : '') +
    (typeof location !== 'undefined' && new URLSearchParams(location.search).get('chapter') === '3'
      ? '.drafting'
      : '')
export function load(storage?: Pick<Storage, 'getItem'>): Save {
  try {
    const v = JSON.parse((storage ?? localStorage).getItem(key) ?? '{}')
    let unlocked = Number.isInteger(v.unlocked) ? Math.max(1, Math.min(levels.length, v.unlocked)) : 1
    const run = readRun(v.run)
    // Retain the chapter and hearts, but discard stale actor indices on redesigned arenas.
    if (run && !v.kiln && [5, 10, 18, 20, 21, 22, 23, 24].includes(run.stage)) {
      const ids = (
        {
          5: ['mint', 'red', 'plum', 'gold', 'amber', 'brown'],
          10: ['red', 'amber', 'plum', 'gold', 'mint', 'ivory'],
          18: ['red', 'mint', 'amber', 'gold', 'plum', 'ivory', 'brown'],
          20: ['red', 'mint', 'plum', 'amber', 'gold'],
          21: ['gold', 'amber', 'ivory', 'red', 'mint', 'plum'],
          22: ['plum', 'mint', 'red', 'ivory', 'plum', 'coal'],
          23: ['red', 'gold', 'plum', 'mint', 'ivory', 'amber', 'coal'],
          24: ['red', 'mint', 'amber', 'plum', 'gold', 'ivory', 'coal'],
        } as Record<number, string[]>
      )[run.stage]
      for (const id of new Set(run.dead)) {
        const k = ids[id - 1] as keyof Counts
        if (run.tally[k] && !--run.tally[k]!) delete run.tally[k]
      }
      run.dead = []
      run.broken = []
    }
    // Same-origin five-mission winners keep their hats and unlock the new checkpoint.
    if (v.won === true && unlocked === 5 && v.track === undefined) unlocked = 6
    if (v.won === true && unlocked === 10) unlocked = 11
    if (v.won === true && unlocked === 15) unlocked = 16
    if (v.won === true && unlocked === 20 && v.engineer === true) unlocked = 21
    const engineer = v.engineer === true && unlocked >= 21
    const crown = engineer && v.crown === true && unlocked === 25
    if (run?.stage === 17 && !v.slab)
      run.broken = [
        ...new Set(
          run.broken.map((n) => (n <= 0 ? n : n <= 3 ? 1 : n <= 14 ? n - 2 : n === 15 ? 12 : n - 3)),
        ),
      ]
    const records: RunStats[] = Array.isArray(v.records) ? v.records.map(readStats).filter((r: RunStats | null): r is RunStats => !!r).slice(0,100) : []
    const volume = (x: unknown, fallback: number) =>
      typeof x === 'number' && Number.isFinite(x) ? Math.max(0, Math.min(100, x)) : fallback
    return {
      run: run && run.stage < unlocked ? run : null,
      encountered: encounters(v.encountered),
      nickname: cleanName(typeof v.nickname === 'string' ? v.nickname : 'PLAYER'),
      records,
      paint: [1, 2, 3].includes(v.paint) || (v.paint === 4 && checkpointFree(records)) ? v.paint : 0,
      hat:
        Number.isInteger(v.hat) &&
        v.hat > 0 &&
        v.hat < milestones.length &&
        (v.hat === 11
          ? crown
          : v.hat === 10
            ? engineer
            : v.won === true || milestones[v.hat] < unlocked)
          ? v.hat
          : 0,
      pilot: v.pilot === true,
      learned: Number.isInteger(v.learned) ? v.learned & ((1 << levels.length) - 1) : 0,
      unlocked,
      shake: Number.isFinite(v.shake) ? Math.max(0, Math.min(100, v.shake)) : initial.shake,
      twin: v.twin === true,
      quality: v.quality === 'fast' || v.quality === 'fine' ? v.quality : initial.quality,
      muted: v.muted === true,
      sfx: volume(v.sfx, initial.sfx),
      musicVolume: volume(v.musicVolume, initial.musicVolume),
      musicOff: v.musicOff === true || (v.musicOff === undefined && v.muted === true),
      track: v.track === 'pulse' ? 'pulse' : 'march',
      ...(v.trackOverride === true ? { trackOverride: true } : {}),
      crown,
      engineer,
      won: v.won === true,
    }
  } catch {
    return { ...initial }
  }
}
export function persist(save: Save, storage?: Pick<Storage, 'setItem'>) {
  try {
    ;(storage ?? localStorage).setItem(key, JSON.stringify({ ...save, slab: true, kiln: true }))
    return true
  } catch {
    return false
  }
}
// Player one chooses a finish. The others take the next ones not in use.
export const finish = (save: Pick<Save, 'paint'>, seat = 0) =>
  seat ? [1, 2, 3, 0].filter((p) => p !== save.paint)[seat - 1] : save.paint
