import type { Game, Tank } from './game'
import { R, S, trace, visible, d, angle, clamp, type Point, type Routes } from './physics'
import { W, H } from './levels'

export const blank = () => ({ samples: 0, still: 0, edge: 0, left: 0, right: 0 })
export type Habits = ReturnType<typeof blank>
export function sanitized(input?: Habits) {
  const out = blank()
  for (const k of Object.keys(out) as (keyof Habits)[]) {
    const v = input?.[k]
    if (typeof v === 'number' && Number.isFinite(v)) out[k] = clamp(v, 0, 1e6)
  }
  return out
}
const ahead = (p: Point, a: number, l: number) => ({
  x: p.x + l * Math.cos(a),
  y: p.y + l * Math.sin(a),
})
// Players are the blue kind, whichever finish or seat they use.
export const foe = (t: { kind: string }) => t.kind !== 'blue'
// Validate each leg of an actual pellet trajectory. Reject occupied lanes and near returns.
export function safe(g: Game, t: Tank, a: number, bounces: number) {
  let origin: Point = t,
    dx = Math.cos(a),
    dy = Math.sin(a)
  for (let i = 0; i <= bounces; i++) {
    const h = trace(origin, dx, dy, g.walls)
    for (const m of g.mines) {
      const u = clamp((m.x - origin.x) * dx + (m.y - origin.y) * dy, 0, h.t)
      if (
        d(m, { x: origin.x + u * dx, y: origin.y + u * dy }) < 0.5 &&
        g.tanks.some((o) => o.alive && foe(o) && d(o, m) < 3)
      )
        return false
    }
    for (const ally of g.tanks) {
      if (!foe(ally) || !ally.alive || (!i && ally === t)) continue
      const x = ally.x - origin.x,
        y = ally.y - origin.y
      const along = clamp(x * dx + y * dy, 0, h.t)
      if (Math.hypot(x - along * dx, y - along * dy) < R + S + 0.09) return false
    }
    if (h.wall?.soft) break
    origin = { x: origin.x + dx * h.t, y: origin.y + dy * h.t }
    if (h.normal) {
      const dot = dx * h.normal.x + dy * h.normal.y
      dx -= 2 * dot * h.normal.x
      dy -= 2 * dot * h.normal.y
      origin.x += dx * 1e-6
      origin.y += dy * 1e-6
    } else {
      if (h.flipX) dx = -dx
      if (h.flipY) dy = -dy
    }
  }
  return true
}
export class Squad {
  last: Point
  seen = -1000
  velocity = { x: 0, y: 0 }
  focus: Point
  nextAttack = 0

