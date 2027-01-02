import test from 'node:test'
import assert from 'node:assert/strict'
import { recolor } from '../src/paint'
// Reference pixels come from Chromium's own canvas filter.
const colors = [
  [0x12, 0x6e, 0xe8],
  [0x7a, 0x88, 0x94],
  [0x5a, 0x30, 0x20],
]
const reference: [string, number[][]][] = [
  ['hue-rotate(115deg)', [[254, 51, 117], [152, 128, 139], [20, 69, 35]]],
  ['hue-rotate(-48deg)', [[0, 142, 128], [115, 139, 134], [96, 43, 65]]],
  ['hue-rotate(49deg)', [[146, 70, 248], [137, 131, 152], [60, 59, 14]]],
  ['hue-rotate(190deg) saturate(.85) brightness(1.15)', [[170, 112, 17], [163, 152, 138], [35, 70, 93]]],
]
test('painted sheets match the CSS filters used in menus', () => {
  for (const [filter, expected] of reference) {
    const pixels = new Uint8ClampedArray(colors.flatMap((c) => [...c, 255]))
    recolor(pixels, filter)
    expected.forEach((want, i) =>
      want.forEach((v, k) =>
        assert.ok(Math.abs(pixels[i * 4 + k] - v) < 4, filter + ' ' + pixels + ' wanted ' + want),
      ),
    )
  }
  const clear = new Uint8ClampedArray([1, 2, 3, 0])
  recolor(clear, reference[0][0])
  assert.deepEqual([...clear], [1, 2, 3, 0])
})
