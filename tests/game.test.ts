import test from 'node:test'
import assert from 'node:assert/strict'
import { Game, idle, STEP, type Input, type Shot } from '../src/game'
import { barrelReach, R, S, trace, move, d, distWall, visible, angle, type Wall } from '../src/physics'
import { H, W, levels } from '../src/levels'
import { initial, load, persist } from '../src/save'
const box = (x = 4, y = 4, w = 2, h = 2, soft = false): Wall => ({ x, y, w, h, soft, gone: false })
const shot = (x: number, y: number, vx: number, vy: number, owner = 0, bounces = 1): Shot => ({
  x,
  y,
  vx,
  vy,
  owner,
  bounces,
  gone: false,
  age: 0,
  armed: true,
})
function play(i = 0, mode: 'classic' | 'practice' = 'classic') {
  const game = new Game({ ...initial, unlocked: i + 1 })
  game.start(mode, i)
  game.stage = i
  game.load()
  game.next()
  return game
}
function advance(g: Game, seconds: number, inp: Input = idle()) {
  for (let i = 0; i < Math.round(seconds / STEP); i++) g.step(inp)
}
test('sweep selects the closest face regardless of array order', () => {
  const l = box(),
    b = box(10)
  const hit = trace({ x: 1, y: 5 }, 1, 0.1, [b, l])
  assert.equal(hit.wall, l)
  assert.equal(hit.t, 3 - S)
  assert.ok(hit.flipX && !hit.flipY)
  assert.ok(!visible({ x: 1, y: 5 }, { x: 8, y: 5 }, [l]))
})
test('outer corner reflects both axes with a single allowance', () => {
  const g = play(),
    s = shot(1, 1, -2, -2, 0, 2)
  g.walls = []
  g.travel(s, 0.5)
  assert.equal(s.vx, 2)
  assert.equal(s.vy, 2)
  assert.equal(s.bounces, 1)
  assert.ok(Math.abs(s.x - 2 * S) < 0.0001 && s.x === s.y)
})
test('inside wall corner, adjacent seam and grazing motion', () => {
  const w = box()
  const hit = trace({ x: 1, y: 1 }, 1, 1, [w])
  assert.ok(hit.flipX && hit.flipY)
  assert.ok(!trace({ x: 4 - S, y: 4 }, -1, 0, [w], S, 0.2).hit)
  assert.ok(!trace({ x: 4 - S, y: 4 }, 0, 1, [w], S, 1).hit)
  const seam = trace({ x: 6, y: 2 }, 0, 1, [w, box(6)])
  assert.ok(seam.flipY && !seam.flipX)
})
test('repeated contacts use full remaining distance without sticking', () => {
  const g = play()
  g.walls = [box(3, 4), box(7, 4)]
  const s = shot(6, 5, 10, 0, 0, 3)
  g.travel(s, 0.49)
  assert.equal(s.bounces, 0)
  assert.ok(s.vx < 0 && Math.abs(s.x - 6.14) < 0.0001)
  g.travel(s, 0.2)
  assert.equal(s.gone, true)
  assert.equal(g.events.filter((e) => e.type === 'bounce').length, 3)
})
test('sliding tanks cannot tunnel through walls, peers or frame', () => {
  const p = { x: 2, y: 4 },
    other = { x: 2, y: 8 }
  for (let i = 0; i < 120; i++) move(p, 0.03, 0.01, [box()], [other])
  assert.ok(Math.abs(p.x + R - 4) < 1e-7 && p.y > 5)
  p.x = 2
  for (let i = 0; i < 180; i++) move(p, 0, 0.035, [], [other])
  assert.ok(d(p, other) >= 2 * R - 1e-6)
  for (let i = 0; i < 300; i++) move(p, -0.04, -0.04, [], [])
  assert.deepEqual(p, { x: R, y: R })
})
test('all spawns have clearance and arenas stay in bounds', () => {
  for (let i = 0; i < levels.length; i++) {
    const g = play(i)
    for (const t of g.tanks) {
      assert.ok(Math.min(t.x, t.y, W - t.x, H - t.y) >= R)
      for (const w of g.walls) assert.ok(distWall(t, w) >= R, g.level.name + ' ' + t.kind)
      for (const o of g.tanks) if (o !== t) assert.ok(d(o, t) > 2 * R)
    }
    for (const w of g.walls)
      if (!g.freight?.boxes.includes(w))
        assert.ok(w.x + w.w <= W && w.h + w.y <= H && w.x >= 0 && w.y >= 0)
  }
})
test('muzzle sweep respects a nearby wall and a returning pellet can hit blue', () => {
  const g = play()
  g.player.x = R
  g.player.aim = Math.PI
  g.shoot(g.player)
  assert.equal(g.player.alive, false)
  const h = play()
  h.player.aim = Math.PI
  h.shoot(h.player)
  assert.equal(h.player.alive, true)
  advance(h, 0.5)
  assert.equal(h.phase, 'hit')
  assert.equal(h.lives, 2)
})
test('friendly shots and midair interception', () => {
  const g = play(1),
    t = g.tanks[1]
  const s = shot(t.x, t.y + 1, 0, -4, 2)
  g.travel(s, 0.25)
  assert.ok(s.gone && !t.alive)
  const a = shot(8, 2, 5, 0),
    b = shot(9, 2, -5, 0, 2)
  g.shots = [a, b]
  g.travel(a, 0.2)
  assert.ok(a.gone && b.gone)
  assert.equal(g.events.at(-1)?.type, 'pop')
})
test('holding fire obeys cooldown and five active shots', () => {
  const g = play()
  g.walls = []
  advance(g, 1.12, { ...idle(), fire: true, hold: true, aim: { x: 19, y: 9.4 } })
  assert.equal(g.shots.length, 5)
  assert.equal(g.events.filter((e) => e.type === 'fire').length, 5)
  const h = play()
  h.walls = []
  advance(h, 0.2, { ...idle(), fire: true, hold: true, aim: { x: 19, y: 9.4 } })
  assert.equal(h.shots.length, 1)
})
test('each press fires at once up to five, then again as soon as a slot opens', () => {
  const g = play()
  g.walls = []
  for (const t of g.tanks.slice(1)) Object.assign(t, { x: 28, y: 15, cool: 99 })
  const press = { ...idle(), x: 1, fire: true, aim: { x: 29, y: g.player.y } }
  for (let n = 1; n <= 5; n++) {
    g.step(press)
    assert.equal(g.stats.shots, n)
  }
  // Driving forward behind the shells must not cancel them at the muzzle.
  g.step(press)
  assert.equal(g.stats.shots, 5)
  advance(g, 0.4, { ...press, fire: false })
  assert.equal(g.shots.length, 5)
  assert.ok(!g.events.some((e) => e.type === 'pop'))
  // A press at the cap is not queued for later.
  g.shots[0].gone = true
  g.step({ ...press, fire: false })
  assert.equal(g.stats.shots, 5)
  g.step(press)
  assert.equal(g.stats.shots, 6)
})
test('a rebounding player shell still intercepts an outbound one', () => {
  const g = play()
  const a = shot(8, 2, 5, 0),
    b = { ...shot(9, 2, -5, 0), turned: true }
  g.shots = [a, b]
  g.travel(a, 0.2)
  assert.ok(a.gone && b.gone)
  // A kiln wheel can drag an older outbound shell back to the muzzle.
  const c = shot(8, 2, 5, 0),
    e = { ...shot(8.3, 2, 0, 5), age: 0.21 }
  g.shots = [c, e]
  g.travel(c, 0.05)
  assert.ok(c.gone && e.gone)
})
test('mine fuse, proximity, chain reaction and breakable material', () => {
  const g = play()
  advance(g, 0.01, { ...idle(), mine: true })
  advance(g, 0.68)
  assert.ok(g.player.alive)
  advance(g, 3.0)
  assert.equal(g.phase, 'hit')
  const h = play()
  h.walls = [box(5, 5, 1, 1, true), box(7, 4)]
  h.mines = [
    { x: 5, y: 4, ttl: 3, gone: false },
    { x: 7, y: 4, ttl: 3, gone: false },
  ]
  h.travel(shot(4, 4, 4, 0), 0.29)
  assert.ok(h.mines.every((m) => m.gone))
  assert.ok(h.walls[0].gone && !h.walls[1].gone)
  const i = play()
  i.walls = [box(8, 4, 1, 1, true)]
  const pellet = shot(7, 4.5, 8, 0)
  i.travel(pellet, 0.18)
  assert.ok(pellet.gone && !i.walls[0].gone)
  i.blast({ x: 5.1, y: 4.5, ttl: 0, gone: false })
  assert.ok(i.walls[0].gone)
})
test('direct and bank hits are credited separately in an open practice lane', () => {
  const g = play()
  g.walls = []
  const [p, t, u] = g.tanks
  Object.assign(t, { x: 7, y: p.y })
  Object.assign(u, { x: 12, y: 7 })
  p.aim = 0
  g.shoot(p)
  g.travel(g.shots[0], 0.7)
  assert.equal(g.stats.kills, 1)
  p.aim = angle(p, { x: u.x, y: 2 * (H - S) - u.y })
  g.shoot(p)
  g.travel(g.shots[1], 2)
  g.step(idle())
  assert.equal(g.phase, 'clear')
  assert.equal(g.stats.bankHits, 1)
  assert.equal(g.save.unlocked, 2)
})
test('pause freezes input, time and AI. Classic restart restores full state', () => {
  const g = play(4)
  g.lives = 1
  g.pause()
  const state = JSON.stringify(g)
  advance(g, 1.3, { ...idle(), x: 1, fire: true, mine: true })
  assert.equal(JSON.stringify(g), state)
  g.restart()
  assert.equal(g.stage, 0)
  assert.equal(g.lives, 3)
  assert.equal(g.paused, false)
  assert.equal(g.save.unlocked, 5)
  assert.equal(g.phase, 'brief')
})
test('classic retries retain eliminated rivals and game over resets run', () => {
  const g = play(1)
  g.kill(g.tanks[2])
  for (let i = 2; i >= 0; i--) {
    g.kill(g.player)
    g.step(idle())
    assert.equal(g.lives, i)
    if (i) {
      g.next()
      assert.equal(g.active.length, 3)
      g.next()
    }
  }
  assert.equal(g.phase, 'over')
  g.next()
  assert.equal(g.lives, 3)
  assert.equal(g.stage, 0)
})
test('practice enforces unlocks, replays fresh and never charges lives', () => {
  const g = new Game()
  g.start('practice', 2)
  assert.equal(g.phase, 'menu')
  g.start('practice')
  g.next()
  g.kill(g.player)
  g.step(idle())
  g.next()
  g.next()
  for (const t of g.tanks.slice(1)) g.kill(t)
  g.step(idle())
  assert.equal(g.phase, 'clear')
  g.next()
  assert.equal(g.lives, 3)
  assert.equal(g.save.unlocked, 1)
  assert.equal(g.active.length, 3)
})
test('classic progression, five-stage life budget, finale and win flag', () => {
  const g = play()
  for (let i = 0; i < levels.length; i++) {
    assert.equal(g.stage, i)
    for (let wave = 0; wave < (g.level.waves?.length ?? 1); wave++) {
      while (g.grace) g.step(idle())
      for (const t of g.tanks.slice(1)) g.kill(t)
      g.step(idle())
    }
    assert.equal(g.lives, i >= 9 ? 5 : i >= 4 ? 4 : 3)
    if (i < levels.length - 1) {
      g.next()
      g.next()
    }
  }
  assert.equal(g.phase, 'victory')
  assert.equal(g.save.unlocked, levels.length)
  assert.ok(g.save.won)
})
test('brown stays still and locks its aim before firing', () => {
  const g = play(),
    t = g.tanks[1],
    origin = { ...t }
  advance(g, 1.7)
  assert.ok(t.wind > 0.1)
  const a = t.aim
  advance(g, 0.6, { ...idle(), y: -1 })
  assert.equal(d(t, origin), 0)
  assert.ok(g.shots.length > 0)
  assert.ok(Math.abs(Math.atan2(g.shots[0].vy, g.shots[0].vx) - a) < 0.001)
})
test('red closes distance and mint dodges a threat across its path', () => {
  const g = play(),
    t = g.tanks[2]
  const before = d(t, g.player)
  advance(g, 1)
  assert.ok(d(t, g.player) < before - 0.45)
  const h = play(3),
    mint = h.tanks[1]
  h.walls = []
  Object.assign(h.player, { x: 2, y: 6.5 })
  mint.x = 10
  mint.y = 6
  h.tick = mint.id
  h.shots = [shot(7, 6.2, 8, 0)]
  h.squad.observe(h)
  h.ai(mint)
  assert.ok(Math.sin(mint.heading) < -0.9)
})
test('plum finds a bank route around cover and gets two rebounds', () => {
  const g = play(2)
  g.walls = [box(9, 5)]
  const t = g.tanks[1]
  t.x = 17
  t.y = 6
  g.player.x = 3
  g.player.y = 6
  t.kind = 'plum'
  g.tanks = [g.player, t]
  g.squad.last = { x: g.player.x, y: g.player.y }
  g.squad.seen = 0
  const a = g.lock(t)
  assert.ok(a !== undefined && Math.abs(a - angle(t, g.player)) > 0.2)
  t.aim = a
  g.shoot(t)
  assert.equal(g.shots[0].bounces, 2)
  g.travel(g.shots[0], 3)
  assert.ok(!g.player.alive)
})
test('settings and unlocks survive storage and tolerate corruption or denial', () => {
  let state = ''
  const store = {
    getItem: () => state,
    setItem: (_: string, s: string) => {
      state = s
    },
  }
  const s = { ...initial, unlocked: 5, muted: true, shake: 0, quality: 'fast' as const }
  assert.ok(persist(s, store))
  assert.deepEqual(load(store), s)
  state = 'bad'
  assert.deepEqual(load(store), initial)
  state = '{"unlocked":123,"shake":-1}'
  assert.equal(load(store).unlocked, levels.length)
  assert.equal(load(store).shake, 0)
  assert.equal(
    persist(s, {
      setItem() {
        throw Error()
      },
    }),
    false,
  )
  assert.deepEqual(
    load({
      getItem() {
        throw Error()
      },
    }),
    initial,
  )
})
test('quarry pits stop hulls and ground navigation but leave pellets and sightlines clear', () => {
  const g = play(1)
  const pits = g.walls.filter((w) => w.pit)
  assert.equal(pits.length, 2)
  g.walls = pits
  const start = { x: 5, y: 6 },
    end = { x: 11.4, y: 6 }
  assert.ok(visible(start, end, pits))
  assert.ok(!visible(start, end, pits, R, true))
  const s = shot(start.x, start.y, 8, 0)
  g.travel(s, 0.8)
  assert.ok(s.x > 11 && s.vx > 0 && s.bounces === 1)
  for (let i = 0; i < 220; i++) move(start, 0.04, 0, pits, [])
  assert.ok(start.x <= pits[0].x - R + 0.00001)
})
test('hint history round-trips and old saves load safely', () => {
  const old = load({ getItem: () => '{"unlocked":5}' })
  assert.equal(old.learned, 0)
  assert.equal(old.unlocked, 5)
  assert.equal(load({ getItem: () => '{"learned":13}' }).learned, 13)
})
test('no field powerups in the campaign', () => assert.ok(levels.every((l) => !l.pickup)))
test('every enemy appears and has the specified shot', () => {
  const kinds = new Set(levels.flatMap((l) => l.foes.map((f) => f[0])))
  assert.equal(kinds.size, 13)
  for (const kind of kinds) {
    const g = play()
    g.walls = []
    const t = g.tanks[1]
    Object.assign(t, { kind, x: 10, y: 6, aim: 0 })
    g.shoot(t)
    assert.equal(
      g.shots[0].bounces,
      ['ivory', 'brown'].includes(kind) ? 0 : ['plum', 'oracle'].includes(kind) ? 2 : 1,
    )
    assert.equal(g.shots[0].hot, ['coal', 'king', 'oracle', 'ivory'].includes(kind))
  }
})
test('orange burst, enemy mines and persistent tally on retry', () => {
  const g = play(1)
  g.walls = []
  const t = g.tanks[1]
  Object.assign(t, { kind: 'amber', x: 9, y: 7, aim: 0.6 })
  g.tanks = [g.player, t]
  t.wind = STEP
  g.ai(t)
  assert.ok(t.burst)
  t.wind = STEP
  g.ai(t)
  assert.equal(g.shots.length, 2)
  t.kind = 'gold'
  g.shots = []
  g.tick = t.id
  t.trap = 0
  g.ai(t)
  assert.ok(g.mines[0].enemy)
  // One enemy outlives the player, so the squashed one stays down.
  g.tanks.push({ ...t, id: 2, x: 25 })
  g.kill(t)
  g.kill(g.player)
  g.step(idle())
  g.next()
  assert.equal(g.tally.gold, 1)
  g.restart()
  assert.deepEqual(g.tally, {})
})
test('Continue restores a retry and ignores Practice changes', () => {
  const g = play(4)
  g.kill(g.tanks[1])
  g.taken = true
  g.walls.find((w) => w.soft)!.gone = true
  g.kill(g.player)
  g.step(idle())
  const copy = new Game(load({ getItem: () => JSON.stringify(g.save) }))
  copy.start('practice', 0)
  copy.menu()
  copy.resume()
  assert.equal(copy.stage, 4)
  assert.equal(copy.lives, 2)
  assert.equal(copy.active.length, 6)
  assert.ok(copy.walls.some((w) => w.gone) && copy.taken)
  assert.deepEqual(copy.tally, g.tally)
})
test('habit memory follows Continue, stays out of Practice and resets on new campaign', () => {
  const g = play()
  advance(g, 1)
  assert.ok(g.habits.samples > 0)
  g.record(0, true)
  const h = { ...g.habits }
  g.start('practice')
  assert.equal(g.habits.samples, 0)
  g.resume()
  assert.deepEqual(g.habits, h)
  g.restart()
  assert.equal(g.habits.samples, 0)
})
test('idle players cannot win and mines do not eliminate their owners at spawn', () => {
  for (let i = 0; i < levels.length; i++) {
    const g = play(i)
    advance(g, 24)
    assert.equal(g.stats.self, 0)
    assert.equal(g.phase, 'hit', g.level.name)
  }
})
test('player-triggered enemy mines are credited to the player', () => {
  const g = play(),
    t = g.tanks[1]
  g.mines = [{ x: t.x, y: t.y, ttl: 3, owner: t.id, enemy: true, gone: false }]
  g.contacts(shot(t.x, t.y, 1, 0))
  assert.equal(g.stats.kills, 1)
  assert.equal(g.stats.self, 0)
})
test('all paint stays open, hats follow milestones, victory retires the save', () => {
  const g = play(levels.length - 1)
  for (let i = 0; i < 3; i++) {
    while (g.grace) g.step(idle())
    for (const t of g.active.slice(1)) g.kill(t)
    g.step(idle())
  }
  assert.equal(g.save.run, null)
  const read = (won: boolean) =>
    load({ getItem: () => JSON.stringify({ paint: 3, hat: 9, won, unlocked: 10 }) })
  assert.equal(read(false).hat, 0)
  assert.equal(read(false).paint, 3)
  assert.equal(read(true).hat, 9)
})
test('malformed storage cannot unlock a hat or resume a locked mission', () => {
  for (const raw of ['null', '{', '[]', '"bad"', null]) {
    assert.deepEqual(load({ getItem: () => raw }), initial)
  }
  const g = play(4)
  g.record(4)
  const damaged = { ...g.save, hat: 8, unlocked: '20' }
  const copy = load({ getItem: () => JSON.stringify(damaged) })
  assert.equal(copy.unlocked, 1)
  assert.equal(copy.hat, 0)
  assert.equal(copy.run, null)
})
test('last life reload rewinds each checkpoint and preserves unlocks on restart', () => {
  for (const stage of [0, 5]) {
    const g = play(stage)
    g.tally = { amber: stage }
    if (stage === 0) g.tally = {}
    g.record(stage)
    g.stage = stage + 4
    g.save.unlocked = g.stage + 1
    g.load()
    g.next()
    g.lives = 1
    g.kill(g.tanks[1])
    g.kill(g.player)
    g.step(idle())
    assert.equal(g.phase, 'over')
    const copy = new Game(load({ getItem: () => JSON.stringify(g.save) }))
    copy.resume()
    assert.equal(copy.stage, stage)
    assert.equal(copy.lives, 3)
    assert.deepEqual(copy.tally, stage ? { amber: stage } : {})
    assert.equal(copy.active.length, levels[stage].foes.length + 1)
    copy.restart()
    assert.equal(copy.stage, 0)
    assert.equal(copy.save.unlocked, stage + 5)
  }
})
test('legacy five winner retains hats and unlocks Crosswind on the same origin', () => {
  const s = load({ getItem: () => JSON.stringify({ unlocked: 5, won: true, hat: 9, muted: true }) })
  assert.equal(s.unlocked, 6)
  assert.equal(s.hat, 9)
  assert.ok(s.musicOff)
  const copy = load({
    getItem: () => JSON.stringify({ ...s, musicVolume: 500, sfx: -20, track: 'invalid' }),
  })
  assert.equal(copy.musicVolume, 100)
  assert.equal(copy.sfx, 0)
  assert.equal(copy.track, 'march')
})
test('barrels respect wall clearance, opposing tanks and destroyed cover', () => {
  const a = { x: 3, y: 5, aim: 0, alive: true },
    b = { x: 4.54, y: 5, aim: Math.PI, alive: true }
  const pair = [a, b],
    wall = box()
  assert.ok(barrelReach(a, pair, []) + barrelReach(b, pair, []) < 1.54)
  b.alive = false
  assert.ok(Math.abs(barrelReach(a, pair, [wall]) - 0.81) < 0.001)
  wall.gone = true
  assert.equal(barrelReach(a, pair, [wall]), 1.41)
})
test('remote pulse respects arming delay, mine ownership and clay cover', () => {
  const g = play()
  g.walls = [box(10, 5, 1, 1, true)]
  g.mines = [
    { x: 9, y: 5, ttl: 3.6, gone: false },
    { x: 16, y: 6, ttl: 4, gone: false, owner: 1, enemy: true },
  ]
  g.step({ ...idle(), detonate: true })
  assert.equal(g.mines.length, 2)
  advance(g, 0.28)
  g.step({ ...idle(), detonate: true })
  assert.ok(g.walls[0].gone)
  assert.equal(g.mines.length, 1)
  assert.equal(g.mines[0].enemy, true)
})
test('sliding ruler pushes a tank into open space and blocks shots', () => {
  const g = play(10)
  const rail = g.walls.find((w) => w.rail)!
  Object.assign(g.player, { x: 15.6, y: 7 + R })
  g.step(idle())
  assert.ok(rail.y > 1)
  assert.ok(g.player.y > 7 + R)
  g.player.x = 2
  advance(g, 0.25)
  assert.ok(rail.y > 1)
  assert.equal(trace({ x: 14, y: 3 }, 1, 0, g.walls).wall, rail)
})
test('legacy ten-stage victory opens drafting chapter with crown', () => {
  const save = load({ getItem: () => JSON.stringify({ won: true, unlocked: 10, hat: 9 }) })
  assert.equal(save.unlocked, 11)
  assert.equal(save.hat, 9)
})
test('jammed ruler backs away without pushing a tank', () => {
  const g = play(10),
    wall = g.walls.find((w) => w.rail)!
  wall.rail!.time = 2.5
  wall.y = 5.5
  Object.assign(g.player, { x: 15.6, y: 11.5 + R })
  g.walls.push(box(12, 11.5 + 2 * R, 7, 1))
  for (const t of g.tanks) t.cool = 20
  advance(g, 6.15)
  assert.ok(wall.y < 5.45)
  assert.equal(g.player.y, 11.5 + R)
})
test('chapter life confirmation is shown only when a life is awarded', () => {
  for (const stage of [4, 9, 14, 19])
    for (const lives of [3, 5]) {
      const g = play(stage)
      g.lives = lives
      for (const t of g.tanks) if (t.id && t.alive) g.kill(t)
      g.step(idle())
      assert.equal(g.phase, 'clear')
      assert.equal(g.lives, Math.min(5, lives + 1))
      assert.equal(g.bonus, lives < 5)
    }
  const practice = play(4, 'practice')
  for (const t of practice.tanks) if (t.id && t.alive) practice.kill(t)
  practice.step(idle())
  assert.equal(practice.bonus, false)
})

