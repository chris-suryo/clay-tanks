import { distWall, move, R, d, type Point, type Wall } from './physics'
// The porcelain arc is sampled with overlapping boxes, using the same curve as the glaze.
export class Wheel {
  angle = 0
  clock = 0
  blocks: Wall[] = Array.from({ length: 11 }, () => ({
    x: 0,
    y: 0,
    w: 0.72,
    h: 0.72,
    soft: false,
    gone: false,
    freight: true,
    round: true,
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
      const u = a + (i - 5) * 0.19
      b.x = this.x + 2.14 * Math.cos(u) - 0.36
      b.y = this.y + 2.14 * Math.sin(u) - 0.36
    })
  }
  advance(tanks: Point[], shots: Point[], mines: Point[], walls: Wall[] = this.blocks) {
    const tick = this.clock % 540
    if (tick >= 390) {
      const old = this.angle
      const f = (tick - 389) / 150
      this.set(((Math.floor(this.clock / 540) + (1 - Math.cos(Math.PI * f)) * 0.5) * Math.PI) / 2)
      const a = this.angle - old
      for (const t of tanks) {
        if (d(this, t) > 3.86) continue
        const x = t.x - this.x,
          y = t.y - this.y
        move(
          t,
          x * (Math.cos(a) - 1) - y * Math.sin(a),
          x * Math.sin(a) + y * (Math.cos(a) - 1),
          walls,
          tanks,
        )
      }
      for (const t of tanks)
        if (walls.some((w) => !w.gone && distWall(t, w) < R - 0.0001)) {
          // Resolve crowded edges to the nearest open point without stopping the wheel.
          search: for (let radius = 0.04; radius < 12; radius += 0.08)
            for (let j = 0; j < 32; j++) {
              const q = {
                x: t.x + radius * Math.cos((j * Math.PI) / 16),
                y: t.y + radius * Math.sin((j * Math.PI) / 16),
              }
              if (
                q.x >= R &&
                q.y >= R &&
                q.x <= 30 - R &&
                q.y <= 17 - R &&
                walls.every((w) => w.gone || distWall(q, w) >= R) &&
                tanks.every((u) => u === t || d(q, u) >= 2 * R)
              ) {
                Object.assign(t, q)
                break search
              }
            }
        }
      for (const s of [...shots, ...mines]) {
        if (!this.blocks.some((b) => distWall(s, b) < 0.31)) continue
        const x = s.x - this.x,
          y = s.y - this.y
        s.x = this.x + x * Math.cos(a) - y * Math.sin(a)
        s.y = this.y + x * Math.sin(a) + y * Math.cos(a)
      }
    }
    this.clock++
  }
}
