import { distWall, R, type Wall, type Point } from './physics'
// Sample by distance so couplers hold their spacing through the reverse curve.
const path = [{ x: -15, y: 5, a: 0 }]
for (let i = 1; i < 3200; i++) {
  const p = path[i - 1],
    a = 0.56 * Math.sin(Math.PI * Math.max(0, Math.min(1, (p.x - 7) / 16))) ** 2
  path.push({ x: p.x + 0.02 * Math.cos(a), y: p.y + 0.02 * Math.sin(a), a })
}
export class Freight {
  pos = 950
  direction = 1
  held = 0
  cars = [0, 1, 2, 3].map(() => path[0])
  boxes: Wall[] = Array.from({ length: 8 }, () => ({
    x: 0,
    y: 0,
    w: 1.32,
    h: 1.32,
    gone: false,
    soft: false,
  }))
  constructor() {
    this.advance([], 0)
  }
  advance(tanks: Point[], step = 2) {
    let next = this.pos + step * this.direction
    if (next > 3000) next = 500
    if (next < 500) next = 3000
    const centers = this.boxes.map((_, i) => path[next - 132 * Math.floor(i / 2) + (i % 2 ? -29 : 29)])
    if (
      centers.some(({ x, y }) =>
        tanks.some((t) => distWall(t, { ...this.boxes[0], x: x - 0.66, y: y - 0.66 }) <= R + 0.01),
      )
    ) {
      if (++this.held >= 120) {
        this.direction *= -1
        this.held = 0
      }
      return
    }
    this.held = 0
    this.pos = next
    centers.forEach(({ x, y }, i) => {
      this.boxes[i].x = x - 0.66
      this.boxes[i].y = y - 0.66
    })
    this.cars = this.cars.map((_, i) => path[next - 132 * i])
  }
}
export function railway(c: CanvasRenderingContext2D, train: Freight, portals = false) {
  const slab = (x: number, y: number, w: number, h: number, color: string, r = 0.07) => {
    c.fillStyle = color
    c.beginPath()
    c.roundRect(x, y, w, h, r)
    c.fill()
  }
  c.save()
  if (!portals) {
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
          slab(-1, y, 2, 0.36, ['#d16c40', '#f6ce89', '#64b9af'][i - 1], 0.16)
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
      [-0.26, 5],
      [30.26, path.find((p) => p.x >= 30)!.y],
    ]) {
      slab(x - 0.65, y - 1.4, 1.3, 2.74, '#503222', 0.23)
      slab(x - 0.65, y - 1.65, 1.3, 2.7, '#bd6037', 0.23)
      for (const j of [-1, 0, 1]) slab(x - 0.54, y - 0.68 + j * 0.84, 1.08, 0.77, '#f8c88c', 0.12)
    }
  c.restore()
}
