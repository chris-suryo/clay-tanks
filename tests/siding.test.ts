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
  assert.equal(f.pos, 1235)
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
import { levels } from '../src/levels'
import { load, available } from '../src/save'
test('all railway paths clear terrain and change branches only offscreen', () => {
  for (const l of levels.slice(15,20)) {
    const f = new Freight(l.line)
    let switches = 0
    for (let k = 0; k < 3700; k++) {
      const previous = f.branch
      f.advance([])
      assert.equal(f.cars.length, 5)
      if (f.branch !== previous) {
        switches++
        assert.ok(f.cars.every((p) => p.x < -1.4))
      }
      for (const b of f.boxes) {
        assert.ok(b.y > 0 && b.y + b.h < 17)
        for (const [x, y, w, h] of l.blocks)
          assert.ok(b.x + b.w < x || b.x > x + w || b.y + b.h < y || b.y > y + h, l.name)
      }
    }
    assert.equal(switches, l.line === 'junction' ? 2 : 0)
  }
})
test('old victory opens the railway but reserves the engineer cap for the new finale', () => {
  const read = (unlocked: number, engineer = false) =>
    load({ getItem: () => JSON.stringify({ won: true, unlocked, engineer, hat: 10 }) })
  assert.equal(read(15).unlocked, 16)
  assert.equal(read(20).hat, 0)
  assert.ok(!available(read(15)).includes(10))
  assert.equal(read(20, true).hat, 10)
})
import { Game } from '../src/game'
test('pairing grants practice only without changing saves or campaign rewards', () => {
  const g = new Game()
  const before = JSON.stringify(g.save)
  g.paired = true
  g.start('classic', levels.length - 1)
  assert.equal(g.phase, 'menu')
  g.start('practice', levels.length - 1)
  assert.equal(g.stage, levels.length - 1)
  assert.equal(JSON.stringify(g.save), before)
  g.paired = false
  assert.equal(g.practiceLimit, 1)
})
