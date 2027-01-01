import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Game, idle } from '../src/game'
import { levels } from '../src/levels'
import { load, initial, earned } from '../src/save'
import { R, distWall } from '../src/physics'
const reload = (g: Game) => new Game(load({ getItem: () => JSON.stringify(g.save) }))
const tapes = JSON.parse(readFileSync('tests/fixtures/classic.json', 'utf8')) as {
  ticks: number
  actions: number[][]
}[]
test('reload twice at all 25 Classic briefings without duplicating hearts, score or hats', () => {
  let g = new Game()
  g.start('classic')
  const tilt = (Math.PI * 65) / 180
  let checkpoint = {}
  for (const [i, t] of tapes.entries()) {
    const run = JSON.stringify(g.save)
    for (let j = 0; j < 2; j++) {
      g = reload(g)
      g.resume()
      assert.equal(g.stage, i)
      assert.equal(g.phase, 'brief')
      assert.equal(JSON.stringify(g.save), run)
    }
    if (i % 5 === 0) checkpoint = { ...g.tally }
    // Fork each real briefing save and force a last-life loss off the replay path.
    const lost = reload(g)
    lost.resume()
    lost.next()
    lost.lives = 1
    lost.kill(lost.player)
    lost.step(idle())
    assert.equal(lost.phase, 'over')
    const restored = reload(lost)
    restored.resume()
    assert.equal(restored.stage, i - (i % 5))
    assert.equal(restored.lives, 3)
    assert.deepEqual(restored.tally, checkpoint)
    assert.equal(restored.save.unlocked, g.save.unlocked)
    g.next()
    const input = idle()
    let at = 0
    for (let k = 0; k < t.ticks; k++) {
      if (t.actions[at]?.[0] === k) {
        const [, x, y, mx, my, fire, mine] = t.actions[at++]
        Object.assign(input, {
          x,
          y,
          fire: !!fire,
          hold: true, // The tape was recorded with the 205 ms cadence.
          mine: !!mine,
          aim: {
            x: 15 + ((mx - 640) * 35.6) / 1280,
            y: 8.5 + (((my - 360) * 35.6) / 1280 + 0.78 * Math.cos(tilt)) / Math.sin(tilt),
          },
        })
      }
      g.step(input)
      input.fire = input.mine = false
      g.events.length = 0
    }
    assert.equal(g.phase, i === levels.length - 1 ? 'victory' : 'clear', 'stage ' + (i + 1))
    const expected = levels.slice(0, i + 1).reduce((n, l) => n + l.foes.length, 0)
    assert.equal(
      Object.values(g.tally).reduce((a, b) => a + b, 0),
      expected,
    )
    assert.ok(g.lives <= 5)
  }
  assert.equal(earned(reload(g).save), 12)
  assert.equal(reload(g).save.run, null)
})
test('seeded hostile input: 160 movement/fire/mine runs with pause, retry and finite collision checks', () => {
  for (let n = 0; n < 160; n++) {
    let seed = 314159 + n
    const rng = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
    const g = new Game({ ...initial, unlocked: levels.length })
    g.start('practice', n % levels.length)
    g.next()
    const a = idle()
    for (let k = 0; k < 720; k++) {
      if (k % 18 === 0) {
        a.x = Math.floor(rng() * 3) - 1
        a.y = Math.floor(rng() * 3) - 1
        a.aim = { x: 34 * rng() - 2, y: 21 * rng() - 2 }
      }
      a.fire = rng() < 0.3
      a.mine = rng() < 0.006
      if (k % 100 === 0) {
        const tick = g.tick
        g.pause()
        g.step(a)
        assert.equal(g.tick, tick)
        g.pause()
      }
      g.step(a)
      g.events.length = 0
      assert.ok(
        g.shots.filter((s) => s.owner === 0).length <= 5 && g.mines.filter((m) => !m.enemy).length <= 2,
      )
      for (const t of g.active) {
        assert.ok(Number.isFinite(t.x + t.y + t.aim))
        assert.ok(
          t.x >= R - 0.001 && t.y >= R - 0.001 && t.x <= 30 - R + 0.001 && t.y <= 17 - R + 0.001,
        )
        for (const w of g.walls)
          if (!w.gone)
            assert.ok(
              distWall(t, w) >= R - 0.001,
              'collision trial ' + n + ' tick ' + k + ' tank ' + t.id,
            )
      }
      if (g.phase !== 'play') {
        g.next()
        g.next()
      }
    }
    assert.equal(g.lives, 3)
    assert.equal(g.save.run, null)
  }
})
test('invalid stored quality falls back to the device default and valid preferences win', () => {
  const prior = initial.quality
  try {
    initial.quality = 'fast'
    for (const v of ['{', 'null', '{}', '{"quality":"auto"}'])
      assert.equal(load({ getItem: () => v }).quality, 'fast')
    assert.equal(load({ getItem: () => '{"quality":"fine"}' }).quality, 'fine')
  } finally {
    initial.quality = prior
  }
})
