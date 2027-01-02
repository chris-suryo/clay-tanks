import test from 'node:test'
import assert from 'node:assert/strict'
import { Game, idle, STEP, type Input, type Shot } from '../src/game'
import { levels, partners, W, H } from '../src/levels'
import { R, d, distWall } from '../src/physics'
import { initial } from '../src/save'
import { coopKey, loadCoop, saveCoop } from '../src/coop'
const foes = (g: Game) => g.tanks.filter((t) => t.kind !== 'blue')
function coop(stage = 0) {
  const g = new Game({ ...initial, unlocked: 25 })
  g.coop = { stage, over: false, tally: {}, checkpoint: {} }
  g.startCoop(true)
  g.next()
  return g
}
function calm(g: Game) {
  for (const t of foes(g)) t.cool = 1e6
  g.squad.nextAttack = 1e9
}
const run = (g: Game, seconds: number, ...inputs: Input[]) => {
  for (let i = 0; i < Math.round(seconds / STEP) && g.phase === 'play'; i++) g.step(...inputs)
}
const shell = (owner: number, x: number, y: number, vx: number): Shot => ({
  owner, x, y, vx, vy: 0, bounces: 0, gone: false, armed: true, age: 1,
})
test('each player drives, aims, fires and mines with their own input', () => {
  const g = coop(3),
    [a, b] = g.players
  calm(g)
  assert.equal(b.seat, 1)
  const at = { ax: a.x, bx: b.x }
  run(g, 0.3, { ...idle(), x: 1 }, { ...idle(), y: 1 })
  assert.ok(a.x > at.ax + 0.3 && Math.abs(b.x - at.bx) < 0.01)
  const fire = { ...idle(), fire: true, aim: { x: 30, y: 1 } }
  for (let i = 0; i < 8; i++) g.step(idle(), fire)
  assert.equal(g.shots.filter((s) => s.owner === b.id).length, 5)
  g.step(fire, idle())
  assert.equal(g.shots.filter((s) => s.owner === a.id).length, 1)
  for (let i = 0; i < 300; i++) g.step(idle(), { ...idle(), mine: true })
  assert.equal(g.mines.filter((m) => m.owner === b.id).length, 2)
  g.step({ ...idle(), mine: true, detonate: true }, idle())
  assert.equal(g.mines.length, 3)
})
test('one tank down: the other plays on, and both return for the next mission', () => {
  for (const lost of [0, 1]) {
    const g = coop(1)
    calm(g)
    g.kill(g.players[lost])
    run(g, 0.5, { ...idle(), fire: true }, { ...idle(), fire: true })
    assert.equal(g.phase, 'play')
    assert.ok(g.shots.every((s) => s.owner !== g.players[lost].id))
    for (const t of foes(g)) g.kill(t, g.players[1 - lost].id)
    g.step(idle(), idle())
    assert.equal(g.phase, 'clear')
    assert.equal(g.coop?.stage, 2)
    g.next()
    assert.equal(g.stage, 2)
    assert.deepEqual(g.players.map((p) => p.alive), [true, true])
  }
})
test('both tanks down ends the run, even when the last enemy goes with them', () => {
  const g = coop(7)
  calm(g)
  for (const p of g.players) g.kill(p)
  for (const t of foes(g)) g.kill(t)
  g.step(idle(), idle())
  assert.equal(g.phase, 'over')
  assert.deepEqual(g.coop, { stage: 7, over: true, tally: {}, checkpoint: {} })
  g.startCoop(true)
  assert.equal(g.stage, 5)
  g.startCoop()
  assert.equal(g.stage, 0)
})
test('co-op has no lives: no bonus, no heart, and the saved solo run is untouched', () => {
  const save = { ...initial, unlocked: 25 }
  const g = new Game(save)
  g.start('classic', 6)
  const before = JSON.stringify([save.run, save.records, save.unlocked, save.won])
  g.coop = { stage: 4, over: false, tally: {}, checkpoint: {} }
  g.startCoop(true)
  for (let stage = 4; stage < 25; stage++) {
    g.next()
    for (let wave = 0; wave < 3 && g.phase === 'play'; wave++) {
      for (const t of foes(g)) while (t.alive) { g.armor = 0; g.kill(t, 0) }
      for (let i = 0; i < 320 && g.phase === 'play' && !foes(g).some((t) => t.alive); i++) g.step(idle(), idle())
    }
    assert.equal(g.phase, stage === 24 ? 'victory' : 'clear')
    assert.ok(!g.bonus && !g.toppers.length)
    if (stage < 24) g.next()
  }
  assert.equal(g.coop, null)
  assert.equal(JSON.stringify([save.run, save.records, save.unlocked, save.won]), before)
  g.resume()
  assert.equal(g.stage, 6)
  assert.equal(g.players.length, 1)
  assert.equal(g.tanks.filter((t) => t.kind === 'blue').length, 1)
})
test('teammates can hit each other, and a mine waits for its owner or an enemy', () => {
  const g = coop(0),
    [a, b] = g.players
  calm(g)
  Object.assign(a, { x: 5, y: 8.5 })
  Object.assign(b, { x: 9, y: 8.5 })
  g.walls = []
  g.step(idle(), { ...idle(), mine: true })
  const mine = g.mines[0]
  Object.assign(b, { x: 15 })
  Object.assign(a, { x: mine.x - 1 })
  run(g, 1, idle(), idle())
  assert.ok(mine.ttl > 2, 'a partner nearby must not set it off')
  g.blast(mine)
  assert.ok(!a.alive && b.alive)
  assert.equal(g.pockets[0].cause, 'mate-mine')
  const h = coop(0)
  calm(h)
  h.walls = []
  Object.assign(h.players[0], { x: 5, y: 8.5 })
  Object.assign(h.players[1], { x: 9, y: 8.5 })
  h.shots.push(shell(0, 6.5, 8.5, 8))
  run(h, 0.4, idle(), idle())
  assert.ok(!h.players[1].alive)
  assert.equal(h.pockets[1].cause, 'mate-shot')
})
test('power-ups belong to whoever drives over them', () => {
  // No current mission has one, so borrow the first. A heart is a shield here.
  levels[0].pickup = ['heart', 15, 8.5]
  try {
    const g = coop(0)
    calm(g)
    assert.equal(g.item?.[0], 'shield')
    Object.assign(g.players[1], { x: 15, y: 8.5 })
    g.step(idle(), idle())
    assert.ok(g.pockets[1].shield && !g.shield && g.lives === 1)
    g.kill(g.players[1])
    assert.ok(g.players[1].alive && !g.pockets[1].shield)
  } finally {
    delete levels[0].pickup
  }
})
test('enemies hunt whichever player is near, and switch when one falls', () => {
  const g = coop(0),
    [a, b] = g.players
  g.walls = []
  const t = foes(g)[0]
  Object.assign(a, { x: 3, y: 3 })
  Object.assign(b, { x: 12, y: 12 })
  Object.assign(t, { x: 15, y: 13 })
  assert.equal(g.hunt(t).seat, 1)
  b.alive = false
  assert.equal(g.hunt(t).seat, 0)
  b.alive = true
  Object.assign(a, { x: 14, y: 13 })
  Object.assign(b, { x: 2, y: 2 })
  g.tick = t.id % 48
  assert.equal(g.hunt(t).seat, 0)
})
test('every mission gives player two a clear, safe start', () => {
  assert.equal(partners.length, levels.length)
  levels.forEach((level, i) => {
    const g = coop(i),
      [a, b] = g.players,
      name = 'mission ' + (i + 1)
    assert.ok(b.x >= R + 0.1 && b.x <= W - R - 0.1 && b.y >= R + 0.1 && b.y <= H - R - 0.1, name)
    assert.ok(g.walls.every((w) => distWall(b, w) > R + 0.1), name + ' is blocked')
    assert.ok(d(a, b) > 6.3, name + ' starts the players too close: ' + d(a, b))
    for (const t of foes(g).filter((t) => t.alive)) assert.ok(d(b, t) > 5, name + ' starts next to an enemy')
    for (const w of g.wheels) assert.ok(d(b, w) > 4, name + ' starts on a turntable')
    // Nobody moves. No one should fall faster than solo's own quickest opening.
    const still = g.players.map((p) => ({ ...idle(), aim: { x: p.x + Math.cos(p.aim) * 5, y: p.y + Math.sin(p.aim) * 5 } }))
    run(g, 1.6, ...still)
    assert.ok(a.alive && b.alive, name + ' is hit at once')
  })
})
test('co-op progress is stored apart from the solo save', () => {
  const box = new Map<string, string>()
  const storage = {
    getItem: (k: string) => box.get(k) ?? null,
    setItem: (k: string, v: string) => void box.set(k, v),
    removeItem: (k: string) => void box.delete(k),
  }
  const progress = { stage: 12, over: true, tally: { red: 3 }, checkpoint: { red: 1 } }
  saveCoop(progress, storage)
  assert.deepEqual([...box.keys()], [coopKey])
  assert.deepEqual(loadCoop(storage), progress)
  for (const bad of ['{', '5', '{"stage":99}', '{"stage":-1}', '{"stage":"2"}', 'null']) {
    box.set(coopKey, bad)
    assert.equal(loadCoop(storage), null)
  }
  box.set(coopKey, '{"stage":3,"tally":{"red":"x","mint":-2,"gold":4}}')
  assert.deepEqual(loadCoop(storage), { stage: 3, over: false, tally: { gold: 4 }, checkpoint: {} })
  saveCoop(null, storage)
  assert.equal(box.size, 0)
})
