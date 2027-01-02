import type { Enemy } from './levels'

type GuideEntry = { id: Enemy; name: string; label: string; role: string; mark?: string; specialist?: boolean }
// Labels and identification marks describe the existing models and behavior.
export const guide: GuideEntry[] = [
  { id: 'brown', name: 'Brown', label: 'Sentry', role: 'Stays put. Fires slow shots.' },
  { id: 'amber', name: 'Orange', label: 'Burst sentry', role: 'Stays put. Fires in pairs.' },
  { id: 'red', name: 'Red', label: 'Attacker', role: 'Heads straight for you.', mark: 'Two turret stripes' },
  { id: 'mint', name: 'Purple', label: 'Dodge tank', role: 'Hangs back and dodges.', mark: 'Turret spot, corner tabs' },
  { id: 'plum', name: 'Green', label: 'Bounce sentry', role: 'Stays put. Shots bounce twice.', mark: 'Turret ring' },
  { id: 'gold', name: 'Yellow', label: 'Mine layer', role: 'Roams. Lays mines.' },
  { id: 'ivory', name: 'Ivory', label: 'Fast-shot sentry', role: 'Stays put. Fires fast shots.', mark: 'Turret spot' },
  { id: 'coal', name: 'Charcoal', label: 'Mine layer', role: 'Roams. Mines and fast shots.', mark: 'Turret spot' },
  { id: 'viper', name: 'Viper', label: 'Fast attacker', role: 'Fast. Circles in close.', mark: 'Pale turret stripes', specialist: true },
  { id: 'oracle', name: 'Oracle', label: 'Bounce tank', role: 'Slow. Fast shots bounce twice.', mark: 'Blue stripes, turret ring', specialist: true },
  { id: 'warden', name: 'Warden', label: 'Mine layer', role: 'Roams. Lays mines often.', mark: 'Yellow stripes, turret ring', specialist: true },
  { id: 'guard', name: 'Guard', label: 'Dodge tank', role: 'Fast. Attacks and dodges.', mark: 'Yellow stripes, barrel band', specialist: true },
  { id: 'king', name: 'Sovereign', label: 'Boss · 3 hearts', role: 'Fast. Hit it three times.', mark: 'Crown and barrel band', specialist: true },
]
export const enemyIds = new Set(guide.map(({ id }) => id))
export function encounters(value: unknown): Enemy[] {
  return Array.isArray(value) ? [...new Set(value.filter((id): id is Enemy => enemyIds.has(id)))] : []
}
