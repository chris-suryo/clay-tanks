import { sin } from './lens'
import type { Point } from './physics'
type Stick = Point & { id: number; dx: number; dy: number; active: boolean; node: HTMLElement }
export const coarse = matchMedia('(pointer:coarse)')
// Capture each thumb once. Travel across the center never switches its role.
// A right tap targets the touched point. A drag aims from its own origin,
// which lets a right thumb also hit targets on the far left.
export class TouchControls {
  left?: Stick
  right?: Stick
  constructor(
    private field: HTMLElement,
    private playing: () => boolean,
    private fire: () => void,
    private cancel: () => void,
  ) {
    window.addEventListener(
      'pointerdown',
      (e) => {
        if (
          e.pointerType !== 'touch' ||
          !this.playing() ||
          (e.target as Element)?.closest('button,input')
        )
          return
        e.preventDefault()
        const axis = e.clientX < innerWidth * 0.42 ? 'left' : 'right'
        if (this[axis]) return
        const node = document.getElementById(axis === 'left' ? 'stick' : 'sight')!
        const stick = { x: e.clientX, y: e.clientY, id: e.pointerId, dx: 0, dy: 0, active: false, node }
        this[axis] = stick
        node.classList.add('drag')
        node.style.left = e.clientX + 'px'
        node.style.top = e.clientY + 'px'
        this.field.setPointerCapture(e.pointerId)
      },
      { passive: false },
    )
    window.addEventListener(
      'pointermove',
      (e) => {
        const stick = this.match(e)
        if (stick) this.update(stick, e)
      },
      { passive: false },
    )
    window.addEventListener('pointerup', (e) => {
      const stick = this.match(e)
      if (!stick) return
      this.update(stick, e)
      if (stick === this.right && this.playing()) this.fire()
      this.drop(stick)
    })
    for (const event of ['pointercancel', 'lostpointercapture'] as const)
      window.addEventListener(event, (e) => {
        if (this.match(e)) this.cancel()
      })
  }
  match(e: PointerEvent) {
    return this.left?.id === e.pointerId
      ? this.left
      : this.right?.id === e.pointerId
        ? this.right
        : undefined
  }
  update(stick: Stick, e: PointerEvent) {
    e.preventDefault()
    const x = (stick.dx = e.clientX - stick.x),
      y = (stick.dy = e.clientY - stick.y)
    const len = Math.hypot(x, y)
    stick.active = len > 9
    const k = Math.min(1, 27 / Math.max(1, len))
    stick.node.firstElementChild!.setAttribute(
      'style',
      'transform:translate(' + x * k + 'px,' + y * k + 'px)',
    )
  }
  aim(origin: Point, world: (x: number, y: number) => Point) {
    const s = this.right
    if (!s) return
    return s.active ? { x: origin.x + s.dx, y: origin.y + s.dy / sin } : world(s.x, s.y)
  }
  drop(stick: Stick) {
    stick.node.classList.remove('drag')
    stick.node.removeAttribute('style')
    stick.node.firstElementChild!.removeAttribute('style')
    if (stick === this.right) this.right = undefined
    if (stick === this.left) this.left = undefined
  }
  reset() {
    for (const s of [this.left, this.right])
      if (s) {
        this.drop(s)
        if (this.field.hasPointerCapture(s.id)) this.field.releasePointerCapture(s.id)
      }
  }
}
