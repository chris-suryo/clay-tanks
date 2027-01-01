import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Freight, junctionSwitch } from '../src/railway'
import { Game } from '../src/game'
import { initial } from '../src/save'
import { distWall, R, d } from '../src/physics'

test('Junction switch selects the approaching train on shared track and queues later changes', () => {
  const f = new Freight('junction')
  const before = f.cars.map(p => ({...p}))
  f.switchRoute(); assert.equal(f.branch,1)
  f.advance([], [], 0)
  assert.ok(f.cars.every((p,i) => d(p,before[i]) < 1e-8))
  f.pos = 1120; f.advance([], [], 0)
  const boxes = f.boxes.map(p => ({...p}))
  f.switchRoute(); f.advance([], [], 0)
  assert.ok(f.boxes.every((p,i) => d(p,boxes[i]) < 1e-8))
  f.switchRoute()
  f.pos = 1300; f.advance([], [], 0)
  const current = f.cars.map(p => ({...p}))
  assert.equal(f.routeChoice,0)
  f.switchRoute(); assert.equal(f.routeChoice,1)
  assert.equal(f.branch,1)
  f.advance([], [], 0)
  assert.ok(f.cars.every((p,i) => d(p,current[i]) < 1e-8))
  f.pos = 3200; f.advance([], [], 1.5)
  assert.equal(f.branch,1); assert.equal(f.queuedBranch,undefined)
  assert.ok(f.cars.every(p => p.x < -1.4))
})

test('player can shoot the signal from Junction spawn; enemy shots do not operate it', () => {
  const g = new Game({...initial, unlocked:25})
  g.start('practice',18); g.next()
  const p = g.player
  p.aim = Math.atan2(junctionSwitch.y-p.y, junctionSwitch.x-p.x)
  g.shoot(p)
  for (let i=0; i<100 && g.shots.some(s=>!s.gone); i++) for (const s of g.shots) if (!s.gone) g.travel(s,1/120)
  assert.equal(g.freight!.branch,1)
  const enemy = {x:junctionSwitch.x,y:junctionSwitch.y,vx:1,vy:0,owner:1,bounces:0,gone:false,armed:true,age:1}
  g.contacts(enemy)
  assert.equal(g.freight!.branch,1)
})

test('both switch routes keep train and two actors clear of terrain', () => {
  for (const route of [0,1]) {
    const g = new Game({...initial,unlocked:25}); g.start('practice',18); g.next()
    const f=g.freight!; if(route)f.switchRoute()
    const tanks=[{x:12,y:9},{x:16,y:13}]
    for(let i=0;i<1700;i++) {
      f.advance(tanks,g.walls)
      for(const t of tanks) {
        assert.ok(t.x>=R && t.x<=30-R && t.y>=R && t.y<=17-R)
        assert.ok(g.walls.every(w=>w.gone || distWall(t,w)>=R-1e-7))
        assert.ok(tanks.every(o=>o===t || d(t,o)>=2*R-1e-7))
      }
    }
  }
})

test('the chosen route brings the train through different tactical lanes', () => {
  const lower = new Freight('junction'), upper = new Freight('junction')
  upper.switchRoute()
  lower.pos = upper.pos = 1750
  lower.advance([], [], 0); upper.advance([], [], 0)
  assert.ok(lower.cars[0].y > 12)
  assert.ok(upper.cars[0].y < 5)
  assert.ok(Math.abs(lower.cars[0].x - upper.cars[0].x) < 0.01)
})

test('two quick shells set the signal once; a later shot sets it back', () => {
  const g = new Game({...initial, unlocked:25})
  g.start('practice',18); g.next()
  const hit = () => g.contacts({x:junctionSwitch.x,y:junctionSwitch.y,vx:1,vy:0,owner:0,bounces:1,gone:false,armed:true,age:1})
  hit(); g.tick += 10; hit()
  assert.equal(g.freight!.branch,1)
  g.tick += 36; hit()
  assert.equal(g.freight!.branch,0)
})

test('a car that rolls onto a shell stops it', () => {
  const g = new Game({...initial, unlocked:25})
  g.start('practice',18); g.next()
  for (const t of g.tanks.slice(1)) t.cool = 99
  for (let i=0;i<120;i++) g.step({x:0,y:0,aim:{x:0,y:0},fire:false,mine:false})
  const box = g.freight!.boxes.find(b => !b.gone && b.w > 0.5 && b.x > 1)!
  const s = {x:box.x+box.w/2,y:box.y+box.h/2,vx:0.01,vy:0,owner:1,bounces:1,gone:false,armed:true,age:1}
  g.shots = [s]
  g.step({x:0,y:0,aim:{x:0,y:0},fire:false,mine:false})
  assert.ok(s.gone)
})
