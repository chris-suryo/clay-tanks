import test from 'node:test'
import assert from 'node:assert/strict'
import { Game, idle, STEP } from '../src/game'
import { W, H } from '../src/levels'
import { R, d, distWall, visible } from '../src/physics'
import { initial } from '../src/save'
import { arenas, goal, seconds } from '../src/battle'
function battle(players: number, teams = false, arena = 0) {
  const g = new Game({ ...initial, unlocked: 25 })
  g.startBattle(players, teams, arena)
  g.next()
  return g
}
const idles = (g: Game) => g.players.map(() => idle())
const win = (g: Game, side: number) => {
  for (const p of g.players) if (g.battle!.sides[p.seat!] !== side) g.kill(p)
  g.step(...idles(g))
}
test('a round goes to the last side standing, and the first to three wins the match', () => {
  const g = battle(2)
  for (let n = 1; n <= goal; n++) {
    win(g, 1)
    assert.deepEqual(g.battle!.wins, [0, n])
    assert.equal(g.phase, n === goal ? 'victory' : 'clear')
    if (n < goal) {
      g.next()
      assert.ok(g.players.every((p) => p.alive) && g.battle!.round === n)
      g.next()
    }
  }
  g.next()
  assert.deepEqual([g.phase, g.battle!.wins, g.battle!.round], ['brief', [0, 0], 0])
})
test('falling together or running out of time scores for nobody', () => {
  const g = battle(3)
  g.players.forEach((p) => g.kill(p))
  g.step(...idles(g))
  assert.deepEqual([g.phase, g.battle!.winner, g.battle!.wins], ['clear', -1, [0, 0, 0]])
  const h = battle(2)
  for (let i = 0; i < seconds / STEP; i++) h.step(...idles(h))
  assert.deepEqual([h.phase, h.battle!.winner], ['clear', -1])
})
test('2 v 2 ends when a whole side is down, and team mates can hit each other', () => {
  const g = battle(4, true)
  assert.deepEqual(g.battle!.sides, [0, 0, 1, 1])
  assert.equal(g.paint(0), g.paint(1))
  assert.notEqual(g.paint(0), g.paint(2))
  const [a, b] = g.players
  g.walls = []
  Object.assign(a, { x: 5, y: 8.5, aim: 0 })
  Object.assign(b, { x: 9, y: 8.5 })
  g.step({ ...idle(), fire: true, aim: { x: 20, y: 8.5 } })
  for (let i = 0; i < 120; i++) g.step(...idles(g).map((p, k) => (k ? p : { ...p, aim: { x: 20, y: 8.5 } })))
  assert.ok(!b.alive && g.phase === 'play')
  g.kill(g.players[2])
  g.step(...idles(g))
  assert.equal(g.phase, 'play')
  g.kill(g.players[3])
  g.step(...idles(g))
  assert.deepEqual([g.phase, g.battle!.winner], ['clear', 0])
})
test('a mine waits for the other side', () => {
  const g = battle(4, true),
    [a, b, c] = g.players
  g.walls = []
  Object.assign(a, { x: 5, y: 8 })
  g.step({ ...idle(), mine: true })
  const mine = g.mines[0]
  Object.assign(a, { x: 12 })
  Object.assign(b, { x: 6, y: 8 })
  for (let i = 0; i < 150; i++) g.step(...idles(g))
  assert.ok(b.alive && !mine.gone)
  Object.assign(b, { x: 12, y: 12 })
  Object.assign(c, { x: 6, y: 8 })
  const left = mine.ttl
  for (let i = 0; i < 60 && c.alive; i++) g.step(...idles(g))
  assert.ok(!c.alive && left > 2)
})
test('every arena starts all players clear of walls, apart and out of sight', () => {
  arenas.forEach((_, arena) => {
    for (const [players, teams] of [[2, false], [3, false], [4, false], [4, true]] as const) {
      const g = battle(players, teams, arena)
      const first = g.players.map((p) => [p.x, p.y].join())
      for (let round = 0; round < 4; round++) {
        const name = [arena, players, teams, round].join()
        assert.equal(g.tanks.length, players)
        for (const p of g.players) {
          assert.ok(p.x > R && p.x < W - R && p.y > R && p.y < H - R && g.walls.every((w) => distWall(p, w) > R + 0.2), name)
          for (const q of g.players) {
            if (p === q) continue
            assert.ok(d(p, q) > 5, name + ' too close')
            if (g.battle!.sides[p.seat!] !== g.battle!.sides[q.seat!] && players === 2)
              assert.ok(!visible(p, q, g.walls), name + ' in sight')
          }
        }
        if (round === 1 && players !== 3) assert.notDeepEqual(g.players.map((p) => [p.x, p.y].join()), first)
        g.players.forEach((p) => g.kill(p))
        g.step(...idles(g))
        g.next()
        g.next()
      }
    }
  })
})
test('mixed arenas change every round, and nothing about a battle is saved', () => {
  const save = { ...initial, unlocked: 25 }
  const before = JSON.stringify(save)
  const g = new Game(save)
  g.startBattle(2)
  const seen = arenas.map(() => {
    const stage = g.stage
    g.next()
    g.players.forEach((p) => g.kill(p))
    g.step(idle(), idle())
    g.next()
    return stage
  })
  assert.deepEqual(seen, arenas.map((a) => a.stage))
  assert.equal(JSON.stringify(save), before)
  g.start('classic')
  assert.ok(!g.battle && g.tanks.length > 1 && g.players.length === 1)
})
