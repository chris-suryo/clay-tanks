import { newStats, saveRecord, type RunStats } from './records'
import { devMode, finish } from './save'
import { Wheel } from './wheel'
import { Freight, junctionSwitch } from './railway'
import { blank, foe, sanitized, Squad, safe } from './tactics'
import type { Progress } from './coop'
import { arenaFor, goal, newBattle, place, seconds, type Battle } from './battle'
import { levels, partners, W, H, type Enemy } from './levels'
import {
  Routes,
  R,
  S,
  angle,
  clamp,
  d,
  distWall,
  move,
  trace,
  turn,
  visible,
  type Point,
  type Wall,
} from './physics'
import { type Save, initial, available } from './save'
export const STEP = 1 / 120
export const MINE_BLAST = 3.1
// Seconds between shots in sustained twin-stick fire.
const CADENCE = 0.205
export type Kind = 'blue' | Enemy
export type Tank = Point & {
  commit?: number
  velocity?: number
  id: number
  kind: Kind
  alive: boolean
  body: number
  aim: number
  cool: number
  burst?: boolean
  trap?: number
  escapeUntil?: number
  wind: number
  heading: number
  strafe: number
  recoil: number
  distance: number
  // Which player drives it. Enemies have none.
  seat?: number
  // The player an enemy is after when there is more than one.
  mark?: number
}
// What each player carries.
const pockets = () => ({ shield: false, ammo: 0, power: '', mineCool: 0, cause: 'none' })
export type Shot = Point & {
  owner: number
  vx: number
  vy: number
  near?: boolean
  hot?: boolean
  bounces: number
  gone: boolean
  armed: boolean
  age: number
  turned?: boolean
  // With the owner, tells one shell from another on every screen.
  born?: number
}
export type Mine = Point & { owner?: number; enemy?: boolean; ttl: number; gone: boolean; born?: number }
export type FX = Point & {
  type: 'pickup' | 'fire' | 'bounce' | 'pop' | 'boom' | 'place' | 'crack' | 'blast' | 'beep'
  kind?: Kind
  dir?: number
  seat?: number
}
export type Input = {
  moveScale?: number
  detonate?: boolean
  x: number
  y: number
  aim: Point
  fire: boolean
  // Sustained twin-stick fire keeps a cadence. Individual presses do not.
  hold?: boolean
  mine: boolean
  // Counts an online player's steps.
  seq?: number
}
export type Phase = 'menu' | 'brief' | 'play' | 'clear' | 'hit' | 'over' | 'victory'
export const idle = (): Input => ({ x: 0, y: 0, aim: { x: 15, y: 4 }, fire: false, mine: false })
const specs = {
  viper: { speed: 4.25, shot: 8.6, delay: 1.74, wind: 0.42 },
  oracle: { speed: 1.85, shot: 11.3, delay: 2.05, wind: 0.48 },
  warden: { speed: 3.23, shot: 8.1, delay: 1.9, wind: 0.53 },
  guard: { speed: 3.62, shot: 9.8, delay: 1.63, wind: 0.45 },
  king: { speed: 3.89, shot: 10.1, delay: 1.52, wind: 0.46 },
  brown: { speed: 0, shot: 4, delay: 3.5, wind: 0.82 },
  gold: { speed: 2.65, shot: 5.9, delay: 3, wind: 0.65 },
  ivory: { speed: 0, shot: 10, delay: 3.5, wind: 0.9 },
  coal: { speed: 2.95, shot: 8.7, delay: 2.8, wind: 0.74 },
  amber: { speed: 0, shot: 6.3, delay: 3.2, wind: 0.82 },
  red: { speed: 2.68, shot: 6.6, delay: 2.5, wind: 0.64 },
  mint: { speed: 2.87, shot: 7.2, delay: 2.35, wind: 0.56 },
  plum: { speed: 0, shot: 7.35, delay: 2.65, wind: 0.66 },
}
function tank(kind: Kind, id: number, x: number, y: number, aim: number): Tank {
  return {
    kind,
    id,
    x,
    y,
    alive: true,
    aim,
    body: aim,
    wind: 0,
    cool:
      id === 0
        ? 0
        : ['viper', 'oracle', 'warden', 'guard', 'king'].includes(kind)
          ? 0.72 + 0.13 * id
          : 1.05 + id * 0.36,
    heading: aim,
    strafe: id % 2 ? 1 : -1,
    recoil: 0,
    distance: 0,
  }
}
const metrics = () => ({
  shots: 0,
  enemyShots: 0,
  bankHits: 0,
  ownMine: 0,
  ownShot: 0,
  kills: 0,
  self: 0,
  friendly: 0,
  enemyMines: 0,
  mines: 0,
  cause: 'none',
  distance: 0,
  stationary: 0,
})
export class Game {
  habits = blank()
  squad = new Squad({ x: 0, y: 0 })
  stats = metrics()
  phase: Phase = 'menu'
  paused = false
  mode: 'classic' | 'practice' | 'coop' | 'battle' = 'classic'
  // Players in this mission. Everything below follows from it.
  crew = 1
  pockets = [pockets()]
  coop: Progress | null = null
  battle: Battle | null = null
  // Set while another computer runs this game and this one only shows it.
  looks?: { paints: number[]; hat: number }
  private stamp = 0
  get hat() {
    return this.looks ? this.looks.hat : this.save.hat
  }
  tally: Partial<Record<Kind, number>> = {}
  taken = false
  stage = 0
  lives = 3
  wheels: Wheel[] = []
  wave = 0
  device: 'keys' | 'pad' | 'touch' = 'keys'
  detail = { phases: [0, 0, 0], inCover: 0, near: 0, boss: 0, byType: {} as Record<string, number> }
  health = 3
  armor = 0
  grace = 0
  get waveEnd() {
    return this.level.waves?.[this.wave] ?? this.tanks.length - this.crew
  }
  setWave(dead: number[]) {
    this.wave = 0
    while (
      this.level.waves &&
      this.wave < this.level.waves.length - 1 &&
      dead.includes(this.waveEnd) &&
      this.tanks.slice(1, this.waveEnd + 1).every((t) => dead.includes(t.id))
    )
      this.wave++
    for (const t of this.tanks) if (foe(t)) t.alive = t.id <= this.waveEnd && !dead.includes(t.id)
    if (this.level.waves)
      for (const w of this.wheels) {
        w.clock = this.wave * 540
        w.set((this.wave * Math.PI) / 2)
      }
  }
  freight?: Freight
  switched = -36
  tick = 0
  elapsed = 0
  bonus = false
  serial = 0
  routes = new Routes()
  tanks: Tank[] = []
  walls: Wall[] = []
  shots: Shot[] = []
  mines: Mine[] = []
  events: FX[] = []
  get player() {
    return this.tanks[0]
  }
  // The first tank is always player one. Partners follow the enemies, so enemy
  // numbers, waves and saved damage stay the same with any number of players.
  get players() {
    return this.crew === 1 ? [this.tanks[0]] : this.tanks.filter((t) => t.seat !== undefined)
  }
  byPlayer(owner: number | undefined) {
    return owner === undefined || this.tanks[owner]?.kind === 'blue'
  }
  // Team mates share a finish and tell each other apart by number.
  paint(seat = 0) {
    return this.looks?.paints[seat] ?? finish(this.save, this.battle ? this.battle.sides[seat] : seat)
  }
  // The finish of a whole side.
  coat(side: number) {
    return this.looks ? this.paint(this.battle!.sides.indexOf(side)) : finish(this.save, side)
  }
  // Who sets off a mine: never its owner or their partners.
  private rival(m: Mine, t: Tank) {
    const owner = m.owner ?? 0
    if (this.battle) return this.battle.sides[owner] !== this.battle.sides[t.seat ?? 0]
    return t.id !== owner && (m.enemy || foe(t))
  }
  get shield() {
    return this.pockets[0].shield
  }
  set shield(v) {
    this.pockets[0].shield = v
  }
  get ammo() {
    return this.pockets[0].ammo
  }
  set ammo(v) {
    this.pockets[0].ammo = v
  }
  get power() {
    return this.pockets[0].power
  }
  set power(v) {
    this.pockets[0].power = v
  }
  get mineCool() {
    return this.pockets[0].mineCool
  }
  set mineCool(v) {
    this.pockets[0].mineCool = v
  }
  // There are no lives to add in co-op, so a heart is a shield there.
  get item(): readonly [string, number, number] | undefined {
    const item = this.level.pickup
    return item && this.mode === 'coop' && item[0] === 'heart' ? ['shield', item[1], item[2]] : item
  }
  // Player one's squad also times the attacks of all enemies.
  private others: Squad[] = []
  regroup() {
    this.squad = new Squad(this.player)
    this.others = this.players
      .slice(1)
      .map((p, i) => new Squad(p, i + 1, this.others[i]?.ownHabits ?? blank(), this.others[i]?.ownRoutes ?? new Routes()))
  }
  // Each enemy hunts one player: a near one it can see, without flickering.
  hunt(t: Tank) {
    if (this.crew === 1) return this.squad
    const squads = [this.squad, ...this.others],
      players = this.players
    if (t.mark === undefined || !players[t.mark]?.alive || this.tick % 48 === t.id % 48) {
      let best = Infinity
      players.forEach((p, i) => {
        if (!p.alive) return
        const score = d(t, p) + (visible(t, p, this.walls) ? 0 : 6) - (t.mark === i ? 2 : 0)
        if (score < best) {
          best = score
          t.mark = i
        }
      })
    }
    return squads[t.mark ?? 0]
  }
  get level() {
    return levels[this.stage]
  }
  get active() {
    return this.tanks.filter((t) => t.alive)
  }
  constructor(
    public save: Save = { ...initial },
    public write: () => void = () => {},
  ) {}
  runStats: RunStats | null = null
  discovered: Enemy[] = []
  toppers: number[] = []
  discoveryStage = -1
  paired = false
  get practiceLimit() {
    return this.paired ? levels.length : this.save.unlocked
  }
  start(mode: 'practice' | 'classic', stage = 0) {
    if (!levels[stage] || stage >= (mode === 'practice' ? this.practiceLimit : this.save.unlocked))
      return
    this.discoveryStage = -1
    this.tally = {}
    this.habits = blank()
    this.mode = mode
    this.crew = 1
    this.lives = 3
    this.stage = stage
    if (mode === 'classic') {
      if (!devMode && this.save.run?.stats) this.save.records = saveRecord(this.save.records, {...this.save.run.stats, ended: true, outcome: this.save.run.stats.ended ? this.save.run.stats.outcome : 'abandoned'})
      this.runStats = !devMode ? newStats(this.save.nickname, stage === 0) : null
      this.save.run = null
      this.record(stage)
      this.write()
    }
    this.load()
  }
  // Two players, no lives. A mission lasts until both are down.
  startCoop(resume = false) {
    const last = resume ? this.coop : null
    this.discoveryStage = -1
    this.habits = blank()
    this.others = []
    this.mode = 'coop'
    this.crew = 2
    this.lives = 1
    this.runStats = null
    this.stage = last ? (last.over ? Math.floor(last.stage / 5) * 5 : last.stage) : 0
    this.tally = { ...(last?.over ? last.checkpoint : last?.tally) }
    this.coop = {
      stage: this.stage,
      over: false,
      tally: { ...this.tally },
      checkpoint: { ...last?.checkpoint },
    }
    this.write()
    this.load()
  }
  // Players against each other, in rounds. Nothing is saved.
  startBattle(players: number, teams = false, arena = -1) {
    this.mode = 'battle'
    this.crew = players
    this.lives = 1
    this.runStats = null
    this.tally = {}
    this.others = []
    this.battle = newBattle(players, teams, arena)
    this.stage = arenaFor(this.battle).stage
    this.load()
  }
  record(stage: number, retry = false) {
    const keep = !this.level.waves && retry && this.active.some((t) => t.id)
    const checkpoint = !retry && stage % 5 === 0 ? { ...this.tally } : this.save.run?.checkpoint || {}
    this.save.run = {
      stats: this.runStats ? {...this.runStats} : undefined,
      habits: { ...this.habits },
      stage,
      lives: this.lives,
      tally: { ...this.tally },
      checkpoint,
      dead: keep
        ? this.tanks.filter((t) => t.id && t.id <= this.waveEnd && !t.alive).map((t) => t.id)
        : [],
      broken: keep ? this.walls.flatMap((w, i) => (w.gone ? [i] : [])) : [],
      taken: keep && this.taken,
    }
  }
  resume() {
    const r = this.save.run
    if (!r) return
    this.mode = 'classic'
    this.crew = 1
    this.runStats = !devMode ? (r.stats ? {...r.stats} : newStats(this.save.nickname, false)) : null
    if (this.runStats?.active) { this.runStats.history = false; this.runStats.active = false }
    if (!r.lives && this.runStats) {
      this.runStats.checkpoints++
      this.runStats.ended = false
      this.runStats.outcome = 'ongoing'
      this.save.records = saveRecord(this.save.records, this.runStats)
    }
    this.habits = r.lives ? sanitized(r.habits) : blank()
    this.stage = r.lives ? r.stage : Math.floor(r.stage / 5) * 5
    this.lives = r.lives || 3
    this.tally = { ...(r.lives ? r.tally : r.checkpoint) }
    this.load()
    if (r.lives) {
      if (this.tanks.some((t) => t.id && !r.dead.includes(t.id))) {
        this.setWave(r.dead)
        this.regroup()
        this.stats = metrics()
        this.player.aim = this.player.body = angle(this.player, this.active[1])
      }
      this.walls.forEach((w, i) => {
        if (w.soft && r.broken.includes(i)) w.gone = true
      })
      this.taken = r.taken
    } else {
      this.record(this.stage)
      this.write()
    }
  }
  load(carry = false) {
    if (this.mode !== 'battle') this.battle = null
    if (this.discoveryStage !== this.stage) {
      this.discoveryStage = this.stage
      this.discovered = []
      this.toppers = []
    }
    this.detail = { phases: [0, 0, 0], inCover: 0, near: 0, boss: 0, byType: {} }
    this.health = 3
    this.armor = 0
    this.grace = 0
    const dead = carry
      ? this.tanks.filter((t) => t.id <= this.waveEnd && !t.alive && t.id).map((t) => t.id)
      : []
    const level = this.level
    this.pockets = Array.from({ length: this.crew }, pockets)
    if (!carry) this.taken = false
    if (this.mode === 'practice') this.tally = {}
    this.phase = 'brief'
    this.paused = false
    this.serial++
    this.tick = this.elapsed = 0
    this.switched = -36
    this.events = []
    this.shots = []
    this.mines = []
    this.bonus = false
    if (!carry)
      this.walls = [
        ...level.blocks.map(([x, y, w, h, soft]) => ({ x, y, w, h, soft: !!soft, gone: false })),
        ...(level.pits ?? []).map(([x, y, w, h]) => ({
          x,
          y,
          w,
          h,
          soft: false,
          pit: true,
          gone: false,
        })),
      ]
    this.walls = this.walls.filter((w) => !this.freight?.boxes.includes(w))
    this.freight = level.line ? new Freight(level.line) : undefined
    if (this.freight) this.walls.push(...this.freight.boxes)
    this.walls = this.walls.filter((w) => !this.wheels.some((a) => a.blocks.includes(w)))
    this.wheels = (level.wheels ?? []).map((args) => new Wheel(...args))
    for (const wheel of this.wheels) this.walls.push(...wheel.blocks)
    this.walls = this.walls.filter((w) => !w.rail)
    for (const [x, y, w, h, dx, dy, period] of level.rulers ?? [])
      this.walls.push({
        x,
        y,
        w,
        h,
        soft: false,
        gone: false,
        rail: { x, y, dx, dy, period, time: 0 },
      })
    const [x, y] = this.spawn(0)
    this.tanks = [
      tank('blue', 0, x, y, 0),
      ...(this.battle ? [] : level.foes).map(([kind, a, b], i) => {
        const t = tank(kind, i + 1, a, b, Math.atan2(y - b, x - a))

        return t
      }),
    ]
    this.player.seat = 0
    for (let seat = 1; seat < this.crew; seat++) {
      const [x, y] = this.spawn(seat)
      this.tanks.push({ ...tank('blue', this.tanks.length, x, y, 0), cool: 0, seat })
    }
    this.setWave(dead)
    this.regroup()
    this.stats = metrics()
    const first = this.active.find(foe)
    for (const p of this.players) p.aim = p.body = angle(p, first ?? { x: W / 2, y: H / 2 })
  }
  spawn(seat: number) {
    if (this.battle) return place(this.battle, seat)
    return seat ? partners[this.stage] : this.level.start
  }
  next() {
    if (this.paused) return
    if (this.phase === 'brief') {
      this.phase = 'play'
      return
    }
    if (this.phase === 'hit')
      this.load(!this.level.waves && this.mode === 'classic' && this.active.length > 0)
    else if (this.phase === 'clear') {
      if (this.battle) {
        this.battle.round++
        this.stage = arenaFor(this.battle).stage
      } else if (this.mode !== 'practice') this.stage++
      this.load()
    } else if (this.phase === 'over' || this.phase === 'victory') this.restart()
  }
  pause() {
    if (this.phase === 'play') this.paused = !this.paused
  }
  restart() {
    if (this.mode === 'practice') this.load()
    else if (this.mode === 'coop') this.startCoop()
    else if (this.battle) this.startBattle(this.crew, this.battle.teams, this.battle.arena)
    else this.start('classic')
  }
  menu() {
    this.paused = false
    this.phase = 'menu'
    this.events = []
  }
  emit(type: FX['type'], p: Point, kind?: Kind, dir?: number) {
    this.events.push({ type, x: p.x, y: p.y, kind, dir, seat: (p as Tank).seat })
  }
  shoot(t: Tank) {
    const k = t.kind,
      pocket = this.pockets[t.seat ?? 0],
      boost = k === 'blue' && pocket.ammo > 0 ? pocket.power : '',
      speed = k === 'blue' ? (boost === 'fire' ? 12 : 8.5) : specs[k].shot
    const vx = Math.cos(t.aim),
      vy = Math.sin(t.aim)
    // Start inside the hull. Advance to the muzzle using the normal sweep to
    // prevent shooting through cover, including when pressed against a wall.
    const s: Shot = {
      owner: t.id,
      x: t.x,
      y: t.y,
      vx: vx * speed,
      vy: vy * speed,
      hot: boost === 'fire' || k === 'coal' || k === 'ivory' || k === 'oracle' || k === 'king',
      bounces:
        k === 'brown' || k === 'ivory' ? 0 : k === 'plum' || k === 'oracle' || boost === 'bank' ? 2 : 1,
      gone: false,
      armed: false,
      age: 0,
      born: this.stamp,
    }
    if (boost) pocket.ammo--
    if (foe(t)) {
      this.stats.enemyShots++
      this.detail.byType[k] = (this.detail.byType[k] ?? 0) + 1
    } else this.stats.shots++
    this.shots.push(s)
    t.recoil = 1
    t.cool = k === 'blue' ? CADENCE : specs[k].delay * (k === 'king' ? 0.45 + 0.1 * this.health : 0.76)
    this.travel(s, 0.99 / speed)
    this.emit('fire', s, k, t.aim)
    this.events.at(-1)!.seat = t.seat
  }
  travel(s: Shot, dt: number) {
    for (let i = 0; dt > 0 && i < 4 && !s.gone; i++) {
      const hit = trace(s, s.vx, s.vy, this.walls, S, dt)
      // Subdivide the muzzle jump too. A shell can intercept another shell
      // or a mine even within one barrel length.
      let step = Math.min(hit.t, 0.12 / Math.hypot(s.vx, s.vy))
      if (hit.t > step + 1e-9) {
        s.x += step * s.vx
        s.y += step * s.vy
        dt -= step
        i--
        this.contacts(s)
        continue
      }
      s.x += s.vx * hit.t
      s.y += s.vy * hit.t
      dt -= hit.t
      this.contacts(s)
      if (s.gone || !hit.hit) return
      if (hit.wall?.soft) {
        this.emit('pop', s)
        s.gone = true
        return
      }
      if (!s.bounces) {
        this.emit('pop', s)
        s.gone = true
        return
      }
      s.bounces--
      s.armed = s.turned = true
      this.emit('bounce', s)
      if (hit.normal) {
        const dot = s.vx * hit.normal.x + s.vy * hit.normal.y
        s.vx -= 2 * dot * hit.normal.x
        s.vy -= 2 * dot * hit.normal.y
      } else {
        if (hit.flipX) s.vx *= -1
        if (hit.flipY) s.vy *= -1
      }
      s.x += s.vx * 1e-6
      s.y += s.vy * 1e-6
      this.contacts(s)
    }
  }
  // Quick presses leave the barrel close together. Those outbound player shells
  // must not cancel each other until one of them has rebounded.
  volley(a: Shot, b: Shot) {
    return a.owner === b.owner && this.byPlayer(a.owner) && !a.turned && !b.turned && Math.abs(a.age - b.age) < CADENCE
  }
  contacts(s: Shot) {
    if (!s.armed && d(s, this.tanks[s.owner]) > R + S) s.armed = true
    for (const o of this.shots)
      if (o !== s && !o.gone && d(o, s) < S * 2 && !this.volley(o, s)) {
        o.gone = s.gone = true
        this.emit('pop', s)
        return
      }
    for (const m of this.mines)
      if (!m.gone && d(m, s) < 0.46 && (s.armed || !this.byPlayer(s.owner))) {
        s.gone = true
        this.blast(m, s.owner)
        return
      }
    for (const t of this.tanks)
      if (t.alive && (t.id !== s.owner || s.armed) && d(t, s) < R + S - 0.065) {
        s.gone = true
        this.kill(t, s.owner, false, s.bounces === 0)
        return
      }
    if (s.armed && this.byPlayer(s.owner) && this.freight?.line === 'junction' && d(s, junctionSwitch) < junctionSwitch.radius + S) {
      // A quick second shell should not undo the first.
      if (this.tick - this.switched >= 36 && !this.looks) {
        this.freight.switchRoute()
        this.switched = this.tick
      }
      s.gone = true
      this.emit('pop', s)
    }
  }
  kill(t: Tank, owner = -1, mine = false, bank = false) {
    if (!t.alive || this.looks) return
    if (t.kind === 'king' && owner >= 0) {
      if (this.armor || owner === t.id) return
      this.detail.boss++
      if (--this.health > 0) {
        this.armor = 135
        this.emit('crack', t)
        t.cool = 0.32
        for (const w of this.wheels) w.clock = Math.max(w.clock, Math.floor(w.clock / 540) * 540 + 390)
        for (const wall of this.walls)
          if (wall.soft && !wall.gone && (this.health === 1 || wall.x < 15)) this.breakWall(wall)
        return
      }
    }
    const pocket = foe(t) ? undefined : this.pockets[t.seat ?? 0]
    if (pocket?.shield) {
      pocket.shield = false
      this.emit('pop', t)
      return
    }
    if (pocket) {
      pocket.cause =
        (owner === t.id ? 'own' : this.byPlayer(owner) ? 'mate' : (this.tanks[owner]?.kind ?? 'other')) +
        (mine ? '-mine' : '-shot')
      if (!t.seat) this.stats.cause = pocket.cause
    } else if (owner >= 0 && this.byPlayer(owner)) {
      this.stats.kills++
      if (bank) this.stats.bankHits++
    } else if (owner === t.id) {
      this.stats.self++
      if (mine) this.stats.ownMine++
      else this.stats.ownShot++
    } else if (owner > 0) this.stats.friendly++
    if (foe(t)) this.tally[t.kind] = (this.tally[t.kind] ?? 0) + 1
    t.alive = false
    this.emit('boom', t, t.kind)
  }
  breakWall(w: Wall) {
    w.gone = true
    this.emit('crack', { x: w.x + w.w / 2, y: w.y + w.h / 2 })
  }
  blast(m: Mine, initiator = m.owner ?? 0) {
    if (this.looks) return
    m.gone = true
    this.emit('blast', m)
    for (const t of this.active) if (d(t, m) < MINE_BLAST) this.kill(t, initiator, true)
    for (const w of this.walls) if (w.soft && !w.gone && distWall(m, w) < MINE_BLAST) this.breakWall(w)
    for (const s of this.shots) if (d(s, m) < MINE_BLAST) s.gone = true
    for (const n of this.mines) if (!n.gone && d(n, m) < MINE_BLAST) this.blast(n, initiator)
  }
  lock(t: Tank) {
    return t.kind === 'blue' ? undefined : this.hunt(t).aim(this, t, specs[t.kind].shot)
  }
  ai(t: Tank) {
    if (t.kind === 'blue') return
    const squad = this.hunt(t)
    const cfg = specs[t.kind],
      speed = cfg.speed + (t.kind === 'king' ? (3 - this.health) * 0.38 : 0),
      budget =
        t.kind === 'plum' || t.kind === 'oracle' ? 2 : t.kind === 'ivory' || t.kind === 'brown' ? 0 : 1
    if ((t.escapeUntil ?? 0) > this.tick) {
      if (
        this.tick % 12 === 0 &&
        trace(t, Math.cos(t.heading), Math.sin(t.heading), this.walls, R, 0.36, true).hit
      )
        t.heading = squad.steer(this, t)
      this.drive(t, t.heading, speed)
      return
    }
    // Only committed guards and the crowned tank may break a wind-up to evade.
    if (
      (t.kind === 'guard' || t.kind === 'king') &&
      t.wind > 0 &&
      this.tick % 10 === 0 &&
      this.shots.some((s) => {
        const gap = d(t, s)
        return (
          this.byPlayer(s.owner) &&
          gap < 5.8 &&
          gap > 1.2 &&
          (t.x - s.x) * s.vx + (t.y - s.y) * s.vy > 0 &&
          Math.abs((t.x - s.x) * s.vy - (t.y - s.y) * s.vx) < 9
        )
      })
    ) {
      t.heading = squad.steer(this, t)
      t.escapeUntil = this.tick + 34
      t.wind = 0
      t.cool = 0.12
      t.burst = false
    }
    if (t.wind > 0) {
      t.wind -= STEP
      if (t.wind <= 0) {
        t.wind = 0
        if (!safe(this, t, t.aim, budget)) {
          t.burst = false
          t.cool = 0.23
          return
        }
        this.shoot(t)
        if (t.kind === 'amber' || (t.kind === 'king' && this.health < 3)) {
          if (!t.burst) t.wind = 0.34
          t.burst = !t.burst
        }
      }
      return
    }
    if (this.tick % 12 === t.id % 12) {
      if (
        (t.kind === 'gold' || t.kind === 'coal' || t.kind === 'warden') &&
        this.elapsed >= (t.trap ?? 2.1) &&
        d(t, squad.focus) < 9 &&
        !this.shots.some((s) => d(s, t) < 5) &&
        !this.mines.some((m) => d(m, t) < 4)
      ) {
        const exit = squad.escape(this, t)
        if (exit !== undefined) {
          t.trap = this.elapsed + (t.kind === 'warden' ? 2.4 : t.kind === 'gold' ? 3.9 : 5.5)
          t.heading = exit
          t.escapeUntil = this.tick + 173
          this.mines.push({ x: t.x, y: t.y, owner: t.id, enemy: true, ttl: 4, gone: false, born: this.tick })
          this.stats.enemyMines++
          this.emit('place', t)
          return
        }
      }
      const a = this.lock(t)
      if (a !== undefined) {
        t.aim = turn(t.aim, a, 0.54)
        if (
          t.cool <= 0 &&
          this.tick >= this.squad.nextAttack &&
          Math.cos(a - t.aim) > 0.99 &&
          this.shots.filter((s) => s.owner === t.id && !s.gone).length <
            (t.kind === 'king' ? 3 : t.kind === 'guard' || t.kind === 'oracle' ? 2 : 1) &&
          safe(this, t, a, budget)
        ) {
          t.wind = cfg.wind * (t.kind === 'king' ? 0.48 + 0.09 * this.health : 0.75)
          t.aim = a
          this.squad.nextAttack = this.tick + 22
          return
        }
      } else t.aim = turn(t.aim, angle(t, squad.focus), 0.38)
      if (speed) {
        const danger = this.shots.some(
          (s) => d(s, t) < 3 && (t.x - s.x) * s.vx + (t.y - s.y) * s.vy > 0,
        )
        const blocked = trace(
          t,
          Math.cos(t.heading),
          Math.sin(t.heading),
          this.walls,
          R,
          0.23,
          true,
        ).hit
        if (this.tick >= (t.commit ?? 0) || danger || blocked) {
          const choice = squad.steer(this, t)
          if (!danger && !blocked && Math.cos(choice - t.heading) < -0.6) t.velocity = 0
          t.heading = choice
          t.commit = this.tick + (danger ? 18 : 36)
        }
      }
    }
    if (speed) {
      t.velocity = Math.min(speed, (t.velocity ?? 0) + STEP * 16)
      this.drive(t, t.heading, t.velocity)
    }
  }
  drive(t: Tank, a: number, speed: number) {
    t.body = turn(t.body, a, STEP * 8.4, true)
    const x = t.x,
      y = t.y
    if (Math.abs(Math.cos(t.body - a)) > 0.68)
      move(t, Math.cos(a) * speed * STEP, Math.sin(a) * speed * STEP, this.walls, this.active)
    if (this.walls.some((w) => !w.gone && distWall(t, w) < R - 0.0001)) {
      t.x = x
      t.y = y
    }
    t.distance += Math.hypot(t.x - x, t.y - y)
  }
  act(p: Tank, input: Input) {
    const pocket = this.pockets[p.seat ?? 0],
      prevDistance = p.distance
    if (input.x || input.y) this.drive(p, Math.atan2(input.y, input.x), 3.86 * (input.moveScale ?? 1))
    if (!p.seat) {
      this.stats.distance = p.distance
      if (p.distance === prevDistance) this.stats.stationary++
    }
    if (d(input.aim, p) > 0.04) p.aim = angle(p, input.aim)
    const item = this.item
    if (item && !this.taken && !this.looks && Math.hypot(p.x - item[1], p.y - item[2]) < 1) {
      this.taken = true
      if (item[0] === 'heart') this.lives = Math.min(5, this.lives + 1)
      else if (item[0] === 'shield') pocket.shield = true
      else {
        pocket.power = item[0]
        pocket.ammo = 5
      }
      this.emit('pickup', p)
    }
    if (
      input.mine &&
      pocket.mineCool <= 0 &&
      this.mines.filter((m) => !m.enemy && (m.owner ?? 0) === p.id).length < 2
    ) {
      this.stats.mines++
      this.mines.push({ x: p.x, y: p.y, ttl: 3.6, gone: false, born: this.stamp, ...(p.seat ? { owner: p.id } : {}) })
      pocket.mineCool = 0.68
      this.emit('place', p)
    }
    if (
      input.fire &&
      (!input.hold || p.cool <= 0) &&
      this.shots.filter((s) => s.owner === p.id && !s.gone).length < 5
    )
      this.shoot(p)
  }
  // A round ends with one side standing. Nobody standing, or no time left, is a draw.
  private settle(b: Battle) {
    const left = new Set(this.active.map((t) => b.sides[t.seat ?? 0]))
    if (left.size > 1 && this.tick < seconds * 120) return
    b.winner = left.size === 1 ? [...left][0] : -1
    if (b.winner >= 0) b.wins[b.winner]++
    this.phase = b.wins[b.winner] >= goal ? 'victory' : 'clear'
  }
  // One input per player, in seat order.
  // Rulers push whatever they can and wait for what they cannot.
  private slide() {
    for (const wall of this.walls) {
      const rail = wall.rail
      if (!rail) continue
      const time = rail.time + STEP
      const k = 0.5 - 0.5 * Math.cos((time * Math.PI * 2) / rail.period)
      const next = { ...wall, x: rail.x + k * rail.dx, y: rail.y + k * rail.dy }
      const dx = next.x - wall.x,
        dy = next.y - wall.y
      const actors = this.active
      const pushed = actors.filter((tank) => distWall(tank, next) < R)
      const original = pushed.map((tank) => ({ tank, x: tank.x, y: tank.y }))
      const geometry = this.walls.filter((other) => other !== wall)
      for (const tank of pushed) move(tank, dx, dy, geometry, actors)
      // Roll back the entire push when another object or a tank blocks the ruler.
      if (
        actors.some((tank) => distWall(tank, next) < R - 0.00001) ||
        pushed.some(
          (tank) =>
            geometry.some((other) => !other.gone && distWall(tank, other) < R - 0.00001) ||
            actors.some((other) => other !== tank && d(other, tank) < 2 * R - 0.00001),
        ) ||
        this.mines.some((m) => distWall(m, next) < 0.31) ||
        this.shots.some((s) => distWall(s, next) < S)
      ) {
        for (const { tank, x, y } of original) Object.assign(tank, { x, y })
        rail.blocked = (rail.blocked ?? 0) + STEP
        if (rail.blocked >= 6) {
          // Reflect phase at the same position to back away from a jam.
          rail.time = rail.period - (rail.time % rail.period)
          rail.blocked = 0
        }
        continue
      }
      rail.blocked = 0
      rail.time = time
      wall.x = next.x
      wall.y = next.y
    }
  }
  // A guest's guess at the next step until the host's word arrives. Everybody
  // keeps going the way they went. Only the host decides hits and enemy moves.
  foresee(inputs: Input[], speeds: number[]) {
    for (const w of this.wheels) w.advance(this.active, this.shots, this.mines, this.walls)
    if (this.grace > 0) {
      this.grace--
      this.tick++
      return
    }
    this.elapsed += STEP
    this.freight?.advance(this.active, this.walls)
    for (const pocket of this.pockets) pocket.mineCool -= STEP
    this.slide()
    for (const t of this.tanks) {
      t.cool -= STEP
      t.recoil = Math.max(0, t.recoil - STEP * 6)
    }
    for (const q of this.players)
      if (q.alive) {
        const input = inputs[q.seat ?? 0] ?? idle()
        this.stamp = input.seq ?? this.tick
        this.act(q, input)
      }
    for (const t of this.tanks) if (foe(t) && t.alive && speeds[t.id] > 0.2) this.drive(t, t.heading, speeds[t.id])
    for (const s of this.shots)
      if (!s.gone) {
        s.age += STEP
        this.travel(s, STEP)
      }
    for (const m of this.mines) m.ttl = Math.max(STEP, m.ttl - STEP)
    this.shots = this.shots.filter((s) => !s.gone)
    this.tick++
  }
  step(...inputs: Input[]) {
    if (this.phase !== 'play' || this.paused) return
    if (this.mode === 'classic' && this.runStats) {
      if (!this.runStats.active) {
        this.runStats.active = true
        if (this.save.run) this.save.run.stats = {...this.runStats}
        this.write()
      }
      this.runStats.ticks++
      if (this.runStats.ticks % 120 === 0 && this.save.run) {
        this.save.run.stats = {...this.runStats}
        this.write()
      }
    }
    const found = this.active.filter((t) => foe(t) && !this.save.encountered.includes(t.kind as Enemy))
    if (found.length) {
      for (const t of found) {
        const kind = t.kind as Enemy
        if (!this.save.encountered.includes(kind)) {
          this.save.encountered = [...this.save.encountered, kind]
          this.discovered.push(kind)
        }
      }
      this.write()
    }
    const p = this.player,
      players = this.players
    for (const w of this.wheels) w.advance(this.active, this.shots, this.mines, this.walls)
    if (this.grace > 0) {
      this.grace--
      this.tick++
      return
    }
    this.detail.phases[this.wave]++
    if (this.tick % 12 === 0 && !this.active.some((t) => foe(t) && visible(t, p, this.walls)))
      this.detail.inCover++
    for (const s of this.shots)
      if (!this.byPlayer(s.owner) && !s.near && d(s, p) < 1.45 && (s.x - p.x) * s.vx + (s.y - p.y) * s.vy > 0) {
        s.near = true
        this.detail.near++
      }
    if (this.armor) this.armor--
    this.elapsed += STEP
    this.freight?.advance(this.active, this.walls)
    for (const pocket of this.pockets) pocket.mineCool -= STEP
    this.slide()
    for (const q of players)
      if (q.alive && inputs[q.seat ?? 0]?.detonate)
        for (const m of this.mines)
          if (!m.enemy && (m.owner ?? 0) === q.id && !m.gone && m.ttl <= 3.35) this.blast(m)
    if (this.tick % 24 === 0 && !this.battle)
      for (const squad of [this.squad, ...this.others]) if (players[squad.seat].alive || this.crew === 1) squad.observe(this)
    for (const t of this.tanks) {
      t.cool -= STEP
      t.recoil = Math.max(0, t.recoil - STEP * 6)
    }
    // Solo keeps the last step of a tank squashed above, so recorded runs still match.
    for (const q of players)
      if (q.alive || this.crew === 1) {
        const input = inputs[q.seat ?? 0] ?? idle()
        this.stamp = input.seq ?? this.tick
        this.act(q, input)
      }
    this.stamp = this.tick
    for (const t of this.tanks) if (foe(t) && t.alive && players.some((q) => q.alive)) this.ai(t)
    for (const s of this.shots)
      if (!s.gone) {
        s.age += STEP
        this.travel(s, STEP)
        // A car can roll onto a shell between its own steps.
        if (!s.gone && this.freight?.boxes.some((b) => !b.gone && distWall(s, b) <= 0)) {
          s.gone = true
          this.emit('pop', s)
        }
      }
    for (const m of this.mines)
      if (!m.gone) {
        const prev = m.ttl
        m.ttl -= STEP
        const gold = m.enemy && this.tanks[m.owner ?? -1]?.kind === 'gold'
        if (
          m.ttl < 3.0 &&
          // A partner does not set off your mine, though its blast still hurts.
          this.active.some(
            (t) =>
              this.rival(m, t) &&
              d(m, t) < (gold && !foe(t) ? 2.5 : 2.05),
          )
        )
          m.ttl = Math.min(m.ttl, 0.34)
        if (m.ttl <= 0) this.blast(m)
        else if (m.ttl < 1.2 && Math.floor(prev * 9) !== Math.floor(m.ttl * 9)) this.emit('beep', m)
      }
    this.shots = this.shots.filter((s) => !s.gone)
    this.mines = this.mines.filter((m) => !m.gone)
    this.tick++
    if (this.battle) {
      this.settle(this.battle)
      return
    }
    const down = players.every((q) => !q.alive),
      cleared = !this.active.some(foe)
    if (cleared && this.waveEnd < this.tanks.length - this.crew) {
      const previous = this.waveEnd
      this.wave++
      this.shots = []
      this.mines = []
      for (const q of players) {
        ;[q.x, q.y] = this.spawn(q.seat ?? 0)
        q.cool = 0
      }
      for (const t of this.tanks.slice(previous + 1, this.waveEnd + 1)) {
        t.alive = true
        t.cool = 0.95
      }
      for (const w of this.wheels) w.clock = Math.max(w.clock, Math.floor(w.clock / 540) * 540 + 390)
      this.grace = this.wave === 2 ? 300 : 240
      this.regroup()
      if (!down) return
    }
    if (down) {
      // These tanks all come back, so squashing them again must not count twice.
      if (this.level.waves || this.active.length === 0) {
        for (const t of this.tanks)
          if (foe(t) && t.id <= this.waveEnd && !t.alive && this.tally[t.kind]) {
            if (!--this.tally[t.kind]!) delete this.tally[t.kind]
          }
      }
      if (this.mode === 'classic') {
        if (this.runStats) {
          this.runStats.active = false
          this.runStats.deaths++
          this.runStats.ended = this.lives === 1
          if (this.runStats.ended) this.runStats.outcome = 'gameover'
          this.save.records = saveRecord(this.save.records, this.runStats)
        }
        this.lives--
        this.record(this.stage, true)
        this.write()
      }
      if (this.mode === 'coop') {
        this.lives = 0
        if (this.coop) this.coop = { ...this.coop, over: true }
        this.write()
      }
      this.phase = this.lives ? 'hit' : 'over'
    } else if (!this.active.some(foe)) {
      this.phase = 'clear'
      const owned = available(this.save)
      if (this.mode === 'classic') {
        if (this.runStats) {
          this.runStats.active = false
          this.runStats.progress = Math.max(this.runStats.progress, this.stage + 1)
          this.runStats.complete = this.stage === levels.length - 1
          this.runStats.ended = this.runStats.complete
          if (this.runStats.complete) this.runStats.outcome = 'complete'
          this.save.records = saveRecord(this.save.records, this.runStats)
        }
        if (this.stage === 19) this.save.engineer = true
        if (this.stage === levels.length - 1) {
          this.phase = 'victory'
          this.save.won = true
          this.save.crown = true
          this.save.run = null
        } else {
          this.save.unlocked = Math.max(this.save.unlocked, this.stage + 2)
          if ((this.stage + 1) % 5 === 0 && this.lives < 5) {
            this.lives++
            this.bonus = true
          }
        }
        this.toppers = available(this.save).filter((i) => !owned.includes(i))
        if (this.phase === 'clear') this.record(this.stage + 1)
        this.write()
      }
      if (this.mode === 'coop') {
        if (this.stage === levels.length - 1) {
          this.phase = 'victory'
          this.coop = null
        } else {
          const stage = this.stage + 1
          this.coop = {
            stage,
            over: false,
            tally: { ...this.tally },
            checkpoint: stage % 5 === 0 ? { ...this.tally } : { ...this.coop?.checkpoint },
          }
        }
        this.write()
      }
    }
  }
}