  // The first player shares the game's habits and routes. Every other player has
  // their own, so enemies can hunt two tanks in different places.
  constructor(
    p: Point,
    public seat = 0,
    readonly ownHabits?: Habits,
    readonly ownRoutes?: Routes,
  ) {
    this.last = this.focus = { x: p.x, y: p.y }
  }
  private habits(g: Game) {
    return this.ownHabits ?? g.habits
  }
  private routes(g: Game) {
    return this.ownRoutes ?? g.routes
  }
  observe(g: Game) {
    const p = g.players[this.seat],
      h = this.habits(g)
    if (g.tanks.some((t) => foe(t) && t.alive && visible(t, p, g.walls))) {
      const recent = g.tick - this.seen === 24
      const vx = recent ? (p.x - this.last.x) * 5 : 0,
        vy = recent ? (p.y - this.last.y) * 5 : 0
      if (recent) {
        h.samples++
        if (Math.hypot(vx, vy) < 0.4) h.still++
        if (Math.min(p.x, p.y, W - p.x, H - p.y) < 2.6) h.edge++
        for (const s of g.shots)
          if (!g.byPlayer(s.owner) && d(p, s) < 6 && s.vx * (p.x - s.x) + s.vy * (p.y - s.y) > 0) {
            const side = s.vx * vy - s.vy * vx
            if (Math.abs(side) > 6) {
              if (side > 0) h.right++
              else h.left++
            }
            break
          }
      }
      this.velocity = { x: vx, y: vy }
      this.seen = g.tick
      this.last = { x: p.x, y: p.y }
    }
    this.focus =
      g.tick - this.seen < 300
        ? this.last
        : ([
            { x: 4, y: 10 },
            { x: 15, y: 8.5 },
            { x: 21, y: 3 },
            { x: 4, y: 3 },
            { x: 20, y: 11 },
          ][Math.floor((g.tick - 300) / 480) % 5] ?? this.last)
    this.routes(g).build(this.focus, g.walls)
  }
  aim(g: Game, t: Tank, speed: number) {
    const p = this.last,
      h = this.habits(g)
    if (g.tick - this.seen > 150) return
    const lead = t.kind === 'brown' ? 0 : Math.min(0.85, (d(p, t) / speed) * 0.52 + 0.16)
    const bias = ((h.right - h.left) / (10 + h.left + h.right)) * lead * 1.5
    const direct = angle(t, p)
    const end = {
      x: clamp(p.x + this.velocity.x * lead - Math.sin(direct) * bias, R, W - R),
      y: clamp(p.y + this.velocity.y * lead + Math.cos(direct) * bias, R, H - R),
    }
    if (visible(t, p, g.walls)) return angle(t, visible(t, end, g.walls) ? end : p)
    if (!['plum', 'coal', 'guard', 'oracle', 'king'].includes(t.kind)) return
    // Reflect the target across the frame or a solid internal face, then verify both legs.
    const xs = [S, W - S],
      ys = [S, H - S]
    for (const w of g.walls)
      if (!w.soft && !w.pit && !w.gone) {
        xs.push(w.x - S, w.x + w.w + S)
        ys.push(w.y - S, w.y + w.h + S)
      }
    for (const axis of ['x', 'y'] as const)
      for (const plane of axis === 'x' ? xs : ys) {
        if ((p[axis] - plane) * (t[axis] - plane) <= 0) continue
        const q = { ...p }
        q[axis] = 2 * plane - q[axis]
        const dx = q.x - t.x,
          dy = q.y - t.y,
          hit = trace(t, dx, dy, g.walls)
        const m = { x: t.x + dx * hit.t, y: t.y + dy * hit.t }
        if (
          hit.t >= 1 ||
          hit.wall?.soft ||
          Math.abs(m[axis] - plane) > 0.001 ||
          hit.flipX === hit.flipY ||
          hit.flipX !== (axis === 'x')
        )
          continue
        const a = angle(t, q)
        if (visible(m, p, g.walls) && safe(g, t, a, t.kind === 'plum' || t.kind === 'oracle' ? 2 : 1))
          return a
      }
  }
  escape(g: Game, t: Tank) {
    const away = angle(this.focus, t)
    for (const turn of [0, 0.78, -0.78, 1.57, -1.57, 2.35, -2.35]) {
      const a = away + turn,
        goal = ahead(t, a, 3.6)
      if (
        visible(t, goal, g.walls, R, true) &&
        g.active.every((o) => o === t || (d(o, t) > 3.2 && d(o, goal) > 2.3))
      )
        return a
    }
  }
  steer(g: Game, t: Tank) {
    const p = this.focus,
      direct = angle(t, p),
      range = d(t, p)
    const h = this.habits(g),
      press = h.still / (h.samples + 8),
      edge = h.edge / (h.samples + 8)
    const route = this.routes(g).toward(t, p, g.walls)
    const ally = g.tanks.find((o) => foe(o) && o.alive && o !== t && d(o, p) < range)
    const flank = ally && range < 9 && visible(t, p, g.walls, R, true)
    const ideal =
      t.kind === 'oracle'
        ? 10
        : t.kind === 'guard'
          ? t.id % 2
            ? 6
            : 3
          : t.kind === 'mint'
            ? 7
            : t.kind === 'gold'
              ? 4
              : 3
    let desired = route
    if (
      (t.kind === 'viper' && range < 8 && visible(t, p, g.walls, R, true)) ||
      (range < ideal && visible(t, p, g.walls, R, true)) ||
      flank
    )
      desired = direct + t.strafe * (range < ideal ? 1.95 : 0.68 + edge * 0.54 + press * 0.32)
    let best = -Infinity,
      result = desired
    for (const off of [0, 0.6, -0.6, 1.25, -1.25, 1.9, -1.9, Math.PI]) {
      const a = desired + off
      if (trace(t, Math.cos(a), Math.sin(a), g.walls, R, 0.52, true).hit) continue
      const q = ahead(t, a, 1.1)
      let score = 0.44 * Math.cos(t.heading - a) + 2 * Math.cos(off) + 0.65 * Math.cos(route - a)
      for (const other of g.tanks)
        if (foe(other) && other.alive && other !== t) score -= Math.max(0, 3 - d(q, other)) * 1.8
      for (const m of g.mines) score -= Math.max(0, 3.3 - d(q, m)) * 9
      for (const s of g.shots) {
        const dt = clamp(
          ((t.x - s.x) * s.vx + (t.y - s.y) * s.vy) / (s.vx * s.vx + s.vy * s.vy),
          0,
          0.68,
        )
        if (dt <= 0) continue
        const lateral = (s.vx * (q.y - s.y) - s.vy * (q.x - s.x)) / Math.hypot(s.vx, s.vy)
        const gap = Math.abs(lateral)
        score -= Math.max(0, 1.65 - gap) * (['mint', 'viper', 'guard', 'king'].includes(t.kind) ? 9 : 4)
      }
      if (score > best) {
        best = score
        result = a
      }
    }
    return result
  }
}
