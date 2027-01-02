import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Pad, MenuStick } from '../src/pad'

test('analog deadzone, proportional motion and trigger edges', () => {
  const axes = [0, 0, 0, 0]
  const buttons = Array.from({length: 16}, () => ({pressed: false, value: 0}))
  const device = {connected: true, mapping: 'standard', axes, buttons}
  Object.defineProperty(globalThis, 'navigator', {value: {getGamepads: () => [device]}, configurable: true})
  const pad = new Pad()
  axes[0] = 0.2
  assert.equal(pad.read().move, undefined)
  axes[0] = 0.605
  assert.ok(Math.abs(pad.read().move!.x - 0.5) < 0.001)
  axes[2] = 0.5
  assert.equal(pad.read().aim!.x, 1)
  buttons[7].pressed = true
  assert.equal(pad.read().fire, true)
  assert.equal(pad.read().fire, false)
  buttons[7].pressed = false
  pad.read()
  buttons[7].pressed = true
  assert.equal(pad.read().fire, true)
  // An analog trigger hovering at the press point is one press until released.
  Object.assign(buttons[7], {pressed: false, value: 0})
  pad.read()
  const pulls = [0.3, 0.46, 0.44, 0.47, 0.2, 0.46, 0.05, 0.46].map(value => {
    buttons[7].value = value
    return pad.read().fire
  })
  assert.deepEqual(pulls, [false, true, false, false, false, false, false, true])
  device.connected = false
  assert.equal(pad.read().lost, true)
})

test('menu stick uses threshold, hysteresis and time-based repeat', () => {
  const stick = new MenuStick()
  assert.equal(stick.read(0.59, 0, 0), undefined)
  assert.equal(stick.read(0.7, 0, 10), 15)
  assert.equal(stick.read(0.4, 0, 200), undefined)
  assert.equal(stick.read(0.7, 0, 430), 15)
  assert.equal(stick.read(0.7, 0, 500), undefined)
  assert.equal(stick.read(0.2, 0, 510), undefined)
  assert.equal(stick.read(0, -0.8, 520), 12)
})

test('a stick held across a screen change waits, and diagonals do not race', () => {
  const stick = new MenuStick()
  stick.reset(true)
  assert.equal(stick.read(-1, 0, 0), undefined)
  assert.equal(stick.read(-1, 0, 900), undefined)
  assert.equal(stick.read(0, 0, 910), undefined)
  assert.equal(stick.read(-1, 0, 920), 14)
  stick.reset()
  let moves = 0
  for (let i = 0; i < 24; i++)
    if (stick.read(0.7 + (i % 2 ? 0.03 : -0.03), 0.7, 2000 + i * 16) !== undefined) moves++
  assert.equal(moves, 1)
  // A clear change of direction still counts at once.
  assert.equal(stick.read(0.1, 0.9, 2400) ?? stick.read(0.9, 0.1, 2401), 15)
})

test('the controller being pressed takes over, and losing it is reported', () => {
  const make = (index: number) => ({
    index,
    connected: true,
    mapping: 'standard',
    axes: [0, 0, 0, 0],
    buttons: Array.from({ length: 16 }, () => ({ pressed: false, value: 0 })),
  })
  let pads = [make(0), make(1)]
  const second = pads[1]
  Object.defineProperty(globalThis, 'navigator', {
    value: { getGamepads: () => pads },
    configurable: true,
  })
  const pad = new Pad()
  pad.read()
  second.buttons[0].pressed = true
  assert.equal(pad.read().pressed[0], true)
  assert.equal(pad.read().pressed[0], false)
  // The other controller holds A while the active one drops out.
  second.buttons[0].pressed = false
  pad.read()
  pads[0].buttons[0].pressed = true
  second.buttons[1].pressed = true
  pad.read()
  pads = [pads[0]]
  const after = pad.read()
  assert.equal(after.lost, true)
  assert.equal(after.pressed[0], false)
  assert.equal(pad.read().lost, false)
})

test('a second controller at rest or a duplicate of the first adds no presses', () => {
  const make = (index: number) => ({
    index,
    connected: true,
    mapping: 'standard',
    axes: [0, 0, 0, 0],
    buttons: Array.from({ length: 16 }, () => ({ pressed: false, value: 0 })),
  })
  const pads = [make(0), make(1)]
  Object.defineProperty(globalThis, 'navigator', {
    value: { getGamepads: () => pads },
    configurable: true,
  })
  const resting = new Pad()
  pads[1].buttons[7].pressed = true
  pads[0].axes[0] = 1
  for (let i = 0; i < 5; i++) {
    const r = resting.read()
    assert.equal(r.fire, false)
    assert.ok(r.move)
  }
  pads[1].buttons[7].pressed = false
  // Both copies press together, and the second lets go one poll late.
  const copy = new Pad()
  copy.read()
  pads[0].buttons[0].pressed = pads[1].buttons[0].pressed = true
  assert.equal(copy.read().pressed[0], true)
  pads[0].buttons[0].pressed = false
  assert.ok(!copy.read().pressed[0])
  pads[1].buttons[0].pressed = false
  assert.ok(!copy.read().pressed[0])
})
