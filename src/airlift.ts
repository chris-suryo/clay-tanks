import { width, height, sin, cos } from './lens'
import { clamp } from './physics'
import { random } from './clay'
import type { View } from './view'
// The flight between two tables. A helicopter takes each tank from where it
// stands, carries it over the bench and sets it on its next starting place.
// Pictures only: the next mission is already loaded and waiting underneath.
export type Pose = { x: number; y: number; body: number; aim: number }
export type Rider = {
  paint: number
  topper?: string
  // Missing when this tank was lost. The helicopter brings a new one.
  from?: Pose
  to?: Pose
}
const art = Object.fromEntries(['heli', 'rotor', 'bench'].map((n) => [n, new Image()]))
export const loadFlight = () => {
  for (const [name, img] of Object.entries(art)) if (!img.src) img.src = './plates/' + name + '.webp'
}
export const flightReady = () => Object.values(art).every((img) => img.complete && img.naturalWidth > 0)
// Table units across the bench between two tables.
const gap = 22,
  next = width + gap,
  rope = 8.6,
  carry = 5.4
export const length = 5.75
const wait = 2
const ease = (a: number, b: number, t: number) => {
  const u = clamp((t - a) / (b - a), 0, 1)
  return u * u * u * (u * (6 * u - 15) + 10)
}
const mix = (a: number, b: number, k: number) => a + (b - a) * k
const turn = (a: number, b: number, k: number) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k
// Floor position on screen, in table units from the left edge of the first table.
const floor = (p: { x: number; y: number }) => ({ x: p.x - 15 + width / 2, y: (p.y - 8.5) * sin + height / 2 })
function planks() {
  const px = 24,
    c = document.createElement('canvas'),
    r = random(77)
  c.width = 40 * px
  c.height = 20 * px
  const g = c.getContext('2d')!
  for (let i = 0; i < 5; i++) {
    g.fillStyle = ['#a8693f', '#b27346', '#a2643b', '#ae6f43', '#a66740'][i]
    g.fillRect(0, i * 4 * px, c.width, 4 * px)
    for (let j = 0; j < 46; j++) {
      g.fillStyle = j % 2 ? '#7c482733' : '#d49a6633'
      const w = (2 + r() * 11) * px
      g.fillRect(r() * c.width - w / 2, (i * 4 + 0.2 + r() * 3.6) * px, w, (0.03 + r() * 0.06) * px)
    }
    g.fillStyle = '#6b3c2288'
    g.fillRect(0, i * 4 * px, c.width, 0.07 * px)
    g.fillRect((((i * 17) % 40) + 1) * px, i * 4 * px, 0.06 * px, 4 * px)
  }
  return c
}
export class Airlift {
  readonly canvas = document.createElement('canvas')
  private time = 0
  private clock = 0
  private to?: HTMLCanvasElement
  private wood = planks()
  private swing: { angle: number; speed: number; x?: number; v: number }[]
  constructor(
    private view: View,
    private from: HTMLCanvasElement,
    private riders: Rider[],
  ) {
    this.canvas.className = 'crossing'
    this.canvas.width = from.width
    this.canvas.height = from.height
    this.swing = riders.map(() => ({ angle: 0, speed: 0, v: 0 }))
    this.draw()
  }
  get landed() {
    return !!this.to
  }
  // The next table is loaded. Until then the helicopters hover.
  land(to: HTMLCanvasElement, spots: Pose[]) {
    this.to = to
    this.riders.forEach((r, i) => (r.to = spots[i]))
  }
  // Returns false once the flight is over.
  step(dt: number) {
    // Small steps keep the sling swinging the same way at any frame rate.
    for (let left = Math.min(dt, 0.1); left > 0; left -= 1 / 120) {
      const h = Math.min(left, 1 / 120)
      this.clock += h
      this.time = this.to ? this.time + h : Math.min(wait, this.time + h)
      this.riders.forEach((r, i) => {
        const s = this.swing[i],
          x = this.path(r, i).x,
          v = s.x === undefined ? 0 : (x - s.x) / h
        const push = (v - s.v) / h
        s.speed += (-9 * Math.sin(s.angle) - push * 0.046 - 1.5 * s.speed) * h
        s.angle = clamp(s.angle + s.speed * h, -0.6, 0.6)
        s.x = x
        s.v = v
      })
    }
    this.draw()
    return this.time < length
  }
  private path(r: Rider, i: number) {
    const t = this.time - i * 0.14,
      late = i * 0.05
    const go = ease(wait + 0.05, 4.2 + late, t),
      lift = r.from ? ease(1.3, 2.05, t) : 1,
      lower = ease(4.2, 4.8, t),
      // Flying in slows to a hover. Leaving starts from one.
      near = r.from ? 1 - (1 - clamp(t / 1.05, 0, 1)) ** 3 : 1,
      leave = ease(5, 6.1, t)
    const row = height / 2 + (this.riders.length > 1 ? (i ? 3.4 : -1.6) : 1.2)
    const a = r.from ? floor(r.from) : { x: -14, y: row },
      end = floor(r.to ?? { x: 2.5, y: 8.5 }),
      b = { x: end.x + next, y: end.y },
      k = go
    return {
      t,
      go,
      lift,
      lower,
      lines: r.from ? ease(0.85, 1.2, t) * (1 - ease(4.85, 5.1, t)) : 1 - ease(4.85, 5.1, t),
      x: mix(a.x, b.x, k),
      y: (1 - k) ** 2 * a.y + 2 * k * (1 - k) * row + k * k * b.y,
      high: carry * lift * (1 - lower),
      heliX: mix(a.x, b.x, k) - (1 - near) * 27 + leave * 34,
      heliHigh: carry * lift * (1 - lower) + rope + (1 - near) * 6 + leave * 9,
    }
  }
  private draw() {
    const c = this.canvas.getContext('2d')!,
      w = this.canvas.width,
      t = this.time
    const out = ease(0.05, 0.9, t) - ease(4.6, 5.6, t),
      zoom = 1 - 0.16 * out - 0.07 * Math.sin(Math.PI * ease(wait, 4.3, t)),
      p = (w / width) * zoom,
      eye = mix(width / 2, width / 2 + next, ease(wait + 0.08, 4.35, t)),
      X = (x: number) => w / 2 + (x - eye) * p,
      Y = (y: number) => this.canvas.height / 2 + (y - height / 2) * p
    for (let x = -40; x < next + width + 40; x += 40)
      for (const y of [-20, 0, 20]) if (X(x) < w && X(x + 40) > 0) c.drawImage(this.wood, X(x), Y(y), 40 * p + 1, 20 * p + 1)
    const table = (img: HTMLCanvasElement | undefined, x: number) => {
      if (!img || X(x) > w || X(x + width) < 0) return
      c.fillStyle = '#2b140a1c'
      for (let i = 1; i <= 6; i++) c.fillRect(X(x) - (i * 0.1 - 0.35) * p, Y(0) - (i * 0.1 - 0.5) * p, (width + i * 0.2) * p, (height + i * 0.2) * p)
      c.drawImage(img, X(x), Y(0), width * p, height * p)
    }
    table(this.from, 0)
    table(this.to, next)
    c.drawImage(art.bench, X(width), Y(height / 2 - gap / 2), gap * p, gap * p)
    const rides = this.riders.map((r, i) => ({ r, i, at: this.path(r, i) })).sort((a, b) => a.at.y - b.at.y)
    const blot = (x: number, y: number, rx: number, ry: number, alpha: number) => {
      if (alpha <= 0) return
      const g = c.createRadialGradient(0, 0, 0, 0, 0, 1)
      g.addColorStop(0, `rgba(36,16,8,${alpha})`)
      g.addColorStop(0.55, `rgba(36,16,8,${alpha * 0.55})`)
      g.addColorStop(1, 'rgba(36,16,8,0)')
      c.save()
      c.translate(X(x), Y(y))
      c.scale(rx * p, ry * p)
      c.fillStyle = g
      c.fillRect(-1, -1, 2, 2)
      c.restore()
    }
    // Everything in the air leaves a shadow, further off and softer with height.
    for (const { at } of rides) {
      blot(at.heliX + at.heliHigh * 0.2, at.y + at.heliHigh * 0.12, 3.4, 2.2, 0.3)
      if (at.high > 0.05) blot(at.x + at.high * 0.2, at.y + at.high * 0.12, 1.9, 1.35, 0.5)
    }
    for (const { at, r } of rides) {
      // Dust where the tracks leave the table and where they come down.
      for (const [start, on] of [[1.38, !!r.from], [4.72, true]] as const) {
        const k = (at.t - start) / 0.6
        if (!on || k <= 0 || k >= 1) continue
        const spread = 1 - (1 - k) ** 3
        for (let j = 0; j < 9; j++) {
          const a = j * 0.698 + 0.3
          this.view.sprite(c, 'extras', 6, X(at.x + Math.cos(a) * (0.9 + spread * 1.5)), Y(at.y + Math.sin(a) * (0.7 + spread)), p, (0.42 - 0.1 * (j % 3)) * Math.sin(Math.PI * Math.min(1, k * 1.15 + 0.1)) || 0)
        }
      }
    }
    for (const { r, i, at } of rides) {
      const s = this.swing[i],
        hang = at.lift * (1 - at.lower),
        sway = Math.sin(s.angle) * 5.2 * hang,
        x = at.x + sway,
        y = at.y - at.high * cos + Math.abs(s.angle) * 0.8 * hang
      const from = r.from ?? { body: 0, aim: 0 },
        to = r.to ?? from
      const face = ease(1.6, 2.6, at.t),
        settle = ease(3.5, 4.55, at.t)
      // It swings round to face the way it travels, then to face the enemy.
      const body = turn(turn(from.body, 0, face), to.body, settle) + s.angle * 0.35 * hang,
        aim = turn(turn(from.aim, 0, face), to.aim, settle) + s.angle * 0.35 * hang
      c.save()
      c.translate(X(x), Y(y))
      c.rotate(-s.angle * 0.5 * hang)
      this.view.tankAt(c, r.paint, 0, 0, p, body, aim, r.topper)
      c.restore()
      const tilt = clamp(s.v * 0.006, -0.05, 0.2) + Math.sin(this.clock * 2.1 + i) * 0.012,
        bob = Math.sin(this.clock * 3.3 + i * 2) * 0.09,
        hx = at.heliX,
        hy = at.y - at.heliHigh * cos + bob
      if (at.lines > 0) {
        // Four lines meet at the hook under the cabin.
        c.lineCap = 'round'
        for (const [style, thick] of [['#3a241a', 0.13], ['#e9c79a', 0.07]] as const) {
          c.strokeStyle = style
          c.lineWidth = thick * p
          c.beginPath()
          for (const [dx, dy] of [[-0.78, -0.95], [0.78, -0.95], [-0.78, 0.02], [0.78, 0.02]]) {
            c.moveTo(X(hx + 0.15), Y(hy + 0.75))
            c.lineTo(X(mix(hx + 0.15, x + dx, at.lines)), Y(mix(hy + 0.75, y + dy, at.lines)))
          }
          c.stroke()
        }
      }
      c.save()
      c.translate(X(hx), Y(hy))
      c.rotate(tilt)
      c.drawImage(art.heli, -4.55 * p, -2.5 * p, 8 * p, 5 * p)
      c.translate(0, -0.62 * p)
      c.scale(1, sin)
      // A turning rotor is a faint disc with a few blades caught in it.
      c.globalAlpha = 0.16
      c.fillStyle = '#fff1d6'
      c.beginPath()
      c.arc(0, 0, 3.05 * p, 0, Math.PI * 2)
      c.fill()
      for (const [lag, alpha] of [[0.34, 0.16], [0.17, 0.3], [0, 0.75]]) {
        c.save()
        c.rotate(this.clock * 21 - lag)
        c.globalAlpha = alpha
        c.drawImage(art.rotor, -3.2 * p, -3.2 * p, 6.4 * p, 6.4 * p)
        c.restore()
      }
      c.restore()
    }
  }
}
