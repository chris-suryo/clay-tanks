import test from 'node:test'
import assert from 'node:assert/strict'
import { Game, idle, type Input } from '../src/game'
import { angle, d, visible } from '../src/physics'
import { initial } from '../src/save'
import { Feed, Mirror, Post, openEvents, packEvents, scene } from '../src/sync'
const random = (seed: number) => () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
// A host and a guest in one process, with a slow and lossy line between them.
export function pair(stage: number, seed: number, { lag = 5, jitter = 2, loss = 0.05, mode = 'coop' as 'coop' | 'battle' } = {}) {
  const r = random(seed),
    host = new Game({ ...initial, unlocked: 25 }),
    guest = new Game({ ...initial, unlocked: 25 })
  guest.looks = { paints: [0, 1], hat: 0 }
  for (const g of [host, guest]) {
    if (mode === 'coop') {
      g.startCoop()
      g.stage = stage
      g.load()
    } else g.startBattle(2, false, stage)
    g.next()
  }
  const mirror = new Mirror(guest, 1),
    post = new Post(),
    feed = new Feed(),
    a = idle(),
    b = idle(),
    line: { at: number; run: () => void }[] = []
  mirror.start(host.serial, 1)
  const send = (now: number, data: object, run: (m: any) => void) => {
    if (r() < loss) return
    const text = JSON.stringify(data)
    line.push({ at: now + lag + Math.floor(r() * jitter), run: () => run(JSON.parse(text)) })
    return text.length
  }
  const think = (g: Game, seat: number, i: Input) => {
    const p = g.players[seat],
      e = g.active.find((t) => (t.kind !== 'blue' || (mode === 'battle' && t.seat !== seat)) && visible(t, p, g.walls)) ?? g.active.find((t) => t !== p)
    if (e) {
      const t = angle(p, e) + (r() - 0.5) * 0.2
      i.aim = { x: p.x + Math.cos(t) * 8, y: p.y + Math.sin(t) * 8 }
    }
    if (r() < 0.05) {
      const t = r() * 6.28
      i.x = r() < 0.2 ? 0 : Math.cos(t)
      i.y = Math.sin(t)
    }
    i.fire = r() < 0.06
    i.mine = r() < 0.004
  }
  const stats = { own: [] as number[], others: [] as number[], bytes: [] as number[], up: [] as number[], fired: 0, landed: 0, lead: [] as number[] }
  const mine = new Map<number, { x: number; y: number }>()
  const shells = new Set<string>()
  function frame(n: number) {
    for (const m of line.filter((m) => m.at <= n)) m.run()
    for (let i = line.length - 1; i >= 0; i--) if (line[i].at <= n) line.splice(i, 1)
    for (let s = 0; s < 2 && host.phase === 'play'; s++) {
      think(host, 0, a)
      const input = post.next()
      host.step(a, input)
      a.fire = a.mine = false
      const at = mine.get(post.seq),
        t = host.players[1]
      if (at && t.alive) stats.own.push(d(at, t))
    }
    for (const s of host.shots) if (s.owner === host.players[1].id) shells.add(s.owner + ':' + s.born)
    host.events.length = 0
    if (n % 2 === 0) stats.bytes.push(send(n, { k: 's', a: post.seq, ...feed.read(host, [a, idle()]) }, (m) => mirror.take(m)) ?? 0)
    if (host.phase !== 'play') return
    for (let s = 0; s < 2; s++) {
      think(guest, 1, b)
      const before = guest.events.length
      mirror.step(b)
      const t = guest.players[1]
      mine.set(mirror.packet().q, { x: t.x, y: t.y })
      stats.fired += guest.events.slice(before).filter((e) => e.type === 'fire').length
      b.fire = b.mine = false
    }
    guest.events.length = 0
    stats.up.push(send(n, mirror.packet(), (m) => post.take(m)) ?? 0)
    stats.lead.push(mirror.lead)
  }
  return { host, guest, mirror, stats, frame, shells }
}
const high = (list: number[], q: number) => [...list].sort((a, b) => a - b)[Math.floor(list.length * q)] ?? 0
test('a guest’s own tank stays where the host has it, through lag and lost packets', () => {
  for (const [stage, seed] of [[4, 1], [7, 2], [12, 3], [17, 4], [22, 5], [24, 6]]) {
    const g = pair(stage, seed)
    let n = 0
    while (g.host.phase === 'play' && n < 60 * 25) g.frame(n++)
    assert.ok(g.stats.own.length > 30, 'stage ' + stage)
    assert.ok(high(g.stats.own, 0.9) < 0.12, `stage ${stage} drifts ${high(g.stats.own, 0.9)}`)
    assert.ok(high(g.stats.bytes, 1) < 2600 && high(g.stats.up, 1) < 1500)
    assert.ok(Math.abs(g.stats.fired - g.shells.size) <= 6, `${g.stats.fired} shots heard, ${g.shells.size} fired`)
    assert.ok(g.guest.tanks.every((t) => Number.isFinite(t.x + t.y)))
    if (process.env.SHOW) console.log(stage + 1, g.host.phase, n, 'own p50/p90/max', [0.5, 0.9, 0.999].map((q) => high(g.stats.own, q).toFixed(3)).join(), 'bytes', high(g.stats.bytes, 0.5), high(g.stats.bytes, 1), 'up', high(g.stats.up, 0.5), 'lead', high(g.stats.lead, 0.5), 'fired', g.stats.fired, g.shells.size)
  }
})
test('a guest sees the same tanks, shells and walls once the line goes quiet', () => {
  const g = pair(1, 9, { loss: 0, jitter: 1, mode: 'battle' })
  for (let n = 0; n < 200; n++) g.frame(n)
  const feed = new Feed(),
    s = JSON.parse(JSON.stringify({ k: 's', a: 1e9, ...feed.read(g.host, [idle(), idle()]), t: g.host.tick + 999 }))
  g.mirror.take(s)
  g.mirror.step(idle())
  g.host.tanks.forEach((t, i) => assert.ok(d(t, g.guest.tanks[i]) < 0.05 && t.alive === g.guest.tanks[i].alive))
  assert.equal(g.guest.shots.length, g.host.shots.length)
})
test('the host ignores nonsense from a guest', () => {
  const p = new Post()
  for (const bad of [{}, { q: 1 }, { q: 'x', r: [] }, { q: 5, r: [null] }, { q: 1e99, r: [[1, 0, 0, 0, 0, 0, 0]] }, { q: 3, r: [[1e9, NaN, 'a', {}, null, 1e99, -4]] }]) p.take(bad as any)
  for (let i = 0; i < 80; i++) {
    const s = p.next()
    assert.ok([s.x, s.y, s.aim.x, s.aim.y].every(Number.isFinite) && Math.abs(s.x) <= 1 && !s.fire)
  }
})
test('a lost packet never loses or repeats a shot', () => {
  const r = random(12),
    p = new Post(),
    g = new Game({ ...initial })
  g.startBattle(2)
  const m = new Mirror(g, 1)
  m.start(1, 1)
  g.looks = { paints: [0, 1], hat: 0 }
  g.next()
  let sent = 0,
    got = 0
  for (let n = 0; n < 900; n++) {
    const fire = n < 880 && n % 7 === 0
    if (fire) sent++
    m.step({ ...idle(), fire })
    if (n % 2 && (r() > 0.25 || n > 890)) p.take(JSON.parse(JSON.stringify(m.packet())))
    if (n > 6 && p.next().fire) got++
  }
  for (let n = 0; n < 60; n++) if (p.next().fire) got++
  assert.equal(got, sent)
})
test('events survive the trip', () => {
  const e = [{ type: 'boom' as const, x: 3.25, y: 4, kind: 'red' as const, dir: undefined, seat: undefined }]
  assert.deepEqual(openEvents(JSON.parse(JSON.stringify(packEvents(e)))), e)
  assert.deepEqual(openEvents('no'), [])
})
test('a guest shows only plain values from a host', () => {
  const bad = '<img src=x onerror=alert(1)>'
  const m = scene({ away: [0, bad], you: bad, phase: bad, mode: bad, stage: bad, lives: bad, count: bad, n: bad, tally: { [bad]: 1, red: bad, mint: 2 }, battle: { sides: [bad], wins: bad, winner: bad, arena: 99, teams: bad }, looks: { paints: [bad, 9], hat: bad }, lobby: { arena: bad } })!
  assert.ok(!JSON.stringify(m).includes('<'))
  assert.deepEqual(m.tally, { mint: 2 })
  assert.equal(m.phase, 'menu')
  assert.equal(scene({}), undefined)
  const g = pair(1, 3, { loss: 0 })
  for (let n = 0; n < 40; n++) g.frame(n)
  const s = JSON.parse(JSON.stringify({ k: 's', a: 1e9, ...new Feed().read(g.host, [idle(), idle()]), t: g.host.tick + 999 }))
  for (const part of [{ w: [bad, 1, 1, 0] }, { w: null }, { T: s.T.map(() => 1) }, { S: [[999, 1, 1, 1, 1, 1, 1, 1, 1]] }, { S: [1] }, { M: [[]] }, { P: [null] }, { F: [1, 9, 9] }]) {
    g.mirror.take({ ...s, ...part } as any)
    g.mirror.step(idle())
    assert.ok(Number.isFinite(g.guest.health) && Number.isFinite(g.guest.wave))
  }
})
