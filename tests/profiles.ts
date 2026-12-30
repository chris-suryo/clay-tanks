// Benchmarks, never connected to a save or the private collector. Delay, angular
// error and trigger discipline are hypotheses, not measured player identities.
import { Game, idle } from '../src/game'
import { initial } from '../src/save'
import { levels, W, H } from '../src/levels'
import { angle, d, trace, visible, Routes, R, S } from '../src/physics'
const profiles = {
  beginner: [58, 0.18, 0.35, 2, 0],
  casual: [39, 0.105, 0.55, 4, 0],
  rush: [27, 0.08, 0.92, 2, 0],
  defend: [31, 0.068, 0.76, 9, 0],
  bank: [28, 0.044, 0.8, 6, 1],
  expert: [19, 0.024, 0.95, 5, 1],
  laptop: [26, 0.044, 0.69, 5, 1],
}
const count = Number(process.argv[2] || 6)
for (let stage = 0; stage < levels.length; stage++) {
  for (const [name, [delay, error, trigger, range, bank]] of Object.entries(profiles)) {
    let clears = 0,
      hits = 0,
      fire = 0,
      time = 0,
      still = 0,
      phase = 0,
      damage = 0
    for (let n = 0; n < count; n++) {
      let seed = 319 + stage * 1000 + n
      const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
      const g = new Game({ ...initial, unlocked: 25 })
      g.start('practice', stage)
      g.next()
      const input = idle(),
        route = new Routes()
      let side = rand() < 0.5 ? -1 : 1,
        next = delay
      while (g.phase === 'play' && g.tick < 120 * (stage === 24 ? 80 : 45)) {
        if (g.tick >= next && !g.grace) {
          next = g.tick + Math.round(delay * (0.74 + 0.55 * rand()))
          const p = g.player,
            foes = g.active.slice(1).sort((a, b) => d(a, p) - d(b, p))
          let target = foes.find((t) => visible(t, p, g.walls))
          const enemy = target ?? foes[0]
          let aim: { x: number; y: number } | undefined = target
          if (!aim && trace(p, enemy.x - p.x, enemy.y - p.y, g.walls, S, 1).wall?.soft) aim = enemy
          if (!aim && bank && rand() < 0.6) {
            for (const [x, y] of [
              [enemy.x, 2 * S - enemy.y],
              [enemy.x, 2 * (H - S) - enemy.y],
              [2 * S - enemy.x, enemy.y],
              [2 * (W - S) - enemy.x, enemy.y],
            ]) {
              const h = trace(p, x - p.x, y - p.y, g.walls)
              if (
                !h.wall &&
                h.t < 1 &&
                visible({ x: p.x + (x - p.x) * h.t, y: p.y + (y - p.y) * h.t }, enemy, g.walls)
              ) {
                aim = { x, y }
                break
              }
            }
          }
          const bearing = angle(p, aim ?? enemy) + (rand() - 0.5) * error * 2
          input.aim = { x: p.x + Math.cos(bearing) * 12, y: p.y + Math.sin(bearing) * 12 }
          input.fire = !!aim && rand() < trigger
          if (rand() < 0.105) side *= -1
          route.build(enemy, g.walls)
          let dir =
            target && d(p, enemy) < range + 2
              ? angle(p, enemy) + side * (d(p, enemy) < range ? 1.92 : 1.12)
              : route.toward(p, enemy, g.walls)
          let dodge = false
          for (const s of g.shots)
            if (
              s.owner &&
              d(p, s) < (bank ? 6 : 4) &&
              rand() > 0.12 &&
              (p.x - s.x) * s.vx + (p.y - s.y) * s.vy > 0
            ) {
              dir =
                Math.atan2(s.vy, s.vx) +
                (Math.sign((p.y - s.y) * s.vx - (p.x - s.x) * s.vy || side) * Math.PI) / 2
              dodge = true
              break
            }
          if (trace(p, Math.cos(dir), Math.sin(dir), g.walls, R, 0.84, true).hit) {
            side *= -1
            dir += side * 1.57
          }
          const stop =
            !dodge && !!aim && rand() < (name === 'rush' ? 0.04 : name === 'defend' ? 0.5 : 0.31)
          input.x = stop ? 0 : Math.round(Math.cos(dir)) || 0
          input.y = stop ? 0 : Math.round(Math.sin(dir)) || 0
          input.mine = name === 'defend' && d(p, enemy) < 4 && rand() < 0.1
        }
        g.step(input)
        input.mine = input.fire = false
        g.events.length = 0
      }
      if (g.phase === 'clear') clears++
      if (g.phase === 'hit') hits++
      fire += g.stats.shots
      still += g.stats.stationary
      time += g.tick
      phase += Number(g.wave === 2)
      damage += g.detail.boss
    }
    console.log(
      stage + 1,
      name,
      count,
      clears,
      hits,
      count - clears - hits,
      fire,
      time,
      still,
      phase,
      damage,
    )
  }
}
