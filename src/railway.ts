import { W, H } from './levels'
import { distWall, R, d, move, type Wall, type Point } from './physics'
// Sample by distance so couplers hold their spacing through the reverse curve.

type Line = NonNullable<import('./levels').Level['line']>
export const junctionSwitch = { x: 3.4, y: 6.6, radius: 0.55 }
function route(line: Line, branch = 1) {
  const ease = (u: number) => (1 - Math.cos(Math.PI * Math.max(0, Math.min(1, u)))) / 2
  function height(x: number) {
    switch (line) {
      case 'trestle':
        return 8.5 + 1.4 * Math.sin(((x - 13) * Math.PI) / 14)
      case 'yard':
        return 12 - 7 * ease((x - 7) / 17)
      case 'junction':
        return 8.5 + branch * 4.9 * ease((x - 8) / 14)
      case 'terminal':
        return 11.8 - 8.2 * ease((x < 15 ? x : 30 - x) / 15)
      default:
        return 5 + 4.7 * ease((x - 7) / 16)
    }
  }
  const path = []
  let x = -15,
    sy = 5
  for (let i = 0; i < 3400; i++) {
    const a =
      line === 'siding'
        ? 0.56 * Math.sin(Math.PI * Math.max(0, Math.min(1, (x - 7) / 16))) ** 2
        : Math.atan((height(x + 0.01) - height(x - 0.01)) / 0.02)
    path.push({ x, y: line === 'siding' ? sy : height(x), a })
    sy += 0.02 * Math.sin(a)
    x += 0.02 * Math.cos(a)
  }
  return path
}
export class Freight {
  pos = 950
  routes: ReturnType<typeof route>[]
  branch = 0
  queuedBranch?: number
  get routeChoice() {
    return this.pos <= 1120 ? this.branch : (this.queuedBranch ?? (this.branch + 1) % this.routes.length)
  }
  switchRoute() {
    if (this.line !== 'junction') return
    // Include the leading collision box: all train samples must still be on
    // the shared straight when switching the approaching train.
    if (this.pos <= 1120) this.branch = 1 - this.branch
    else this.queuedBranch = 1 - this.routeChoice
  }
  get path() {
    return this.routes[this.branch]
  }
  cars: ReturnType<typeof route> = []
  boxes: Wall[] = Array.from({ length: 10 }, () => ({
    freight: true,
    x: 0,
    y: 0,
    w: 1.32,
    h: 1.32,
    gone: false,
    soft: false,
  }))
  constructor(public line: Line = 'siding') {
    this.routes = [route(line)]
    if (line === 'junction') {
      this.routes.push(route(line, -1))
    }

    this.advance([], [], 0)
  }
  advance(tanks: Point[], walls: Wall[] = this.boxes, step = 1.5) {
    let next = this.pos + step
    if (next > 3200) {
      next = 560
      this.branch = this.queuedBranch ?? (this.branch + 1) % this.routes.length
      this.queuedBranch = undefined
    }
    const path = this.path
    const sample = (n: number) => {
      const p = path[Math.floor(n)],
        q = path[Math.ceil(n)]
      return { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2, a: p.a }
    }
    const centers = this.boxes.map((_, i) =>
      sample(next - 132 * Math.floor(i / 2) + (i % 2 ? -29 : 29)),
    )
    this.pos = next
    centers.forEach(({ x, y }, i) => {
      this.boxes[i].x = x - 0.66
      this.boxes[i].y = y - 0.66
    })
    this.cars = Array.from({ length: 5 }, (_, i) => sample(next - 132 * i))
    // The nose deflects vehicles toward the nearer shoulder before they
    // can be carried into the portal. Side contact slides along the car.
    for (const t of tanks) {
      if (!this.boxes.some((b) => distWall(t, b) < R)) continue
      const nose = this.cars[0]
      const side = t.y < nose.y ? -1 : 1
      const front = t.x > nose.x + 0.6
      const free = (p: Point) =>
        p.x >= R &&
        p.x <= W - R &&
        p.y >= R &&
        p.y <= H - R &&
        walls.every((w) => w.gone || distWall(p, w) >= R - 1e-8) &&
        tanks.every((o) => o === t || d(o, p) >= 2 * R - 1e-8)
      const candidate = { x: t.x, y: t.y }
      move(
        candidate,
        0,
        front ? side * 0.055 : 0,
        walls,
        tanks.filter((o) => o !== t),
      )
      if (free(candidate)) {
        Object.assign(t, candidate)
        continue
      }
      // At a pinch point, resolve to the closest open space, checking
      // terrain and other vehicles as well as the full train.
      search: for (let radius = 0.05; radius < 36; radius += 0.1) {
        for (let j = 0; j < 24; j++) {
          const angle = (j * Math.PI) / 12
          const p = { x: t.x + Math.sin(angle) * radius, y: t.y + side * Math.cos(angle) * radius }
          if (free(p)) {
            Object.assign(t, p)
            break search
          }
        }
      }
    }
  }
  // True while a car is standing over this point.
  covers({ x, y }: Point) {
    return this.cars.some((car) => {
      const dx = x - car.x,
        dy = y - car.y,
        c = Math.cos(car.a),
        s = Math.sin(car.a)
      return Math.abs(dx * c + dy * s) < 1.25 && Math.abs(dy * c - dx * s) < 0.78
    })
  }
}
export function railway(
  c: CanvasRenderingContext2D,
  train: Freight,
  portals: boolean | 'floor' = false,
) {
  const slab = (x: number, y: number, w: number, h: number, color: string, r = 0.07) => {
    c.fillStyle = color
    c.beginPath()
    c.roundRect(x, y, w, h, r)
    c.fill()
  }
  c.save()
  if (portals === 'floor') {
    if (train.line === 'trestle') {
      for (const y of [3, 10.5]) {
        slab(11.85, y, 3.3, 3.5, '#613b29')
        for (let i = 0; i < 8; i++) {
          slab(11.9 + i * 0.4, y, 0.37, 3.5, i % 2 ? '#cc9358' : '#d7a266')
          for (const dy of [0.2, 3.3]) slab(12.04 + i * 0.4, y + dy, 0.09, 0.09, '#66432d')
        }
      }
    }
    for (const [routeIndex, path] of train.routes.entries()) {
      // The branches share the approach. Draw that section once, then let the
      // second set of rails grow out of the first without stacked sleepers.
      const separation = (i: number) => Math.hypot(path[i].x - train.routes[0][i].x, path[i].y - train.routes[0][i].y)
      const split = routeIndex ? Math.max(600, path.findIndex((_, i) => i >= 600 && separation(i) > 0.16) - 6) : 600
      c.lineCap = 'round'
      for (let i = 600; i < 2500; i += 26) {
        if (routeIndex && separation(i) < 1.5) continue
        const { x, y, a } = path[i]
        c.save()
        c.translate(x, y)
        c.rotate(a)
        slab(-0.11, -0.68, 0.24, 1.44, '#21100960')
        slab(-0.12, -0.72, 0.22, 1.4, i % 3 ? '#975738' : '#804630')
        c.restore()
      }
      for (const side of [-0.43, 0.43]) {
        c.beginPath()
        for (let i = split; i < 2500; i += 4) {
          const { x, y, a } = path[i]
          c.lineTo(x - side * Math.sin(a), y + side * Math.cos(a))
        }
        for (const [color, width] of [
          ['#37271d', 0.17],
          ['#ad8551', 0.115],
          ['#ffe3a4', 0.045],
        ] as const) {
          c.strokeStyle = color
          c.lineWidth = width
          c.stroke()
        }
      }
    }
  } else if (!portals) {
    if (train.routes.length > 1) {
      const { x, y } = junctionSwitch
      slab(x - 0.7, y - 0.55, 1.4, 1.1, '#322c24', 0.2)
      slab(x - 0.57, y - 0.44, 1.14, 0.88, '#dca251', 0.18)
      slab(x - 0.45, y - 0.33, 0.9, 0.66, '#263e39', 0.13)
      c.save()
      c.translate(x, y)
      c.rotate(train.routeChoice ? -0.65 : 0.65)
      slab(-0.35, -0.06, 0.58, 0.12, '#fff2bc')
      c.fillStyle = '#fff2bc'
      c.beginPath()
      c.moveTo(0.43, 0)
      c.lineTo(0.15, -0.22)
      c.lineTo(0.15, 0.22)
      c.fill()
      c.restore()
      c.font = '800 0.42px Outfit, sans-serif'
      c.textAlign = 'center'
      c.lineJoin = 'round'
      c.lineWidth = 0.14
      c.strokeStyle = '#201a16'
      c.fillStyle = '#fff2bc'
      const label = train.pos <= 1120 ? 'TRAIN' : 'NEXT'
      c.strokeText(label, x, y - 0.68)
      c.fillText(label, x, y - 0.68)
    }
    train.cars.forEach(({ x, y, a }, i) => {
      c.save()
      c.translate(x, y)
      c.rotate(a)
      slab(-1.43, -0.58, 2.86, 1.55, '#100b0b60', 0.23)
      slab(-1.32, -0.54, 2.64, 1.08, '#332426')
      for (const j of [-1, 1])
        for (const k of [-1, 1]) slab(j * 0.75 - 0.24, k * 0.66 - 0.14, 0.48, 0.28, '#30232a')
      const body = i ? '#914524' : '#1a3537'
      slab(-1.21, -0.74, 2.42, 1.47, body, 0.16)
      slab(-1.21, -0.91, 2.42, 1.42, i ? '#da8b44' : '#377169', 0.16)
      if (i) {
        // A different handmade load in each wagon: logs, clay, a wrapped
        // parcel and little pots. Every load stays inside the car footprint.
        slab(-1.08, -0.79, 2.16, 1.18, '#633e30')
        if (i === 1) {
          for (let j = 0; j < 3; j++) {
            const y = -0.75 + j * 0.36
            slab(-1, y, 2, 0.32, ['#c47c50', '#e0a471', '#a85e42'][j], 0.16)
            slab(-0.84, y + 0.055, 1.62, 0.035, '#ffe1a455')
          }
        } else if (i === 2) {
          for (const [x, y, color] of [[-0.95,-0.72,'#d65f3b'],[-0.05,-0.67,'#e1a16c'],[-0.78,-0.16,'#bd6c49'],[0.14,-0.15,'#ebbd80']] as const)
            slab(x, y, 0.82, 0.47, color, 0.18)
        } else if (i === 3) {
          slab(-0.92, -0.7, 1.84, 0.95, '#d3b98b', 0.16)
          slab(-0.13, -0.7, 0.16, 0.95, '#8c6848')
          slab(-0.92, -0.28, 1.84, 0.13, '#8c6848')
          slab(-0.74, -0.58, 0.4, 0.25, '#eee1bf', 0.04)
        } else {
          for (const x of [-0.73, 0, 0.73]) {
            slab(x - 0.27, -0.66, 0.54, 0.73, '#7ea6a1', 0.22)
            slab(x - 0.2, -0.66, 0.4, 0.19, '#d5b77d', 0.09)
            slab(x - 0.13, -0.61, 0.26, 0.08, '#527a77', 0.04)
          }
        }
        for (const x of [-0.72, 0.62]) slab(x, -0.85, 0.1, 1.31, '#6b482b')
      } else {
        slab(-0.25, -0.77, 1.4, 0.99, '#233137', 0.22)
        for (const x of [0.04, 0.91]) slab(x, -0.77, 0.12, 0.99, '#f8bb52')
        slab(-1.18, -1, 1.1, 1.46, '#842f1c', 0.16)
        slab(-1.18, -1.12, 1.1, 1.42, '#df502d', 0.16)
        slab(0.3, -0.66, 0.56, 0.56, '#121c21', 0.28)
        slab(0.38, -0.58, 0.4, 0.4, '#526367', 0.2)
        slab(1.12, -0.51, 0.22, 0.37, '#ffe98e')
        const puff = (train.pos % 145) / 145
        c.globalAlpha = 0.32 * (1 - puff)
        c.fillStyle = '#f7e4c6'
        c.beginPath()
        c.ellipse(0.56 - puff * 0.45, -0.64 - puff * 0.48, 0.13 + puff * 0.12, 0.10 + puff * 0.09, 0, 0, Math.PI * 2)
        c.fill()
        c.globalAlpha = 1
      }
      c.restore()
    })
  } else
    for (const [x, y] of [
      [-0.26, train.path.find((p) => p.x >= 0)!.y],
      ...train.routes.map((path) => [30.26, path.find((p) => p.x >= 30)!.y]),
    ]) {
      // Rounded clay arch, raised rim and a recessed opening. The aperture
      // remains the same size and location as the underlying railway.
      c.save()
      c.translate(x, y)
      c.shadowColor = '#20110d88'
      c.shadowBlur = 0.22
      c.shadowOffsetY = 0.19
      slab(-0.88, -1.55, 1.76, 3.12, '#72422d', 0.33)
      c.shadowColor = 'transparent'
      slab(-0.8, -1.53, 1.6, 2.94, '#ce9a68', 0.29)
      slab(-0.66, -1.35, 1.32, 2.55, '#e9c08a', 0.28)
      slab(-0.52, -1.09, 1.04, 2.08, '#56372a', 0.26)
      slab(-0.43, -0.97, 0.86, 1.83, '#252422', 0.23)
      slab(-0.68, -1.44, 1.36, 0.17, '#f0cf9e', 0.08)
      for (const j of [-1, 1]) {
        slab(j * 0.65 - 0.055, -1.11, 0.11, 2.28, '#f3d2a0', 0.04)
        for (const k of [-0.8, 0, 0.8]) slab(j * 0.65 - 0.025, k, 0.05, 0.18, '#986948', 0.025)
      }
      c.restore()
    }
  c.restore()
}
