import type { Point } from './physics'
type Stick = Point & { id: number; dx: number; dy: number; active: boolean; node: HTMLElement }
export const coarse = matchMedia('(pointer:coarse)')
// Lock each pointer to steering or targeting until release.
export class TouchControls {
  left?: Stick
  right?: Stick
  constructor(
    private field: HTMLElement,
    private playing: () => boolean,
    private fire: () => void,
    private cancel: () => void,
    private twin: () => boolean,
    private counting: () => boolean,
  ) {
    window.addEventListener(
      'pointerdown',
      (e) => {
        if (
          e.pointerType !== 'touch' ||
          !(this.playing() || this.counting()) ||
          (e.target as Element)?.closest('button,input')
        )
          return
        e.preventDefault()
        const rect = document.getElementById('stick')!.getBoundingClientRect()
        // Inside the arena only the ring steers, so a tap beside it still fires.
        // The empty strip left of the arena always steers.
        const arena = this.field.getBoundingClientRect(),
          edge = arena.left + (arena.width * 2.8) / 35.6
        const axis =
          !this.left &&
          (Math.hypot(e.clientX - rect.left - rect.width / 2, e.clientY - rect.top - rect.height / 2) <
            rect.width / 2 + 4 ||
            (e.clientX < edge && e.clientY > innerHeight * 0.3))
            ? 'left'
            : 'right'
        if (this.match(e)) return
        // A thumb may settle on the stick before play starts. Shots wait.
        if (axis === 'right' && !this.playing()) return
        // Two fingers tapping in turn overlap. The newest tap takes the shot.
        if (axis === 'right' && this.right && !this.twin()) this.release(this.right)
        if (this[axis]) return
        const node = document.getElementById(axis === 'left' ? 'stick' : 'sight')!
        const stick = { x: e.clientX, y: e.clientY, id: e.pointerId, dx: 0, dy: 0, active: false, node }
        this[axis] = stick
        node.classList.add('drag')
        node.style.left = e.clientX + 'px'
        node.style.top = e.clientY + 'px'
        this.field.setPointerCapture(e.pointerId)
        if (axis === 'right') this.fire()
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
    let x = e.clientX - stick.x,
      y = e.clientY - stick.y,
      len = Math.hypot(x, y)
    // The steering base trails a long drag, so turning back is always short.
    if (len > 40 && stick === this.left) {
      const k = 1 - 40 / len
      stick.x += x * k
      stick.y += y * k
      x -= x * k
      y -= y * k
      len = 40
      stick.node.style.left = stick.x + 'px'
      stick.node.style.top = stick.y + 'px'
    }
    stick.dx = x
    stick.dy = y
    stick.active = len > (stick === this.right ? 14 : 9)
    const k = Math.min(1, 27 / Math.max(1, len))
    stick.node.firstElementChild!.setAttribute(
      'style',
      'transform:translate(' + x * k + 'px,' + y * k + 'px)',
    )
  }
  aim(world: (x: number, y: number) => Point) {
    const s = this.right
    if (!s) return
    return world(s.x + s.dx, s.y + s.dy)
  }
  drop(stick: Stick) {
    stick.node.classList.remove('drag')
    stick.node.removeAttribute('style')
    stick.node.firstElementChild!.removeAttribute('style')
    if (stick === this.right) this.right = undefined
    if (stick === this.left) this.left = undefined
  }
  private release(stick: Stick) {
    this.drop(stick)
    if (this.field.hasPointerCapture(stick.id)) this.field.releasePointerCapture(stick.id)
  }
  reset() {
    for (const s of [this.left, this.right]) if (s) this.release(s)
  }
}
