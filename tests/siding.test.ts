import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Freight } from '../src/railway'
import { distWall, R, trace } from '../src/physics'
import { siding } from '../src/levels'
test('freight crosses both portals and clears the loading bays', () => {
  const f = new Freight()
  let curved = false
  for (let i = 0; i < 2500; i++) {
    f.advance([])
    if (f.cars[0].a > 0.45) curved = true
    for (const box of f.boxes)
      for (const [x, y, w, h] of siding.blocks)
        assert.ok(box.x + box.w < x || box.x > x + w || box.y + box.h < y || box.y > y + h)
  }
  assert.ok(curved)
})
test('rolling cover blocks pellets and yields to occupied track', () => {
  const f = new Freight(),
    t = { x: 7, y: 5 }
  assert.ok(trace({ x: 4, y: 1 }, 0, 1, f.boxes, 0.16, 8).hit)
  for (let i = 0; i < 190; i++) {
    f.advance([t])
    assert.ok(f.boxes.every((w) => distWall(t, w) >= R))
  }
  assert.equal(f.direction, -1)
})
