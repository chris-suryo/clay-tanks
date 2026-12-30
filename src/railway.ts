import { W, H } from './levels'
import { distWall, R, d, move, type Wall, type Point } from './physics'
// Sample by distance so couplers hold their spacing through the reverse curve.

type Line = NonNullable<import('./levels').Level['line']>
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
    if (line === 'junction') this.routes.push(route(line, -1))

    this.advance([], [], 0)
  }
  advance(tanks: Point[], walls: Wall[] = this.boxes, step = 1.5) {
    let next = this.pos + step
    if (next > 3200) {
      next = 560
      this.branch = (this.branch + 1) % this.routes.length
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
    for (const path of train.routes) {
      c.lineCap = 'round'
      for (let i = 600; i < 2500; i += 26) {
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
        for (let i = 600; i < 2500; i += 4) {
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
      slab(8.4, 6.45, 1.38, 1.12, '#322c24')
      c.save()
      c.translate(9.1, 7)
      c.rotate(train.branch ? -0.65 : 0.65)
      slab(-0.53, -0.09, 0.91, 0.18, '#ffcd64')
      c.fillStyle = '#ffcd64'
      c.beginPath()
      c.moveTo(0.56, 0)
      c.lineTo(0.1, -0.32)
      c.lineTo(0.1, 0.32)
      c.fill()
      c.restore()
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
        slab(-1.08, -0.79, 2.16, 1.18, '#63341d')
        for (let j = 0; j < 3; j++) {
          const y = -0.77 + j * 0.38
          slab(-1, y, 2, 0.36, ['#d16c40', '#f6ce89', '#64b9af', '#aa789b'][i - 1], 0.16)
          slab(-0.84, y + 0.05, 1.62, 0.06, '#ffffff45')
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
      }
      c.restore()
    })
  } else
    for (const [x, y] of [
      [-0.26, train.path.find((p) => p.x >= 0)!.y],
      ...train.routes.map((path) => [30.26, path.find((p) => p.x >= 30)!.y]),
    ]) {
      // A small wooden tunnel mouth frames the moving train at the table edge.
      slab(x - 0.84, y - 1.53, 1.68, 3.06, '#35251d', 0.22)
      slab(x - 0.73, y - 1.43, 1.46, 2.86, '#c78b54', 0.18)
      slab(x - 0.54, y - 1.12, 1.08, 2.24, '#342a24', 0.16)
      slab(x - 0.48, y - 1.03, 0.96, 2.06, '#171e1c', 0.14)
      slab(x - 0.78, y - 1.51, 1.56, 0.3, '#edc184', 0.08)
      for (const j of [-1, 1]) {
        slab(x + j * 0.6 - 0.08, y - 1.17, 0.16, 2.38, '#edc184', 0.06)
        for (const k of [-0.84, 0.84]) slab(x + j * 0.6 - 0.035, y + k, 0.07, 0.07, '#6a4931', 0.035)
      }
    }
  c.restore()
}
