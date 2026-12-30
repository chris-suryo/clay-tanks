import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Game, idle } from '../src/game'
import { available, initial, load } from '../src/save'
import { Wheel } from '../src/wheel'
import { distWall, R, d, move } from '../src/physics'
import { levels } from '../src/levels'
test('pottery blocks carry parked tanks and finish the quarter turn', () => {
  const w = new Wheel(15, 8.5, 0),
    tank = { x: 15, y: 9.5 }
  for (let k = 0; k < 600; k++) {
    w.advance([tank], [], [])
    assert.ok(w.blocks.every((b) => distWall(tank, b) >= R))
  }
  assert.ok(Math.abs(tank.x - 14) < 0.001)
  for (let k = 0; k < 151; k++) w.advance([], [], [])
  assert.equal(w.angle, Math.PI / 2)
})
test('Spin Cycle rim carries tanks past nearby cover without snapping or turning their aim', () => {
  const level = levels[23]
  for (const [x, y] of [[12, 3.2], [13.1, 4.3], [13.1, 7.6]]) {
    const wheels = level.wheels!.map(([x, y, delay]) => new Wheel(x, y, delay))
    const walls = [
      ...level.blocks.map(([x, y, w, h]) => ({x, y, w, h, soft: false, gone: false})),
      ...wheels.flatMap(w => w.blocks),
    ]
    const tank = {x, y, aim: 0.73}
    for (let tick = 0; tick < 850; tick++) {
      const before = {...tank}
      for (const wheel of wheels) wheel.advance([tank], [], [], walls)
      assert.ok(d(before, tank) < 0.3, `position jump at ${x},${y} tick ${tick}`)
      assert.ok(walls.every(w => distWall(tank, w) >= R - 0.0001))
      assert.equal(tank.aim, 0.73)
    }
    assert.ok(Array.from({length: 16}, (_, i) => {
      const copy = {...tank}, a = i * Math.PI / 8
      move(copy, Math.cos(a) * 0.2, Math.sin(a) * 0.2, walls, [copy])
      return d(copy, tank)
    }).some(distance => distance > 0.04))
  }
})
test('Freight Yard slabs fracture once and retain old damaged-save openings', () => {
  const g = new Game({ ...initial, unlocked: 18 })
  g.start('classic', 17)
  assert.equal(g.walls[1].h, 3)
  assert.equal(g.walls[12].w, 2)
  g.record(17)
  g.save.run!.broken = [2, 15]
  const next = new Game(load({ getItem: () => JSON.stringify(g.save) }))
  next.resume()
  assert.deepEqual(
    next.walls.flatMap((w, i) => (w.gone ? [i] : [])),
    [1, 12],
  )
})
test('finale loss resets every wave and tally across retry and reload', () => {
  const g = new Game({ ...initial, unlocked: 25, engineer: true })
  g.start('classic', 24)
  g.next()
  for (const t of g.active) g.kill(t)
  g.step(idle())
  assert.equal(g.phase, 'hit')
  g.next()
  const restored = new Game(load({ getItem: () => JSON.stringify(g.save) }))
  restored.resume()
  for (const game of [g, restored]) {
    assert.equal(game.wave, 0)
    assert.deepEqual(game.tally, {})
    assert.equal(game.active.length, 4)
    game.next()
    for (const t of game.active.slice(1)) game.kill(t)
    game.step(idle())
    assert.equal(game.grace, 240)
    for (let j = 0; j < 240; j++) game.step(idle())
    assert.equal(game.active.length, 3)
    for (const t of game.active.slice(1)) game.kill(t)
    game.step(idle())
    for (let j = 0; j < 300; j++) game.step(idle())
    assert.equal(game.active.length, 2)
    assert.equal(game.shots.length, 0)
    for (const hp of [2, 1, 0]) {
      game.kill(game.active[1], 0)
      assert.equal(game.health, hp)
      if (hp) {
        game.kill(game.active[1], 0)
        assert.equal(game.health, hp)
        game.armor = 0
      }
    }
    game.step(idle())
    assert.equal(game.phase, 'victory')
    assert.equal(
      Object.values(game.tally).reduce((a, b) => a + b, 0),
      6,
    )
    assert.ok(available(load({ getItem: () => JSON.stringify(game.save) })).includes(11))
  }
})
test('railway completion keeps the cap and opens only the first studio arena', () => {
  const save = load({
    getItem: () => JSON.stringify({ hat: 10, engineer: true, won: true, unlocked: 20 }),
  })
  assert.equal(save.unlocked, 21)
  assert.equal(save.hat, 10)
  assert.ok(!available(save).includes(11))
})

test('a hit against the wounded Sovereign restores the mission, earlier tally and full boss health', () => {
  const g = new Game({ ...initial, unlocked: 25, engineer: true })
  g.start('classic', 24)
  g.tally = { guard: 3, red: 6 }
  g.next()
  for (const duration of [240, 300]) {
    for (const t of g.active.slice(1)) g.kill(t, 0)
    g.step(idle())
    assert.equal(g.grace, duration)
    for (let i = 0; i < duration; i++) g.step(idle())
  }
  const king = g.active[1]
  g.kill(king, 0)
  assert.equal(g.health, 2)
  assert.equal(g.walls.filter((w) => w.soft && w.gone).length, 2)
  g.kill(g.player, king.id)
  g.step(idle())
  assert.equal(g.phase, 'hit')
  assert.deepEqual(g.tally, { guard: 3, red: 6 })
  assert.equal(g.lives, 2)
  g.next()
  assert.equal(g.wave, 0)
  assert.equal(g.health, 3)
  assert.equal(g.walls.filter((w) => w.gone).length, 0)
  assert.equal(g.active.length, 4)
})
test('upgrading an older duel keeps earned progress and does not replace the eliminated roster with phantom kills', () => {
  const g = new Game({ ...initial, unlocked: 23, engineer: true })
  g.start('classic', 22)
  const run = g.save.run!
  run.lives = 2
  run.tally = { red: 7, mint: 4, plum: 3 }
  run.dead = [2, 3, 5]
  const s = load({ getItem: () => JSON.stringify(g.save) })
  assert.equal(s.run?.lives, 2)
  assert.deepEqual(s.run?.dead, [])
  assert.deepEqual(s.run?.tally, { red: 6, mint: 3, plum: 2 })
  assert.equal(s.unlocked, 23)
  assert.ok(s.engineer)
})
test('the same opponent keeps its firing behavior across encounters', () => {
  const model = (stage: number) => {
    const g = new Game({ ...initial, unlocked: 25 })
    g.start('practice', stage)
    g.next()
    g.walls = []
    g.wheels = []
    g.freight = undefined
    const t = g.tanks[1]
    Object.assign(t, { kind: 'coal', x: 14, y: 5, aim: Math.PI, heading: Math.PI, cool: 0 })
    g.tanks = [g.player, t]
    Object.assign(g.player, { x: 5, y: 8 })
    for (let i = 0; i < 120; i++) g.step(idle())
    assert.ok(g.stats.enemyShots > 0)
    return [t.cool, t.wind, t.distance, g.shots]
  }
  assert.deepEqual(model(9), model(21))
})
