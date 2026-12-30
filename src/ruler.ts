import type { Wall } from './physics'
import { sin } from './lens'

// Match the camera projection in both renderers. Etched marks travel with the brass.
export function ruler(c: CanvasRenderingContext2D, wall: Wall, x: number, y: number, p: number) {
  c.save()
  c.translate(x, y)
  c.scale(p, p * sin)
  const v = wall.h > wall.w
  const len = v ? wall.h : wall.w,
    breadth = v ? wall.w : wall.h
  if (v) {
    c.translate(breadth, 0)
    c.rotate(Math.PI / 2)
  }
  function plate(fill: string | CanvasGradient, offset: number) {
    c.fillStyle = fill
    c.beginPath()
    c.roundRect(v ? offset : 0, v ? 0 : offset, len, breadth, 0.13)
    c.fill()
  }
  c.shadowColor = '#071420aa'
  c.shadowBlur = p * 0.27
  c.shadowOffsetY = p * 0.21
  plate('#874c20', 0.28)
  c.shadowColor = 'transparent'
  const metal = c.createLinearGradient(0, 0, 0, breadth)
  ;['#fff4c5', '#f4c05b', '#ffd77b', '#e8a239'].forEach((s, i) => metal.addColorStop(i / 3, s))
  plate(metal, 0)
  c.fillStyle = '#533623'
  for (let j = 1; j < len * 5; j++) c.fillRect(j / 5, 0, 0.035, j % 5 ? 0.22 : 0.45)
  for (const a of [0.3, len - 0.3]) {
    c.beginPath()
    c.arc(a, breadth - 0.31, 0.13, 0, 2 * Math.PI)
    c.fill()
    c.fillStyle = '#ffe398'
    c.fillRect(a - 0.09, breadth - 0.33, 0.18, 0.04)
    c.fillStyle = '#533623'
  }
  c.restore()
}
