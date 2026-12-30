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
    const buttons = p ? Array.from(p.buttons, (b) => b.pressed || b.value > 0.45) : []
    const pressed = buttons.map((v, i) => v && !this.previous[i])
    this.previous = buttons
    if (!buttons[7]) this.blocked = false
    const stick = (axis: number) => {
      const x = p?.axes[axis] ?? 0,
        y = p?.axes[axis + 1] ?? 0
      const length = Math.hypot(x, y)
      return length > 0.21 ? { x: x / length, y: y / length } : undefined
    }
    const move = stick(0),
      aim = stick(2)
    if (move || aim || buttons.some(Boolean)) this.active = true
    if (!p) this.active = false
    return { move, aim, lost, pressed, fire: !!pressed[7] && !this.blocked }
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
