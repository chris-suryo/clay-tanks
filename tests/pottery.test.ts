import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Game, idle } from '../src/game'
import { available, initial, load } from '../src/save'
import { Wheel } from '../src/wheel'
import { distWall, R } from '../src/physics'
test('pottery blocks yield to parked tanks and finish the quarter turn', () => {
  const w = new Wheel(15, 8.5, 0),
    tank = { x: 14.6, y: 10.4 }
  for (let k = 0; k < 600; k++) {
    w.advance([tank], [], [])
    assert.ok(w.blocks.every((b) => distWall(tank, b) >= R))
  }
  assert.ok(w.angle < Math.PI / 2)
  for (let k = 0; k < 151; k++) w.advance([], [], [])
  assert.equal(w.angle, Math.PI / 2)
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
test('trading the last wave hit preserves kills across retry and reload', () => {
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
    assert.equal(game.wave, 1)
    assert.equal(game.active.length, 4)
    game.next()
    for (const t of game.active.slice(1)) game.kill(t)
    game.step(idle())
    assert.equal(game.grace, 150)
    for (let j = 0; j < 150; j++) game.step(idle())
    assert.equal(game.active.length, 2)
    assert.equal(game.shots.length, 0)
    game.kill(game.active[1])
    game.step(idle())
    assert.equal(game.phase, 'victory')
    assert.equal(
      Object.values(game.tally).reduce((a, b) => a + b, 0),
      7,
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
