// Simulated inputs only. No network, browser history, or personal identifiers.
import { Game, idle } from '../src/game'
import { initial } from '../src/save'
import { levels } from '../src/levels'
import { d, visible, angle, trace, R } from '../src/physics'
import { writeFileSync } from 'node:fs'
const results = []
for (const [stage, l] of levels.entries()) {
  for (const style of ['idle', 'sentry', 'rush', 'evade', 'patrol', 'defend']) {
    const count = style === 'idle' ? 1 : 80
    const batch: { result: string; self: number; friendly: number; enemyMines: number }[] = []
    for (let n = 0; n < count; n++) {
      const seed = 773 + 100 * stage + n
      let state = seed
      const rng = () => (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296
      const g = new Game({ ...initial, unlocked: levels.length })
      g.start('practice', stage)
      g.next()
      const input = idle(),
        interval = 14 + Math.floor(rng() * 33)
      let sign = rng() < 0.5 ? -1 : 1,
        heading = rng() * 6.28,
        pressure = 0,
        firstLoss = -1
      const map = new Array(24).fill(0)
      while (g.phase === 'play' && g.tick < 120 * 24) {
        const p = g.player
        if (g.tick % 24 === 0) {
          map[Math.min(3, Math.floor(p.y / 3.5)) * 6 + Math.min(5, Math.floor(p.x / 4))]++
          if (g.shots.some((s) => s.owner && d(s, p) < 4)) pressure++
        }
        if (style !== 'idle' && g.tick % interval === 0) {
          const foes = g.active.slice(1).sort((a, b) => d(a, p) - d(b, p)),
            seen = foes.find((t) => visible(t, p, g.walls)),
            t = seen ?? foes[0]
          const a = angle(p, t),
            aim = a + (rng() - 0.5) * 0.17
          input.aim = { x: p.x + Math.cos(aim) * 10, y: p.y + Math.sin(aim) * 10 }
          input.fire = style !== 'evade' && (!!seen || rng() < 0.15)
          if (style !== 'sentry') {
            if (rng() < 0.12) sign *= -1
            if (style === 'rush') heading = a + sign * (d(p, t) < 3 ? 1.5 : 0.22)
            if (style === 'defend') heading = a + sign * (d(p, t) < 7 ? 2.14 : 1.18)
            if (style === 'evade' || style === 'patrol') heading += sign * 0.23
            if (style === 'defend' || style === 'evade')
              for (const s of g.shots)
                if (s.owner && d(p, s) < 5) heading = Math.atan2(s.vy, s.vx) + sign * 1.57
            if (trace(p, Math.cos(heading), Math.sin(heading), g.walls, R, 0.86, true).hit)
              heading += sign * (1.5 + rng())
            input.x = Math.cos(heading)
            input.y = Math.sin(heading)
            input.mine = style === 'defend' && d(p, t) < 4 && rng() < 0.15
          }
        }
        g.step(input)
        input.mine = input.fire = false
        g.events.length = 0
        if (firstLoss < 0 && g.active.length < l.foes.length + 1 && p.alive) firstLoss = g.tick
      }
      const row = {
        stage: stage + 1,
        style,
        seed,
        interval,
        result: g.phase === 'play' ? 'timeout' : g.phase,
        ticks: g.tick,
        firstLoss,
        pressure,
        map,
        ...g.stats,
        habits: g.habits,
      }
      batch.push(row)
      results.push(row)
    }
    console.log(
      stage + 1,
      style,
      count,
      ...['clear', 'hit', 'timeout'].map((k) => batch.filter((x) => x.result === k).length),
      ...(['self', 'friendly', 'enemyMines'] as const).map((k) => batch.reduce((s, x) => s + x[k], 0)),
    )
  }
}
writeFileSync('captures/trials.json', JSON.stringify(results))
