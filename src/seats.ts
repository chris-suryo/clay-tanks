import { idle, type Input } from './game'
import { Pad } from './pad'
import type { Device } from './ui'
import type { Link } from './net'
import { Post } from './sync'
// One seat per player. A seat owns its controller and its input, so nobody
// else's device can move that tank. An online player's input comes by post.
export class Seat {
  // Trigger presses waiting for the next simulation step.
  shots = 0
  state?: ReturnType<Pad['read']>
  away = false
  pad?: Pad
  online = false
  // On the host: who sits here, their line, and the mission they have loaded.
  who = ''
  link?: Link
  post?: Post
  loaded = -1
  constructor(
    readonly input: Input,
    public id?: number,
  ) {
    if (id !== undefined) this.pad = new Pad(id)
  }
  static controller(id: number) {
    return new Seat(idle(), id)
  }
  static remote(away = false) {
    const seat = new Seat(idle())
    seat.online = true
    seat.away = away
    return seat
  }
  // Keyboard, mouse or touch on this screen.
  get here() {
    return !this.pad && !this.online
  }
  // A controller can return under another number after it was unplugged.
  adopt(id: number) {
    this.id = id
    this.pad = new Pad(id)
    this.pad.blocked = true
    this.away = false
  }
  read() {
    this.state = this.pad?.read()
    return this.state
  }
  reset() {
    this.shots = 0
    Object.assign(this.input, { x: 0, y: 0, fire: false, mine: false, detonate: false })
    if (this.pad) this.pad.blocked = true
    this.post?.clear()
  }
  device(local: Device): Device {
    if (this.online) return 'online'
    return this.pad ? 'pad' : local === 'touch' ? 'touch' : 'keys'
  }
  // Left stick drives, right stick aims, RT fires, LB drops a mine, RB pops it.
  steer(t: { x: number; y: number; aim: number }) {
    const s = this.state
    if (!s) return
    const input = this.input
    input.x = s.move?.x ?? 0
    input.y = s.move?.y ?? 0
    input.moveScale = Math.min(1, Math.hypot(input.x, input.y))
    input.aim = s.aim
      ? { x: t.x + s.aim.x * 7, y: t.y + s.aim.y * 7 }
      : { x: t.x + Math.cos(t.aim) * 7, y: t.y + Math.sin(t.aim) * 7 }
    if (s.fire) this.shots++
    if (s.pressed[4]) input.mine = true
    if (s.pressed[5]) input.detonate = true
  }
}
