import type { Enemy } from './levels'

// These names follow the existing roster and do not alter enemy behavior.
export const guide: { id: Enemy; name: string; role: string }[] = [
  { id: 'brown', name: 'Brown', role: 'Stationary. Fires slow shots.' },
  { id: 'amber', name: 'Orange', role: 'Stationary. Fires a pair of shots.' },
  { id: 'red', name: 'Red', role: 'Mobile. Presses the attack.' },
  { id: 'mint', name: 'Purple', role: 'Mobile. Dodges and fires.' },
  { id: 'plum', name: 'Green', role: 'Stationary. Banks shots off cover.' },
  { id: 'gold', name: 'Yellow', role: 'Mobile. Can place mines.' },
  { id: 'ivory', name: 'Ivory', role: 'Stationary. Fires fast shots.' },
  { id: 'coal', name: 'Charcoal', role: 'Mobile. Can place mines.' },
  { id: 'viper', name: 'Viper', role: 'Fast moving attacker.' },
  { id: 'oracle', name: 'Oracle', role: 'Banks fast shots.' },
  { id: 'warden', name: 'Warden', role: 'Mobile. Can place mines.' },
  { id: 'guard', name: 'Guard', role: 'Quick attacker that can evade shots.' },
  { id: 'king', name: 'Sovereign', role: 'Elite opponent with three hearts.' },
]
export const enemyIds = new Set(guide.map(({ id }) => id))
export function encounters(value: unknown): Enemy[] {
  return Array.isArray(value) ? [...new Set(value.filter((id): id is Enemy => enemyIds.has(id)))] : []
}
