import type { Game } from './game'
import { levels } from './levels'
const key = 'clay.five.history.1'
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
// Only the authenticated loopback host advertises a collector.
export const privateLab =
  !!document.querySelector('meta[name="private-lab"]') && location.hostname === '127.0.0.1'
const consent = 'clay.private.optin.v1'
const prefix = 'clay.private.pending.'
function enabled() {
  try {
    return privateLab && localStorage.getItem(consent) === 'yes'
  } catch {
    return false
  }
}
export let sharing = enabled()
let active: AbortController | undefined
let timer = 0
function pending() {
  return Object.keys(localStorage).filter((k) => k.startsWith(prefix))
}
function stop() {
  sharing = false
  active?.abort()
  window.clearTimeout(timer)
  try {
    localStorage.removeItem(consent)
    for (const k of pending()) localStorage.removeItem(k)
  } catch {}
}
export function clearLog() {
  stop()
  try {
    localStorage.removeItem(key)
  } catch {}
}
export function share() {
  if (!privateLab) return
  if (sharing) return stop()
  try {
    for (const k of pending()) localStorage.removeItem(k)
    localStorage.setItem(consent, 'yes')
    sharing = enabled()
  } catch {
    sharing = false
  }
}
async function flush() {
  if (active || !enabled()) return
  active = new AbortController()
  const controller = active
  try {
    while (enabled()) {
      const k = pending()[0]
      if (!k) return
      const body = localStorage.getItem(k)
      if (!body) continue
      const timeout = window.setTimeout(() => controller.abort(), 10000)
      try {
        const response = await fetch('/api/attempt', {
          method: 'POST',
          body,
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          redirect: 'error',
          referrerPolicy: 'origin',
          credentials: 'same-origin',
        })
        if (![204, 400, 413].includes(response.status)) throw Error()
        localStorage.removeItem(k)
      } finally {
        window.clearTimeout(timeout)
      }
    }
  } catch {
    window.clearTimeout(timer)
    if (enabled()) timer = window.setTimeout(flush, 30000)
  } finally {
    active = undefined
  }
}
if (privateLab) {
  window.addEventListener('online', flush)
  window.addEventListener('pageshow', flush)
  window.addEventListener('storage', (e) => {
    if (e.key === consent || e.key === null) {
      sharing = enabled()
      if (!sharing) active?.abort()
    }
  })
  void flush()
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
  if (!sharing || !enabled()) return
  try {
    const {
      stage,
      mode,
      result,
      ticks,
      shots,
      kills,
      self,
      friendly,
      stationary,
      mines,
      bankHits,
      enemyShots,
    } = row
    const id = crypto.randomUUID()
    if (pending().length >= 200) throw Error()
    localStorage.setItem(
      prefix + id,
      JSON.stringify({
        id,
        stage,
        mode,
        result,
        ticks,
        shots,
        kills,
        self,
        friendly,
        stationary,
        mines,
        bankHits,
        enemyShots,
      }),
    )
    void flush()
  } catch {
    notice('Could not queue this result. Check browser storage.')
  }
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
// Session only. The selected track stays in the browser.
const track = new Audio()
track.loop = true
track.volume = 0.28
export function chooseMusic(notice: (s: string) => void) {
  if (track.src) {
    track.pause()
    URL.revokeObjectURL(track.src)
    track.removeAttribute('src')
    notice('Music off')
    return
  }
  const input = document.createElement('input')
  input.type = 'file'
  input.accept = 'audio/*'
  input.onchange = () => {
    if (input.files?.[0]) {
      track.src = URL.createObjectURL(input.files[0])
      track
        .play()
        .then(() => notice('Music on · tap Music again to stop'))
        .catch(() => notice('Tap again or try another audio file.'))
    }
  }
  input.click()
}
export function music(on: boolean) {
  if (!on) track.pause()
  else if (track.src) void track.play().catch(() => {})
}
