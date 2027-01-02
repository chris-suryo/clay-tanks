// What travels between two computers in one game. The host plays the real one
// and sends where everything is. A guest shows its own copy a little ahead of
// that, so its tank answers at once, and quietly corrects it.
import { idle, type FX, type Game, type Input, type Kind, type Mine, type Shot, type Tank } from './game'
import { foe } from './tactics'
import { arenas, type Battle } from './battle'
import { levels } from './levels'
import { counts } from './save'
import { d } from './physics'
const k = (n: number) => Math.round(n * 1000),
  u = (n: number) => n / 1000
const finite = (v: unknown, lo: number, hi: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : 0)
// Nothing from another computer reaches the page except plain numbers.
const plain = (v: unknown): boolean =>
  v === null || Number.isFinite(v) || v === '' || v === 'fire' || v === 'bank' || (Array.isArray(v) && v.length < 600 && v.every(plain))
const whole = (v: unknown, lo: number, hi: number) => Math.round(finite(v, lo, hi))
const list = (v: unknown, most: number, lo: number, hi: number) => (Array.isArray(v) ? v : []).slice(0, most).map((n) => whole(n, lo, hi))
// The host's screen, as a guest may show it.
export function scene(m: any) {
  const modes = ['coop', 'battle'] as const,
    phases = ['menu', 'brief', 'play', 'hit', 'clear', 'over', 'victory'] as const,
    away = (Array.isArray(m.away) ? m.away : []).slice(0, 4).map(Boolean) as boolean[]
  const rules = (v: any) => ({ teams: !!v?.teams, arena: whole(v?.arena, -1, arenas.length - 1) })
  if (!away.length) return
  const battle: Battle | null = m.battle
    ? {
        ...rules(m.battle),
        sides: list(m.battle.sides, 4, 0, 3),
        round: whole(m.battle.round, 0, 9999),
        wins: list(m.battle.wins, 4, 0, 99),
        winner: whole(m.battle.winner, -1, 3),
      }
    : null
  return {
    n: whole(m.n, 0, 1e9),
    you: whole(m.you, 0, away.length - 1),
    phase: phases.find((p) => p === m.phase) ?? 'menu',
    paused: !!m.paused,
    mode: battle ? modes[1] : modes[0],
    stage: whole(m.stage, 0, levels.length - 1),
    battle,
    tally: counts(m.tally),
    lives: whole(m.lives, 0, 9),
    count: finite(m.count, 0, 3),
    away,
    looks: { paints: list(m.looks?.paints, 4, 0, 4), hat: whole(m.looks?.hat, 0, 99) },
    lobby: m.lobby ? { ...rules(m.lobby), battle: !!m.lobby.battle } : undefined,
    now: m.now as Snap | undefined,
  }
}
const rows = (v: unknown, most: number, width: number) => Array.isArray(v) && v.length <= most && v.every((r) => Array.isArray(r) && r.length === width)
export type Snap = ReturnType<Feed['read']> & { k: 's'; a: number }
type Run = [number, number, number, number, number, number, number]
export type Packet = { k: 'i'; n: number; q: number; r: Run[] }
const fxTypes: FX['type'][] = ['pickup', 'fire', 'bounce', 'pop', 'boom', 'place', 'crack', 'blast', 'beep']
export const packEvents = (events: FX[]) =>
  events.map((e) => [fxTypes.indexOf(e.type), k(e.x), k(e.y), e.kind ?? 0, e.dir === undefined ? null : k(e.dir), e.seat ?? -1])
export const openEvents = (list: unknown): FX[] =>
  (Array.isArray(list) ? list : []).slice(0, 80).map(([type, x, y, kind, dir, seat]) => ({
    type: fxTypes[type] ?? 'pop',
    x: u(x),
    y: u(y),
    kind: (/^[a-z]{1,12}$/.test(kind) ? kind : undefined) as Kind | undefined,
    dir: dir === null ? undefined : u(dir),
    seat: seat < 0 ? undefined : seat,
  }))
