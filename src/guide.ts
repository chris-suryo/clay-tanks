import type { Enemy } from './levels'

type GuideEntry = { id: Enemy; name: string; label: string; role: string; mark?: string; specialist?: boolean }
// Labels and identification marks describe the existing models and behavior.
export const guide: GuideEntry[] = [
  { id: 'brown', name: 'Brown', label: 'Sentry', role: 'Stationary. Fires slow shots.' },
  { id: 'amber', name: 'Orange', label: 'Burst sentry', role: 'Stationary. Fires a pair of shots.' },
  { id: 'red', name: 'Red', label: 'Attacker', role: 'Mobile. Presses the attack.', mark: 'Two turret stripes' },
  { id: 'mint', name: 'Purple', label: 'Dodge tank', role: 'Mobile. Dodges and fires.', mark: 'Turret spot and corner tabs' },
  { id: 'plum', name: 'Green', label: 'Bank sentry', role: 'Stationary. Banks shots off cover.', mark: 'Turret ring' },
  { id: 'gold', name: 'Yellow', label: 'Mine layer', role: 'Mobile. Can place mines.' },
  { id: 'ivory', name: 'Ivory', label: 'Fast-shot sentry', role: 'Stationary. Fires fast shots.', mark: 'Turret spot' },
  { id: 'coal', name: 'Charcoal', label: 'Mine layer', role: 'Mobile. Can place mines.', mark: 'Turret spot' },
  { id: 'viper', name: 'Viper', label: 'Fast attacker', role: 'Fast moving attacker.', mark: 'Pale angled turret stripes', specialist: true },
  { id: 'oracle', name: 'Oracle', label: 'Bank specialist', role: 'Banks fast shots.', mark: 'Angled stripes and turret ring', specialist: true },
  { id: 'warden', name: 'Warden', label: 'Mine specialist', role: 'Mobile. Can place mines.', mark: 'Angled stripes and turret ring', specialist: true },
  { id: 'guard', name: 'Guard', label: 'Evasive attacker', role: 'Quick attacker that can evade shots.', mark: 'Angled stripes and barrel band', specialist: true },
  { id: 'king', name: 'Sovereign', label: 'Boss · 3 hearts', role: 'Elite opponent with three hearts.', mark: 'Crown and barrel band', specialist: true },
]
export const enemyIds = new Set(guide.map(({ id }) => id))
export function encounters(value: unknown): Enemy[] {
  return Array.isArray(value) ? [...new Set(value.filter((id): id is Enemy => enemyIds.has(id)))] : []
}
