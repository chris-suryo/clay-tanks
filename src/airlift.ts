import { width, height, sin, cos } from './lens'
import { clamp } from './physics'
import type { View } from './view'
// The flight between two parts of the workshop, in three shots: off the old
// table from above, past the benches from the side, and down onto the new one.
// Pictures only: the next mission is already loaded and waiting underneath.
export type Pose = { x: number; y: number; body: number; aim: number }
export type Rider = {
  paint: number
  topper?: string
  // Missing when this tank was lost. The helicopter brings a new one.
  from?: Pose
  to?: Pose
}
export const areas = ['Cutting mat', 'Ceramics bench', 'Drafting table', 'Model railway', 'The Kiln']
const art = new Map<string, HTMLImageElement>()
const needed = (area: number) => [
  'heli', 'rotor', 'riders', 'near',
  ...['desk', 'wall', 'bench'].flatMap((name) => [name + area, name + (area + 1)]),
]
export const loadFlight = (area: number) => {
  if (area < 4)
    for (const name of needed(area))
      if (!art.has(name)) {
        const img = new Image()
        img.src = './plates/' + name + '.webp'
        art.set(name, img)
      }
}
export const flightReady = (area: number) =>
  needed(area).every((name) => art.get(name)?.complete && art.get(name)!.naturalWidth > 0)
// Seconds: when each shot ends, and where it hovers while the table loads.
const wait = 2.05,
  away = 2.95,
  arrive = 5.4
export const length = 7.9
const rope = 8.6,
  carry = 5.4,
  wide = 26
