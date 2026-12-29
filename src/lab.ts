import type { Game } from './game'
import { levels } from './levels'
const key =
  'clay.five.history.1' +
  (new URLSearchParams(location.search).get('chapter') === '3' ? '.drafting' : '')
type Row = {
  stage: number
  mode: string
  result: string
  ticks: number
  shots: number
  kills: number
  self: number
  friendly: number
}
export function historyRows(): Row[] {
  try {
    const data = JSON.parse(localStorage.getItem(key) ?? '[]')
    return Array.isArray(data)
      ? data
          .filter(
            (r) =>
              Number.isInteger(r?.stage) &&
              r.stage >= 1 &&
              r.stage <= levels.length &&
              ['shots', 'ticks', 'kills', 'self', 'friendly'].every((f) => Number.isFinite(r[f])),
          )
          .slice(-200)
      : []
  } catch {
    return []
  }
}
export let sharing = false
export function clearLog() {
  sharing = false
  try {
    localStorage.removeItem(key)
  } catch {}
}
export function share() {
  sharing = !sharing
}
export function log(g: Game, notice: (text: string) => void) {
  const row = {
    stage: g.stage + 1,
    mode: g.mode,
    result: g.phase,
    ticks: g.tick,
    ...g.stats,
    habits: { ...g.habits },
  }
  try {
    localStorage.setItem(key, JSON.stringify([...historyRows().slice(-199), row]))
  } catch {
    notice('No space for playtest history.')
  }
  if (!sharing) return
  const { stage, result, ticks, shots, kills, self, friendly } = row
  fetch('/api/attempt', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ stage, result, ticks, shots, kills, self, friendly }),
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
  })
    .then((r) => {
      if (r.status !== 204) throw Error()
    })
    .catch(() => {
      sharing = false
      notice('No collector. Sharing switched off.')
    })
}
export function download() {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(
    new Blob([JSON.stringify(historyRows(), null, 2)], { type: 'application/json' }),
  )
  link.download = 'clay-five.json'
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 5000)
}
export function table() {
  const rows = historyRows()
  return (
    '<table><thead><tr><th>Mission</th><th>Tries</th><th>Wins</th><th>Best</th></tr></thead><tbody>' +
    levels
      .map((l, i) => {
        const set = rows.filter((r) => r.stage === i + 1),
          wins = set.filter((r) => ['clear', 'victory'].includes(r.result))
        return (
          '<tr><th>' +
          l.name +
          '</th><td>' +
          set.length +
          '</td><td>' +
          wins.length +
          '</td><td>' +
          (wins.length ? (Math.min(...wins.map((r) => r.ticks)) / 120).toFixed(1) + 's' : '—') +
          '</td></tr>'
        )
      })
      .join('') +
    '</tbody></table>'
  )
}
