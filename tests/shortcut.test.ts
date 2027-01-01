import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/game'
import { initial } from '../src/save'
import { move, R, type Wall } from '../src/physics'

for (const [name, stage, find] of [
  ['The Citadel', 4, (w: Wall) => w.soft && w.h > w.w && w.x < 15],
  ['Black Guard', 9, (w: Wall) => w.soft && Math.abs(w.x - 17.25) < 0.01],
] as const)
test(name + ' mine shortcut blocks intact and permits a tank after blast', () => {
  const g = new Game({ ...initial, unlocked: 10 })
  g.start('practice', stage)
  const seam = g.walls.find(find)!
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