const ease = (a: number, b: number, t: number) => {
  const u = clamp((t - a) / (b - a), 0, 1)
  return u * u * u * (u * (6 * u - 15) + 10)
}
const mix = (a: number, b: number, k: number) => a + (b - a) * k
const turn = (a: number, b: number, k: number) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k
// Floor position on screen, in table units from the left edge of the table.
const floor = (p: { x: number; y: number }) => ({ x: p.x - 15 + width / 2, y: (p.y - 8.5) * sin + height / 2 })
type Swing = { angle: number; speed: number; x?: number; v?: number }
export class Airlift {
  readonly canvas = document.createElement('canvas')
  private time = 0
  private clock = 0
  private shot = 0
  private to?: HTMLCanvasElement
  private swing: Swing[]
  constructor(
    private view: View,
    private from: HTMLCanvasElement,
    private area: number,
    private riders: Rider[],
  ) {
    this.canvas.className = 'crossing'
    this.canvas.width = from.width
    this.canvas.height = from.height
    this.canvas.setAttribute('role', 'img')
    this.canvas.setAttribute('aria-label', areas[area + 1])
    this.swing = riders.map(() => ({ angle: 0, speed: 0 }))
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
      const shot = this.time < away ? 0 : this.time < arrive ? 1 : 2
      if (shot !== this.shot) {
        this.shot = shot
        // Each shot picks the sling up mid-swing, trailing the helicopter.
        for (const s of this.swing) Object.assign(s, { angle: shot === 1 ? -0.2 : -0.14, speed: 0.25, x: undefined, v: undefined })
      }
      this.riders.forEach((r, i) => {
        const s = this.swing[i],
          x = shot === 1 ? 0 : this.path(r, i, shot).x,
          v = s.x === undefined ? undefined : (x - s.x) / h,
          push = v === undefined || s.v === undefined ? 0 : (v - s.v) / h
        s.speed += (-9 * Math.sin(s.angle) - push * 0.04 - (shot === 1 ? 0.5 : 1.5) * s.speed) * h
        s.angle = clamp(s.angle + s.speed * h, -0.5, 0.5)
        s.x = x
        s.v = v
      })
    }
    this.draw()
    return this.time < length
  }
  private path(r: Rider, i: number, shot: number) {
    if (!shot) {
      const t = this.time - i * 0.14,
        a = floor(r.from ?? { x: -30, y: 8.5 }),
        near = 1 - (1 - clamp(t / 1.05, 0, 1)) ** 3,
        lift = ease(1.3, 2.05, t),
        go = clamp((t - wait) / (away - wait), 0, 1) ** 2.3,
        high = carry * lift + go * 1.5
      return {
        t,
        x: a.x + go * 42,
        y: a.y,
        high,
        lines: ease(0.85, 1.2, t),
        heliX: a.x + go * 42 - (1 - near) * 27,
        heliHigh: high + rope + (1 - near) * 6,
        tilt: (1 - near) * 0.16 + Math.min(go * 1.4, 0.24),
      }
    }
    const t = this.time - arrive - i * 0.14,
      end = floor(r.to ?? { x: 2.5, y: 8.5 }),
      near = 1 - (1 - clamp((t + 0.14) / 1.25, 0, 1)) ** 2.6,
      lower = ease(1.02, 1.62, t),
      leave = ease(1.8, 2.85, t),
      high = carry * (1 - lower) + (1 - near) * 1.5,
      x = end.x - (1 - near) * 44
    return {
      t,
      x,
      y: end.y,
      high,
      lines: 1 - ease(1.66, 1.9, t),
      heliX: x + leave * 36,
      heliHigh: high + rope + leave * 9,
      tilt: (1 - near) * 0.2 - ease(0.35, 0.8, t) * (1 - ease(0.8, 1.3, t)) * 0.07 + leave * 0.16,
    }
  }
  private draw() {
    const c = this.canvas.getContext('2d')!
    c.imageSmoothingQuality = 'high'
    // A short dissolve joins the shots. Both keep moving left to right.
    const t = this.time,
      fade = 0.16
    this.shoot(c, t < away ? 0 : t < arrive ? 1 : 2)
    for (const [cut, shot] of [[away, 0], [arrive, 1]]) {
      const k = (t - cut) / fade
      if (k < 0 || k >= 1) continue
      const old = (this.ghost ??= document.createElement('canvas'))
      if (old.width !== this.canvas.width) Object.assign(old, { width: this.canvas.width, height: this.canvas.height })
      this.shoot(old.getContext('2d')!, shot)
      c.globalAlpha = 1 - k
      c.drawImage(old, 0, 0)
      c.globalAlpha = 1
    }
  }
  private ghost?: HTMLCanvasElement
  private shoot(c: CanvasRenderingContext2D, shot: number) {
    if (shot === 1) this.aside(c)
    else this.above(c, shot)
  }
  private above(c: CanvasRenderingContext2D, shot: number) {
    const w = this.canvas.width,
      h = this.canvas.height,
      t = this.time,
      out = shot ? 1 - ease(arrive + 1.35, length - 0.1, t) : ease(0.05, 0.95, t),
      zoom = 1 - 0.19 * out,
      p = (w / width) * zoom,
      eye = width / 2 + (shot ? -6 * (1 - ease(arrive - 0.2, arrive + 1.5, t)) : 7 * ease(wait - 0.1, away + 0.3, t)),
      X = (x: number) => w / 2 + (x - eye) * p,
      Y = (y: number) => h / 2 + (y - height / 2) * p,
      desk = art.get('desk' + (this.area + (shot ? 1 : 0)))!,
      table = shot ? this.to : this.from
    c.drawImage(desk, X(width / 2 - 42), Y(height / 2 - 15), 84 * p, 30 * p)
    c.fillStyle = '#1c0d061f'
    for (let i = 1; i <= 7; i++) {
      const d = i * 0.13
      c.fillRect(X(0) - (d - 0.42) * p, Y(0) - (d - 0.6) * p, (width + d * 2) * p, (height + d * 2) * p)
    }
    if (table) c.drawImage(table, X(0), Y(0), width * p, height * p)
    const rides = this.riders
      .map((r, i) => ({ r, i, at: this.path(r, i, shot) }))
      .filter(({ r }) => shot || r.from)
      .sort((a, b) => a.at.y - b.at.y)
    const blot = (x: number, y: number, rx: number, ry: number, alpha: number) => {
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
    // Everything in the air leaves a shadow, further off with height.
    for (const { at } of rides) {
      blot(at.heliX + at.heliHigh * 0.2, at.y + at.heliHigh * 0.12, 3.4, 2.2, 0.32)
      if (at.high > 0.05) blot(at.x + at.high * 0.2, at.y + at.high * 0.12, 1.9, 1.35, 0.5)
      // Dust where the tracks leave the table and where they come down.
      const k = (at.t - (shot ? 1.54 : 1.38)) / 0.6
      if (k <= 0 || k >= 1) continue
      const spread = 1 - (1 - k) ** 3
      for (let j = 0; j < 9; j++) {
        const a = j * 0.698 + 0.3
        this.view.sprite(c, 'extras', 6, X(at.x + Math.cos(a) * (0.9 + spread * 1.5)), Y(at.y + Math.sin(a) * (0.7 + spread)), p, (0.42 - 0.1 * (j % 3)) * Math.sin(Math.PI * Math.min(1, k * 1.15 + 0.1)))
      }
    }
    for (const { r, i, at } of rides) {
      const s = this.swing[i],
        hang = clamp(at.high / carry, 0, 1),
        x = at.x + Math.sin(s.angle) * 5.2 * hang,
        y = at.y - at.high * cos + Math.abs(s.angle) * 0.8 * hang,
        // It swings round to face the way it travels, then to face the enemy.
        pose = (shot ? r.to : r.from) ?? { body: 0, aim: 0 },
        k = shot ? 1 - ease(0.5, 1.45, at.t) : ease(1.6, 2.6, at.t),
        twist = s.angle * 0.35 * hang
      c.save()
      c.translate(X(x), Y(y))
      c.rotate(-s.angle * 0.5 * hang)
      this.view.tankAt(c, r.paint, 0, 0, p, turn(pose.body, 0, k) + twist, turn(pose.aim, 0, k) + twist, r.topper)
      c.restore()
      const hx = at.heliX,
        hy = at.y - at.heliHigh * cos + Math.sin(this.clock * 3.3 + i * 2) * 0.09
      if (at.lines > 0)
        this.ropes(c, p, [X(hx + 0.15), Y(hy + 0.75)], [[-0.78, -0.95], [0.78, -0.95], [-0.78, 0.02], [0.78, 0.02]].map(([a, b]) => [X(mix(hx + 0.15, x + a, at.lines)), Y(mix(hy + 0.75, y + b, at.lines))]))
      c.save()
      c.translate(X(hx), Y(hy))
      c.rotate(at.tilt + Math.sin(this.clock * 2.1 + i) * 0.012)
      c.drawImage(art.get('heli')!, -4.55 * p, -2.5 * p, 8 * p, 5 * p)
      c.translate(0, -0.62 * p)
      this.rotor(c, p, sin)
      c.restore()
    }
  }
  private aside(c: CanvasRenderingContext2D) {
    const w = this.canvas.width,
      h = this.canvas.height,
      t = this.time,
      u = (t - away) / (arrive - away),
      // Steady travel, with a little push in.
      p = (w / wide) * (1.02 + 0.03 * ease(0, 1, u)),
      low = h / 2 + 3.5 * p,
      n = this.area,
      layer = (name: string, x: number, y: number, a: number, b: number) => {
        const left = w / 2 + x * p
        if (left < w && left + a * p > 0) c.drawImage(art.get(name)!, left, low - (y + b) * p, a * p + 1, b * p)
      },
      far = mix(3, 17, u),
      eye = mix(4, 27.5, u)
    for (const k of [0, 1]) layer('wall' + (n + k), k * 20 - 10 - far, -4.1, 20, 15.2)
    for (const k of [0, 1]) layer('bench' + (n + k), k * 31.5 - 14.5 - eye, -3.9, 29, 9)
    const rides = this.riders.length
    // The partner flies a little further back.
    for (let i = rides - 1; i >= 0; i--) {
      const r = this.riders[i],
        s = this.swing[i],
        size = i ? 0.84 : 1,
        q = p * size,
        x = w / 2 + (mix(-2.6, 2.2, u) + (rides > 1 ? (i ? -6.4 : 2.6) : 0)) * p,
        y = low - (7.9 + (i ? 0.7 : 0) + Math.sin(this.clock * 3.1 + i * 2) * 0.13) * p,
        sway = Math.sin(s.angle) * 3.4,
        tx = x + (0.15 + sway) * q,
        ty = y + (4.35 - Math.abs(s.angle) * 0.9) * q,
        cell = (b: number, a: number, dx: number, dy: number, dw: number) => {
          const px = art.get('riders')!.naturalHeight / 5.2
          c.drawImage(art.get('riders')!, b * px, 0, a * px, 5.2 * px, dx, dy, dw, (dw * 5.2) / a)
        }
      // A shadow crosses the wall behind.
      c.save()
      c.globalAlpha = 0.17
      c.fillStyle = '#1c0d06'
      c.filter = `blur(${0.35 * q}px)`
      c.beginPath()
      c.ellipse(x + 2.4 * q, y + 2.2 * q, 2.3 * q, 1.2 * q, 0, 0, 7)
      c.ellipse(tx + 2.4 * q, ty + 1.6 * q, 1.2 * q, 0.9 * q, 0, 0, 7)
      c.fill()
      c.restore()
      c.save()
      c.translate(tx, ty)
      c.rotate(-s.angle * 0.55)
      cell(8 + 3.6 * r.paint, 3.6, -1.8 * q, -3.6 * q, 3.6 * q)
      const hat = r.topper && this.view.loaded(r.topper)
      if (hat) c.drawImage(hat, -0.62 * q, -2.55 * q, 1.24 * q, 1.24 * q)
      c.restore()
      const ends = [[-0.85, -1], [0.85, -1], [-0.5, -1.16], [0.95, -1.16]].map(([a, b]) => {
        const k = -s.angle * 0.55
        return [tx + (a * Math.cos(k) - b * Math.sin(k)) * q, ty + (a * Math.sin(k) + b * Math.cos(k)) * q]
      })
      this.ropes(c, q, [x + 0.15 * q, y + 0.5 * q], ends)
      c.save()
      c.translate(x, y)
      c.rotate(0.07 + Math.sin(this.clock * 2.1 + i) * 0.015)
      cell(0, 8, -4.6 * q, -2.5 * q, 8 * q)
      c.translate(0, -1.62 * q)
      this.rotor(c, q, 0.17)
      c.restore()
    }
    // Something on a nearer shelf slips past the camera.
    layer('near', (15.75 - eye) * 2.3 - 7.5, -8.6, 15, 15)
    const g = c.createRadialGradient(w / 2, h * 0.48, h * 0.5, w / 2, h * 0.5, h * 1.12)
    g.addColorStop(0, 'rgba(30,12,4,0)')
    g.addColorStop(1, 'rgba(30,12,4,.5)')
    c.fillStyle = g
    c.fillRect(0, 0, w, h)
  }
  // Four lines meet at the hook under the cabin.
  private ropes(c: CanvasRenderingContext2D, p: number, hook: number[], ends: number[][]) {
    c.lineCap = 'round'
    for (const [style, thick] of [['#3a241a', 0.13], ['#e9c79a', 0.07]] as const) {
      c.strokeStyle = style
      c.lineWidth = thick * p
      c.beginPath()
      for (const [x, y] of ends) {
        c.moveTo(hook[0], hook[1])
        c.lineTo(x, y)
      }
      c.stroke()
    }
  }
  // A turning rotor is a faint disc with a few blades caught in it.
  private rotor(c: CanvasRenderingContext2D, p: number, flat: number) {
    c.scale(1, flat)
    c.globalAlpha = 0.16
    c.fillStyle = '#fff1d6'
    c.beginPath()
    c.arc(0, 0, 3.05 * p, 0, Math.PI * 2)
    c.fill()
    for (const [lag, alpha] of [[0.34, 0.16], [0.17, 0.3], [0, 0.75]]) {
      c.save()
      c.rotate(this.clock * 21 - lag)
      c.globalAlpha = alpha
      c.drawImage(art.get('rotor')!, -3.2 * p, -3.2 * p, 6.4 * p, 6.4 * p)
      c.restore()
    }
    c.globalAlpha = 1
  }
}
