import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Game, idle } from '../src/game'
import { load, persist, initial } from '../src/save'

test('old saves start locked; actual active enemies unlock once and persist', () => {
  let data = JSON.stringify({unlocked: 4, paint: 1})
  const storage = { getItem: () => data, setItem: (_: string, value: string) => { data = value } }
  const save = load(storage)
  assert.deepEqual(save.encountered, [])
  assert.equal(save.unlocked, 4)
  const game = new Game(save, () => persist(save, storage))
  game.start('practice', 0)
  assert.deepEqual(save.encountered, [])
  game.next()
  game.step(idle())
  assert.ok(save.encountered.length > 0)
  assert.deepEqual(load(storage).encountered, save.encountered)
  assert.equal(load(storage).unlocked, 4)
  const before = [...save.encountered]
  game.step(idle())
  assert.deepEqual(save.encountered, before)
  assert.deepEqual(initial.encountered, [])
})

test('malformed or unknown discoveries are sanitized', () => {
  const save = load({getItem: () => JSON.stringify({encountered:['brown','bogus','brown',12]})})
  assert.deepEqual(save.encountered, ['brown'])
})
