import { distWall, R, S, type Point, type Wall } from './physics'
// Raised square tiles orbit an offset chord. Stop the drive on contact.
export class Wheel {
  angle = 0
  clock = 0
  blocks: Wall[] = [-1, 0, 1].map(() => ({
    x: 0,
    y: 0,
    w: 1.15,
    h: 1.15,
    soft: false,
    gone: false,
    freight: true,
  }))
  constructor(
    public x: number,
    public y: number,
    delay: number,
  ) {
    this.clock = -delay
    this.set(0)
  }
  set(a: number) {
    this.angle = a
    this.blocks.forEach((b, i) => {
      const r = (i - 1) * 1.15
      b.x = this.x + 1.28 * Math.cos(a) - r * Math.sin(a) - 0.575
      b.y = this.y + 1.28 * Math.sin(a) + r * Math.cos(a) - 0.575
    })
  }
  advance(tanks: Point[], shots: Point[], mines: Point[]) {
    const tick = this.clock % 540
    if (tick >= 390) {
      const old = this.angle
      const f = (tick - 389) / 150
      this.set(((Math.floor(this.clock / 540) + (1 - Math.cos(Math.PI * f)) * 0.5) * Math.PI) / 2)
      if (
        this.blocks.some(
          (b) =>
            tanks.some((t) => distWall(t, b) < R) ||
            shots.some((s) => distWall(s, b) < S) ||
            mines.some((m) => distWall(m, b) < 0.3),
        )
      ) {
        this.set(old)
        return
      }
    }
    this.clock++
  }
}
