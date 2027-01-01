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
