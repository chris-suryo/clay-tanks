import { W, H } from './levels'
export type Point = { x: number; y: number }
export interface Wall extends Point {
  freight?: boolean
  round?: boolean
  rail?: {
    x: number
    y: number
    dx: number
    dy: number
    period: number
    time: number
    blocked?: number
  }
  w: number
  h: number
  soft: boolean
  gone: boolean
  pit?: boolean
}
export const R = 0.77,
  S = 0.16,
  EPS = 1e-7
export const clamp = (a: number, b: number, c: number) => Math.max(b, Math.min(a, c))
export const d = (a: Point, b: Point) => Math.hypot(b.x - a.x, b.y - a.y)
export const angle = (a: Point, b: Point) => Math.atan2(b.y - a.y, b.x - a.x)
export function turn(a: number, b: number, max: number, reverse = false) {
  let delta = Math.atan2(Math.sin(b - a), Math.cos(b - a))
  if (reverse && Math.abs(delta) > Math.PI / 2) delta -= Math.sign(delta) * Math.PI
  return a + clamp(delta, -max, max)
}
export function distWall(p: Point, w: Wall) {
  return Math.hypot(p.x - clamp(p.x, w.x, w.x + w.w), p.y - clamp(p.y, w.y, w.y + w.h))
}
// Slab sweep of a square pellet against the frame and expanded rectangles.
// Always start outside a solid. Zero-time contacts count only on entry.
// Combine coincident face hits so a corner uses a single bounce.
export function trace(
  p: Point,
  dx: number,
  dy: number,
  walls: Wall[],
  r = S,
  limit = Infinity,
  ground = false,
) {
  let t = limit,
    flipX = false,
    flipY = false,
    wall: Wall | undefined,
    normal: Point | undefined
  function contact(at: number, fx: boolean, fy: boolean, w?: Wall, n?: Point) {
    if (at < -EPS || at > t + EPS) return
    if (at < t - EPS) {
      flipX = flipY = false
      wall = undefined
      normal = undefined
    }
    t = Math.max(0, Math.min(t, at))
    flipX ||= fx
    flipY ||= fy
    if (!wall || w?.soft) {
      wall = w
      normal = n
    }
  }
  if (Math.abs(dx) > EPS) contact(((dx > 0 ? W - r : r) - p.x) / dx, true, false)
  if (Math.abs(dy) > EPS) contact(((dy > 0 ? H - r : r) - p.y) / dy, false, true)
  for (const w of walls) {
    if (w.gone || (w.pit && !ground)) continue
    if (w.round && !ground) {
      const x = p.x - w.x - w.w * 0.5,
        y = p.y - w.y - w.h * 0.5
      const radius = w.w * 0.57 + r
      const speed2 = dx * dx + dy * dy
      const along = x * dx + y * dy
      const disc = along * along - speed2 * (x * x + y * y - radius * radius)
      if (speed2 > EPS && disc > EPS && along < 0) {
        const at = (-along - Math.sqrt(disc)) / speed2
        contact(at, true, true, w, { x: (x + dx * at) / radius, y: (y + dy * at) / radius })
      }
      continue
    }
    const l = w.x - r - p.x,
      u = w.x + w.w + r - p.x,
      b = w.y - r - p.y,
      v = w.y + w.h + r - p.y
    let tx = -Infinity,
      xx = Infinity,
      ty = -Infinity,
      yy = Infinity
    if (Math.abs(dx) < EPS) {
      if (l >= -EPS || u <= EPS) continue
    } else if (dx > 0) {
      tx = l / dx
      xx = u / dx
    } else {
      tx = u / dx
      xx = l / dx
    }
    if (Math.abs(dy) < EPS) {
      if (b >= -EPS || v <= EPS) continue
    } else if (dy > 0) {
      ty = b / dy
      yy = v / dy
    } else {
      ty = v / dy
      yy = b / dy
    }
    const entry = Math.max(tx, ty)
    if (Math.min(xx, yy) > entry + EPS) contact(entry, tx >= ty - EPS, ty >= tx - EPS, w)
  }
  return { t, flipX, flipY, wall, normal, hit: flipX || flipY }
}
export function visible(a: Point, b: Point, walls: Wall[], r = S, ground = false) {
  return !trace(a, b.x - a.x, b.y - a.y, walls, r, 1, ground).hit
}
export function move(p: Point, x: number, y: number, walls: Wall[], others: Point[]) {
  p.x += x
  p.y += y
  // Small, fixed steps keep tank centers outside every wall.
  function separate(a: number, b: number, r: number) {
    let dx = p.x - a,
      dy = p.y - b,
      len = Math.hypot(dx, dy)
    if (len >= r || len === 0) return
    p.x += dx * (r / len - 1)
    p.y += dy * (r / len - 1)
  }
  for (let i = 0; i < 3; i++) {
    for (const other of others) if (other !== p) separate(other.x, other.y, 2 * R)
    for (const w of walls)
      if (!w.gone) separate(clamp(p.x, w.x, w.x + w.w), clamp(p.y, w.y, w.y + w.h), R)
    p.x = clamp(p.x, R, W - R)
    p.y = clamp(p.y, R, H - R)
  }
}
// Shared shortest-path field, rebuilt at low frequency for all chasers.
export class Routes {
  costs = new Int16Array(W * H * 4)
  readonly dirs = [1, -1, W * 2, -W * 2]
  cell(i: number) {
    return { x: (i % (W * 2)) * 0.5, y: Math.floor(i / (2 * W)) * 0.5 }
  }
  private layout: Wall[] = []
  private count = -1
  private clear = new Uint8Array(W * H * 4)
  build(player: Point, walls: Wall[]) {
    const costs = this.costs
    const count = walls.filter((w) => w.gone).length
    const rebuild = this.layout !== walls || this.count !== count
    this.layout = walls
    this.count = count
    let best = Infinity,
      seed = 0
    for (let i = 0; i < costs.length; i++) {
      const p = this.cell(i)
      if (rebuild)
        this.clear[i] =
          p.x < R ||
          p.x > W - R ||
          p.y < R ||
          p.y > H - R ||
          walls.some((w) => !w.freight && !w.gone && distWall(p, w) < R)
            ? 0
            : 1
      costs[i] = this.clear[i] ? 32767 : -1
      if (costs[i] >= 0 && d(p, player) < best) {
        best = d(p, player)
        seed = i
      }
    }
    const q = [seed]
    costs[seed] = 0
    for (let j = 0; j < q.length; j++)
      for (const dir of this.dirs) {
        const i = q[j] + dir
        if (costs[i] === 32767) {
          costs[i] = costs[q[j]] + 1
          q.push(i)
        }
      }
  }
  toward(p: Point, goal: Point, walls: Wall[]) {
    if (visible(p, goal, walls, R - 0.03, true)) return angle(p, goal)
    let best = Infinity,
      way = goal
    for (let i = 0; i < this.costs.length; i++) {
      if (this.costs[i] < 0) continue
      const pt = this.cell(i)
      if (Math.abs(pt.x - p.x) > 2 || Math.abs(pt.y - p.y) > 2) continue
      const len = d(p, pt),
        score = this.costs[i] * 0.5 + len * 0.92
      if (len > 0.24 && score < best && visible(p, pt, walls, R - 0.04, true)) {
        best = score
        way = pt
      }
    }
    return angle(p, way)
  }
}

// Split the available space at the bisector so opposing muzzles can't cross.
export function barrelReach(
  t: Point & { aim: number },
  tanks: readonly (Point & { alive: boolean })[],
  walls: Wall[],
) {
  const dx = Math.cos(t.aim),
    dy = Math.sin(t.aim)
  let reach = trace(t, dx, dy, walls, 0.19, 1.41).t
  for (const u of tanks) {
    if (!u.alive) continue
    const x = u.x - t.x,
      y = u.y - t.y,
      along = x * dx + y * dy
    if (along > 0)
      reach = Math.min(
        reach,
        (0.5 * (x * x + y * y) - 0.19 * Math.abs(x * dy - y * dx) - 0.035) / along,
      )
  }
  return clamp(reach, 0.55, 1.41)
}