// The host's side: the whole table in about a kilobyte.
export class Feed {
  private last = { serial: -1, tick: 0, distance: [] as number[], speed: [] as number[] }
  read(g: Game, inputs: Input[]) {
    const last = this.last,
      fresh = last.serial !== g.serial,
      steps = g.tick - last.tick
    // How fast each enemy is going, for guests to carry on with.
    if (fresh || steps > 0) {
      last.speed = g.tanks.map((t, i) => (fresh ? 0 : Math.min(6, ((t.distance - (last.distance[i] ?? t.distance)) / steps) * 120)))
      last.distance = g.tanks.map((t) => t.distance)
      last.tick = g.tick
      last.serial = g.serial
    }
    return {
      n: g.serial,
      t: g.tick,
      e: k(g.elapsed),
      w: [g.wave, g.health, g.armor, g.grace, Number(g.taken)],
      T: g.tanks.map((t, i) => [Number(t.alive), k(t.x), k(t.y), k(t.body), k(t.aim), k(t.heading), k(last.speed[i]), k(Math.max(-1, t.cool)), k(t.recoil), k(t.wind), k(t.distance)]),
      S: g.shots.map((s) => [s.owner, s.born ?? 0, k(s.x), k(s.y), k(s.vx), k(s.vy), s.bounces, Number(!!s.hot) + 2 * Number(s.armed) + 4 * Number(!!s.turned), k(s.age)]),
      M: g.mines.map((m) => [m.owner ?? -1, m.born ?? 0, k(m.x), k(m.y), k(m.ttl), Number(!!m.enemy)]),
      G: g.walls.flatMap((w, i) => (w.gone ? [i] : [])),
      R: g.walls.flatMap((w) => (w.rail ? [k(w.rail.time)] : [])),
      W: g.wheels.map((w) => [w.clock, k(w.angle)]),
      F: g.freight ? [g.freight.pos, g.freight.branch, g.freight.queuedBranch ?? -1] : null,
      P: g.pockets.map((p) => [Number(p.shield), p.ammo, p.power, k(Math.max(-1, p.mineCool))] as const),
      I: inputs.map((i) => [k(i.x), k(i.y), k(i.moveScale ?? 1), k(i.aim.x), k(i.aim.y)]),
    }
  }
}
const flags = (i: Input) => Number(i.fire) + 2 * Number(!!i.hold) + 4 * Number(i.mine) + 8 * Number(!!i.detonate)
// The host's record of one guest's controls, fed one step at a time.
export class Post {
  seq = 0
  private got = 0
  private queue: Input[] = []
  private low = 99
  private count = 0
  private dry = 0
  private held = idle()
  constructor(private bounds = { x: 60, y: 60 }) {}
  take(p: Packet) {
    if (!Number.isSafeInteger(p.q) || !Array.isArray(p.r) || p.r.length > 60) return
    const steps: Input[] = []
    for (const r of p.r) {
      if (!Array.isArray(r)) return
      const n = finite(r[0], 0, 60),
        f = finite(r[6], 0, 15)
      for (let i = 0; i < n && steps.length < 60; i++)
        steps.push({
          x: finite(r[1], -100, 100) / 100,
          y: finite(r[2], -100, 100) / 100,
          moveScale: finite(r[3], 0, 100) / 100,
          aim: { x: finite(u(r[4]), -this.bounds.x, this.bounds.x), y: finite(u(r[5]), -this.bounds.y, this.bounds.y) },
          fire: !!(f & 1),
          hold: !!(f & 2),
          mine: !!(f & 4),
          detonate: !!(f & 8),
        })
    }
    // Packets repeat recent steps in case one is lost. Keep the new ones.
    steps.forEach((s, i) => {
      const seq = p.q - steps.length + 1 + i
      if (seq <= this.got) return
      this.got = s.seq = seq
      this.queue.push(s)
    })
    if (this.queue.length > 120) this.queue.splice(0, this.queue.length - 30)
  }
  next(): Input {
    const n = this.queue.length
    this.low = Math.min(this.low, n)
    if (!n) {
      // Nothing came. Carry on briefly, then stop.
      if (++this.dry > 24) this.held = { ...this.held, x: 0, y: 0 }
      this.seq = this.held.seq ?? this.seq
      return (this.held = { ...this.held, fire: false, mine: false, detonate: false })
    }
    this.dry = 0
    let s = this.queue.shift()!
    // Steps pile up after a hiccup. Fold one in now and then to catch up.
    if (n > 14 || (++this.count >= 90 && this.low > 2)) this.merge(s, this.queue.shift()) && (s = this.held)
    else this.held = s
    if (this.count >= 90) {
      this.count = 0
      this.low = 99
    }
    this.seq = s.seq ?? this.seq
    return s
  }
  private merge(a: Input, b?: Input) {
    this.held = b
      ? { ...b, fire: a.fire || b.fire, hold: a.fire && !a.hold ? false : b.hold, mine: a.mine || b.mine, detonate: a.detonate || b.detonate }
      : a
    return true
  }
  clear() {
    this.queue = []
    this.held = idle()
    this.seq = this.got
  }
}
const same = (a: Shot | Mine) => (a.owner ?? -1) + ':' + a.born
// The guest's side.
export class Mirror {
  private past: Input[] = []
  private seq = 0
  private latest?: Snap
  private tick = -1
  private speeds: number[] = []
  private inputs: Input[] = []
  private drift = new Map<Tank, { x: number; y: number }>()
  constructor(
    private game: Game,
    public seat: number,
    // The host's number for this mission.
    public serial = -1,
  ) {}
  start(serial: number, seat: number) {
    this.serial = serial
    this.seat = seat
    this.tick = -1
    this.latest = undefined
    this.past = []
    this.speeds = []
    this.inputs = this.game.players.map(() => idle())
    this.drift.clear()
  }
  take(s: Snap) {
    if (s.n !== this.serial || s.t <= this.tick || (this.latest && s.t <= this.latest.t)) return
    if (!Object.entries(s).every(([name, v]) => name === 'k' || plain(v)) || s.T?.length !== this.game.tanks.length) return
    const g = this.game,
      n = g.tanks.length,
      owned = (r: (number | string)[]) => g.tanks.some((t) => t.id === r[0]) || r[0] === -1
    if (!rows(s.T, n, 11) || !rows(s.S, 300, 9) || !rows(s.M, 100, 6) || !rows(s.W, 9, 2) || !rows(s.P, 4, 4) || !rows(s.I, 4, 5)) return
    if (![s.w, s.G, s.R].every(Array.isArray) || !s.S.every(owned) || !s.M.every(owned)) return
    if (s.F && !(s.F.length === 3 && g.freight?.routes[s.F[1]] && (s.F[2] < 0 || g.freight.routes[s.F[2]]))) return
    this.latest = s
  }
  // After a break in the line, what was pressed before it no longer counts.
  forget() {
    this.past = []
  }
  // Takes the host's picture as it is, for a start, a stop or a return.
  settle(s: Snap) {
    this.past = []
    this.tick = -1
    this.latest = undefined
    this.take(s)
    this.correct()
    this.drift.clear()
  }
  // Steps the host may not have yet, newest last.
  packet(): Packet {
    const r: Run[] = []
    for (const i of this.past.slice(-36)) {
      const next: Run = [1, Math.round(i.x * 100), Math.round(i.y * 100), Math.round((i.moveScale ?? 1) * 100), k(i.aim.x), k(i.aim.y), flags(i)],
        last = r.at(-1)
      if (last && next[6] === (last[6] & 2) && next.every((v, j) => !j || v === last[j])) last[0]++
      else r.push(next)
    }
    return { k: 'i', n: this.serial, q: this.seq, r }
  }
  // One step of this player's own controls, shown at once.
  step(input: Input) {
    this.correct()
    const own = { ...input, aim: { ...input.aim }, seq: ++this.seq }
    this.past.push(own)
    if (this.past.length > 240) this.past.shift()
    this.run(own)
    // Hits and blasts come from the host. These can be heard right away.
    this.game.events = this.game.events.filter((e) => e.type === 'bounce' || ((e.type === 'fire' || e.type === 'place') && e.seat === this.seat))
  }
  private run(own: Input) {
    this.inputs[this.seat] = own
    this.game.foresee(this.inputs, this.speeds)
  }
  private correct() {
    const s = this.latest,
      g = this.game
    if (!s) return
    this.latest = undefined
    this.tick = s.t
    const seen = new Map(g.tanks.map((t) => [t, this.shown(t)])),
      shots = new Map(g.shots.map((x) => [same(x), x])),
      mines = new Map(g.mines.map((x) => [same(x), x])),
      events = g.events
    g.events = []
    this.apply(s)
    this.past = this.past.filter((i) => i.seq! > s.a)
    for (const i of this.past) this.run(i)
    g.events = events
    // Keep the objects the picture already knows.
    const keep = <A extends Shot | Mine>(list: A[], old: Map<string, A>) =>
      list.map((x) => {
        const o = old.get(same(x))
        return o ? Object.assign(o, x) : x
      })
    g.shots = keep(g.shots, shots)
    g.mines = keep(g.mines, mines)
    for (const [t, was] of seen) {
      const off = { x: was.x - t.x, y: was.y - t.y }
      if (d(was, t) < 2.4) this.drift.set(t, off)
      else this.drift.delete(t)
    }
  }
  private apply(s: Snap) {
    const g = this.game
    g.tick = s.t
    g.elapsed = u(s.e)
    ;[g.wave, g.health, g.armor, g.grace] = s.w
    g.taken = !!s.w[4]
    s.T.forEach(([alive, x, y, body, aim, heading, speed, cool, recoil, wind, distance], i) => {
      const t = g.tanks[i]
      Object.assign(t, { alive: !!alive, x: u(x), y: u(y), body: u(body), aim: u(aim), heading: u(heading), cool: u(cool), recoil: u(recoil), wind: u(wind), distance: u(distance) })
      this.speeds[i] = foe(t) ? u(speed) : 0
    })
    g.shots = s.S.map(([owner, born, x, y, vx, vy, bounces, f, age]) => ({
      owner,
      born,
      x: u(x),
      y: u(y),
      vx: u(vx),
      vy: u(vy),
      bounces,
      hot: !!(f & 1),
      armed: !!(f & 2),
      turned: !!(f & 4),
      age: u(age),
      gone: false,
    }))
    g.mines = s.M.map(([owner, born, x, y, ttl, enemy]) => ({ ...(owner < 0 ? {} : { owner }), born, x: u(x), y: u(y), ttl: u(ttl), enemy: !!enemy, gone: false }))
    g.walls.forEach((w, i) => (w.gone = s.G.includes(i)))
    let rail = 0
    for (const w of g.walls)
      if (w.rail) {
        w.rail.time = u(s.R[rail++] ?? 0)
        const f = 0.5 - 0.5 * Math.cos((w.rail.time * Math.PI * 2) / w.rail.period)
        w.x = w.rail.x + f * w.rail.dx
        w.y = w.rail.y + f * w.rail.dy
      }
    g.wheels.forEach((w, i) => {
      if (!s.W[i]) return
      w.clock = s.W[i][0]
      w.set(u(s.W[i][1]))
    })
    if (g.freight && s.F) {
      g.freight.pos = s.F[0]
      g.freight.branch = s.F[1]
      g.freight.queuedBranch = s.F[2] < 0 ? undefined : s.F[2]
      g.freight.advance([], [], 0)
    }
    s.P.forEach(([shield, ammo, power, mineCool], i) => g.pockets[i] && Object.assign(g.pockets[i], { shield: !!shield, ammo, power, mineCool: u(mineCool) }))
    s.I.forEach(([x, y, moveScale, a, b], i) => {
      if (i !== this.seat) this.inputs[i] = { ...idle(), x: u(x), y: u(y), moveScale: u(moveScale), aim: { x: u(a), y: u(b) } }
    })
  }
  private shown(t: Tank) {
    const o = this.drift.get(t)
    return { x: t.x + (o?.x ?? 0), y: t.y + (o?.y ?? 0) }
  }
  // Corrections melt away over a few frames instead of showing as a jump.
  draw(dt: number, render: () => void) {
    const back = [...this.drift].map(([t, o]) => {
      const f = Math.exp(-dt * 14)
      o.x *= f
      o.y *= f
      const at = { x: t.x, y: t.y }
      t.x += o.x
      t.y += o.y
      return () => Object.assign(t, at)
    })
    render()
    for (const undo of back) undo()
  }
  // How many steps ahead of the host's last word this screen runs.
  get lead() {
    return this.past.length
  }
}