test('curved clay reflects off the local surface normal', () => {
  const g = play()
  g.walls = [{ ...box(8, 4, 0.72, 0.72), round: true }]
  const pellet = shot(7, 4.05, 8, 0)
  g.travel(pellet, 0.19)
  assert.equal(pellet.bounces, 0)
  assert.ok(pellet.vx < 0 && pellet.vy < 0)
  assert.ok(Math.abs(Math.hypot(pellet.vx, pellet.vy) - 8) < 1e-8)
})
test('dying with the last enemy does not count its tanks twice', () => {
  const g = new Game({ ...initial }, () => {})
  g.start('classic')
  g.next()
  for (const t of g.tanks) g.kill(t)
  g.step(idle())
  assert.equal(g.phase, 'hit')
  assert.deepEqual(g.tally, {})
  g.next()
  assert.equal(g.active.length, g.tanks.length)
})
test('a clear names the topper it unlocks, once', () => {
  const g = new Game({ ...initial }, () => {})
  const clear = () => {
    g.next()
    for (const t of g.tanks) if (t.id) g.kill(t)
    g.step(idle())
    assert.equal(g.phase, 'clear')
    return g.toppers
  }
  g.start('classic')
  assert.deepEqual(clear(), [1])
  g.start('practice', 0)
  assert.deepEqual(clear(), [])
  g.start('classic')
  assert.deepEqual(clear(), [])
})
