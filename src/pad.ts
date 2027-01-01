// W3C standard mapping. Ignore vendor-specific layouts until mapped.
export class Pad {
  previous: boolean[] = []
  connected = false
  active = false
  blocked = false
  read() {
    const p = standardPad()
    const lost = this.connected && !p && this.active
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
    if (!p) this.active = false
    return { move, aim, lost, used, pressed, held: buttons, fire: !!pressed[7] && !this.blocked }
  }
}

// A deliberate stick deflection produces one navigation edge, then repeats in time.
export class MenuStick {
  private direction = -1
  private next = 0
  reset() { this.direction = -1; this.next = 0 }
  read(x: number, y: number, now: number): number | undefined {
    const magnitude = Math.hypot(x, y)
    if (magnitude < 0.35) { this.reset(); return undefined }
    if (this.direction < 0 && magnitude < 0.6) return undefined
    const direction = Math.abs(x) > Math.abs(y) ? (x < 0 ? 14 : 15) : (y < 0 ? 12 : 13)
    if (direction !== this.direction) { this.direction = direction; this.next = now + 420; return direction }
    if (now >= this.next) { this.next = now + 160; return direction }
    return undefined
  }
}
export function standardPad() {
  try {
    return Array.from(navigator.getGamepads?.() ?? []).find(
      (p) => p?.connected && p.mapping === 'standard',
    )
  } catch {
    return undefined
  }
}
