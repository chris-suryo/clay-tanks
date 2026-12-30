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
test('rolling cover blocks pellets and pushes an occupant without stopping', () => {
  const f = new Freight(),
    t = { x: 7, y: 5 }
  assert.ok(trace({ x: 4, y: 1 }, 0, 1, f.boxes, 0.16, 8).hit)
  for (let i = 0; i < 190; i++) {
    f.advance([t])
    assert.ok(f.boxes.every((w) => distWall(t, w) >= R - 1e-8))
  }
  assert.equal(f.pos, 1330)
  assert.ok(t.x > 7 && Math.abs(t.y - 5) > 1.4)
})
test('freight keeps tanks inside portals, separated and clear of loading bays', () => {
  const f = new Freight()
  const walls = [
    ...f.boxes,
    ...siding.blocks.map(([x, y, w, h]) => ({ x, y, w, h, soft: false, gone: false })),
  ]
  const tanks = [
    { x: 28, y: 9.8 },
    { x: 29.2, y: 11 },
    { x: 16, y: 8 },
    { x: 17.6, y: 8 },
  ]
  for (let i = 0; i < 2600; i++) {
    f.advance(tanks, walls)
    for (const t of tanks) {
      assert.ok(t.x >= R && t.x <= 30 - R && t.y >= R && t.y <= 17 - R)
      assert.ok(walls.every((w) => distWall(t, w) >= R - 1e-8))
      assert.ok(tanks.every((o) => o === t || Math.hypot(o.x - t.x, o.y - t.y) >= 2 * R - 1e-8))
    }
  }
})
