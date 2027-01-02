import { devMode } from './save'
import { levels } from './levels'
import type { Kind } from './game'
// A two-player campaign keeps its own progress. The solo save never changes shape,
// so an older build can still read it.
export type Progress = {
  stage: number
  // Both tanks went down. Continuing starts from the last checkpoint.
  over: boolean
  tally: Partial<Record<Kind, number>>
  checkpoint: Partial<Record<Kind, number>>
}
export const coopKey = devMode ? 'clay-tanks.coop.dev.1' : 'clay-tanks.coop.1'
const counts = (v: unknown) =>
  Object.fromEntries(
    Object.entries(v && typeof v === 'object' ? v : {}).filter(
      ([, n]) => Number.isInteger(n) && (n as number) > 0 && (n as number) < 1e6,
    ),
  )
export function loadCoop(storage?: Pick<Storage, 'getItem'>): Progress | null {
  try {
    const v = JSON.parse((storage ?? localStorage).getItem(coopKey) ?? 'null')
    if (!v || !Number.isInteger(v.stage) || v.stage < 0 || v.stage >= levels.length) return null
    return { stage: v.stage, over: !!v.over, tally: counts(v.tally), checkpoint: counts(v.checkpoint) }
  } catch {
    return null
  }
}
export function saveCoop(progress: Progress | null, storage?: Pick<Storage, 'setItem' | 'removeItem'>) {
  try {
    const s = storage ?? localStorage
    if (progress) s.setItem(coopKey, JSON.stringify(progress))
    else s.removeItem(coopKey)
    return true
  } catch {
    return false
  }
}
