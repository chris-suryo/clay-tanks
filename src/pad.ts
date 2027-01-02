// W3C standard mapping. Ignore vendor-specific layouts until mapped.
export class Pad {
  previous: boolean[] = []
  connected = false
  active = false
  blocked = false
  index?: number
  private busy: number[] = []
  // A seat in co-op belongs to one controller and never changes hands.
  constructor(private seat?: number) {}
  read() {
    const pads = standardPads().filter((p) => this.seat === undefined || p.index === this.seat)
    const down = (q: Gamepad) => q.buttons.some((b) => b.pressed)
    const held = this.connected ? pads.find((q) => q.index === this.index) : undefined
    const lost = this.connected && !held && this.active
    // A fresh press on an idle player's other controller takes over. One left
    // resting on its trigger, or a second copy of the same pad, does not.
    const other =
      held && !down(held)
        ? pads.find((q) => q !== held && down(q) && !this.busy.includes(q.index))
        : undefined
    this.busy = pads.filter(down).map((q) => q.index)
    const p = other ?? held ?? pads[0]
    if (other) this.previous = []
    // Buttons already down on a replacement are not new presses.
    else if (p && !held) this.previous = Array.from(p.buttons, (b) => this.connected && b.pressed)
    this.index = p?.index
    this.connected = !!p
    // RT stays down until nearly released so an analog wobble is not a second press.
    const buttons = p
      ? Array.from(
          p.buttons,
          (b, i) => b.pressed || b.value > (i === 7 && this.previous[7] ? 0.08 : 0.45),
        )
      : []
    const pressed = buttons.map((v, i) => v && !this.previous[i])
    this.previous = buttons
    if (!buttons[7]) this.blocked = false
    const stick = (axis: number, proportional = false) => {
      const x = p?.axes[axis] ?? 0,
        y = p?.axes[axis + 1] ?? 0
      const length = Math.hypot(x, y)
      const magnitude = proportional ? Math.min(1, (length - 0.21) / 0.79) : 1
      return length > 0.21 ? { x: (x / length) * magnitude, y: (y / length) * magnitude } : undefined
    }
    const move = stick(0, true),
      aim = stick(2)
    const used = !!(move || aim || buttons.some(Boolean))
    if (used) this.active = true
    if (!p || (lost && !used)) this.active = false
    return { move, aim, lost, used, pressed, held: buttons, fire: !!pressed[7] && !this.blocked }
  }
}

// Finds controllers whose A button has just gone down.
export class Joiner {
  private down: number[] = []
  read() {
    const now = standardPads()
      .filter((p) => p.buttons[0]?.pressed)
      .map((p) => p.index)
    const fresh = now.filter((i) => !this.down.includes(i))
    this.down = now
    return fresh
  }
}
// A deliberate stick deflection produces one navigation edge, then repeats in time.
export class MenuStick {
  private direction = -1
  private next = 0
  private waiting = false
  // A stick still held from the last screen does nothing until it is let go.
  reset(wait = false) { this.direction = -1; this.next = 0; this.waiting = wait }
  read(x: number, y: number, now: number): number | undefined {
    const magnitude = Math.hypot(x, y)
    if (magnitude < 0.35) { this.reset(); return undefined }
    if (this.waiting || (this.direction < 0 && magnitude < 0.6)) return undefined
    // Near a diagonal, stay on the axis already in use.
    const bias = this.direction < 0 ? 1 : this.direction > 13 ? 1.3 : 1 / 1.3
    const direction = Math.abs(x) * bias > Math.abs(y) ? (x < 0 ? 14 : 15) : (y < 0 ? 12 : 13)
    if (direction !== this.direction) { this.direction = direction; this.next = now + 420; return direction }
    if (now >= this.next) { this.next = now + 160; return direction }
    return undefined
  }
}
function connectedPads() {
  try {
    return Array.from(navigator.getGamepads?.() ?? []).filter((p): p is Gamepad => !!p?.connected)
  } catch {
    return []
  }
}
const standardPads = () => connectedPads().filter((p) => p.mapping === 'standard')
// Someone is pressing a controller this browser cannot describe.
export const unsupportedPad = () => {
  const pads = connectedPads()
  return pads.every((p) => p.mapping !== 'standard') && pads.some((p) => p.buttons.some((b) => b.pressed))
}
