import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/game'
import { initial } from '../src/save'
import { move, R } from '../src/physics'

test('Black Guard mine shortcut blocks intact and permits a tank after blast', () => {
  const g = new Game({ ...initial, unlocked: 10 })
  g.start('practice', 9)
  const seam = g.walls.find(w => w.soft && Math.abs(w.x - 17.25) < 0.01)!
  assert.ok(seam && seam.h > 2 * R)
  const y = seam.y + seam.h / 2
  const attempt = () => {
    const p = {x: seam.x - R - 0.2, y}
    for (let i = 0; i < 120; i++) move(p, 0.04, 0, g.walls, [p])
    return p.x
  }
  assert.ok(attempt() < seam.x)
  g.blast({x: seam.x - 1, y, ttl: 0, gone: false})
  assert.equal(seam.gone, true)
  assert.ok(attempt() > seam.x + seam.w + R)
})
