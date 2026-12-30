import { blank } from '../src/tactics'
let learned = blank()
// A deliberately simple directional controller for deterministic pacing probes.
// It has perfect information, fixed reaction intervals and no special powers.
import { Game, idle, STEP } from '../src/game'
import { W, H, levels } from '../src/levels'
import { S, angle, d, trace, visible, type Point, Routes } from '../src/physics'
import { initial } from '../src/save'
import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'

// Keep the successful input sequences fixed across revisions. Re-record only
// when deliberately changing the game rules or the level map.
const record = process.argv.includes('--record')
type Action = [
  tick: number,
  dx: number,
  dy: number,
  x: number,
  y: number,
  fire: number,
  mine: number,
]
const tapes: { name: string; ticks: number; actions: Action[] }[] = []

function trial(stage: number, pattern: number) {
  const g = new Game({ ...initial, unlocked: levels.length })
  g.start('practice', stage)
  if (record) g.habits = { ...learned }
  g.next()
  const actions: Action[] = []
  const i = idle(),
    route = new Routes()
  let shots = 0,
    turn = 0,
    tries = 0
  for (let frame = 0; frame < 36 / STEP && g.phase === 'play'; frame++) {
    const p = g.player
    if (frame % (12 + pattern) === 0) {
      turn++
      let target: Point | undefined,
        bank = false
      const foes = g.active.slice(1).sort((a, b) => d(a, p) - d(b, p))
      // Prefer a direct hit, then cracked cover, then a reflected ray.
      for (const t of foes)
        if (visible(p, t, g.walls)) {
          target = t
          break
        }
      if (!target)
        for (const t of foes) {
          const first = trace(p, t.x - p.x, t.y - p.y, g.walls, S, 1)
          if (first.wall?.soft) {
            target = t
            break
          }
        }
      if (!target)
        for (const t of foes) {
          for (const [x, y] of [
            [t.x, 2 * S - t.y],
            [t.x, 2 * (H - S) - t.y],
            [2 * S - t.x, t.y],
            [2 * (W - S) - t.x, t.y],
          ]) {
            const h = trace(p, x - p.x, y - p.y, g.walls)
            if (h.wall || h.t >= 1) continue
            const bounce = { x: p.x + (x - p.x) * h.t, y: p.y + (y - p.y) * h.t }
            if (visible(bounce, t, g.walls)) {
              target = { x, y }
              bank = true
              break
            }
          }
          if (target) break
        }
      const nearest = foes[0]
      i.aim = target ? { ...target } : { ...nearest }
      i.fire = !!target
      i.x = i.y = 0
      const direct = angle(p, nearest)
      const sign = (Math.floor(turn / 9) + pattern) % 2 ? 1 : -1
      let heading: number | undefined
      if (!target || (turn > 19 && turn % 9 < 5)) {
        route.build(nearest, g.walls)
        heading = route.toward(p, nearest, g.walls)
      }
      if (
        target &&
        !bank &&
        (nearest.wind > 0 || d(p, nearest) < 3.3 || (pattern > 1 && turn % 4 === 2))
      )
        heading = direct + (sign * Math.PI) / 2
      for (const s of g.shots) {
        const dx = p.x - s.x,
          dy = p.y - s.y
        if (s.vx * dx + s.vy * dy > 0 && d(p, s) < 4 && Math.abs(dx * s.vy - dy * s.vx) < 7) {
          heading =
            Math.atan2(s.vy, s.vx) + (Math.PI / 2) * Math.sign(dy * s.vx - dx * s.vy || sign)
        }
      }
      if (heading !== undefined) {
        if (trace(p, Math.cos(heading), Math.sin(heading), g.walls, 0.76, 0.62).hit)
          heading += sign * 1.57
        // Keyboard axes and JSON both represent a released direction as positive zero.
        i.x = Math.round(Math.cos(heading)) || 0
        i.y = Math.round(Math.sin(heading)) || 0
      }
      if (!target && tries++ % 6 === 5) i.mine = true
    }
    g.step(i)
    if (record && frame % (12 + pattern) === 0) {
      // Project the actual aim ray onto the visible table. Bank targets in
      // the solver can be beyond the wall, where a mouse cannot click.
      const dx = Math.cos(p.aim),
        dy = Math.sin(p.aim)
      const length = Math.min(
        (dx > 0 ? W - p.x : p.x) / Math.abs(dx),
        (dy > 0 ? H - p.y : p.y) / Math.abs(dy),
      )
      const x = 640 + ((p.x + length * dx - W / 2) * 1280) / 35.6
      const y =
        360 +
        (((p.y + length * dy - H / 2) * Math.sin((65 * Math.PI) / 180) -
          0.78 * Math.cos((65 * Math.PI) / 180)) *
          1280) /
          35.6
      assert.ok(Number.isFinite(x) && Number.isFinite(y))
      actions.push([frame, i.x, i.y, +x.toFixed(4), +y.toFixed(4), +i.fire, +i.mine])
    }
    i.mine = i.fire = false
    for (const f of g.events) if (f.type === 'fire' && f.kind === 'blue') shots++
    g.events.length = 0
    assert.ok(g.shots.every((s) => s.x >= 0 && s.x <= W && s.y >= 0 && s.y <= H))
  }
  return {
    result: g.phase === 'clear' ? 'clear' : g.phase === 'hit' ? 'hit' : 'timeout',
    seconds: g.elapsed,
    ticks: g.tick,
    habits: g.habits,
    actions,
    shots,
  }
}
// A solver win only counts as a replay fixture if the projected cursor
// and keyboard inputs also win. Aim projection can perturb a close ricochet.
function reproducible(stage: number, r: ReturnType<typeof trial>) {
  const g = new Game({ ...initial, unlocked: levels.length })
  g.start('practice', stage)
  g.habits = { ...learned }
  g.next()
  let at = 0
  const a = idle(),
    tilt = (65 * Math.PI) / 180
  for (let tick = 0; tick < r.ticks; tick++) {
    if (r.actions[at]?.[0] === tick) {
      const [, x, y, mx, my, fire, mine] = r.actions[at++]
      Object.assign(a, {
        x,
        y,
        fire: !!fire,
        mine: !!mine,
        aim: {
          x: 15 + ((mx - 640) * 35.6) / 1280,
          y: 8.5 + (((my - 360) * 35.6) / 1280 + 0.78 * Math.cos(tilt)) / Math.sin(tilt),
        },
      })
    }
    g.step(a)
    a.fire = a.mine = false
  }
  if (g.phase !== 'clear' || g.tick !== r.ticks) return false
  r.habits = g.habits
  return true
}
for (const [i, l] of levels.entries()) {
  const runs = Array.from({ length: 48 }, (_, p) => trial(i, p))
  const wins = runs.filter((r) => r.result === 'clear')
  const deaths = runs.filter((r) => r.result === 'hit')
  if (record) {
    const best = wins.sort((a, b) => a.ticks - b.ticks).find((r) => reproducible(i, r))
    assert.ok(best, 'No solution found for ' + l.name)
    learned = best.habits
    tapes.push({ name: l.name, ticks: best.ticks, actions: best.actions })
  }
  console.log(
    String(i + 1).padStart(2, '0'),
    l.name.padEnd(16),
    wins.length + '/48 clears',
    wins.map((r) => r.seconds.toFixed(1) + 's/' + r.shots).join(' '),
    'deaths',
    deaths.length,
    'timeouts',
    runs.filter((r) => r.result === 'timeout').length,
  )
}

if (record) {
  mkdirSync('tests/fixtures', { recursive: true })
  writeFileSync(
    'tests/fixtures/classic.json',
    '[\n' + tapes.map((t) => JSON.stringify(t)).join(',\n') + '\n]\n',
  )
}
