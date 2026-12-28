import { levels } from './levels'
export type Save = {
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
export const key = 'clay-tanks.local.v1'
export function load(storage?: Pick<Storage, 'getItem'>): Save {
  try {
    const v = JSON.parse((storage ?? localStorage).getItem(key) ?? '{}')
    return {
      paint: [1, 2, 3].includes(v.paint) ? v.paint : 0,
      hat: [1, 2, 3].includes(v.hat) ? v.hat : 0,
      pilot: v.pilot === true,
      learned: Number.isInteger(v.learned) ? v.learned & ((1 << levels.length) - 1) : 0,
      unlocked: Number.isInteger(v.unlocked) ? Math.max(1, Math.min(levels.length, v.unlocked)) : 1,
      shake: Number.isFinite(v.shake) ? Math.max(0, Math.min(100, v.shake)) : initial.shake,
      quality: v.quality === 'fast' ? 'fast' : 'fine',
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
