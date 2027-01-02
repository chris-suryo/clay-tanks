type Row = [number, number, number]
// The matrices CSS uses for hue-rotate, saturate and brightness, in order.
function matrices(filter: string) {
  return [...filter.matchAll(/([a-z-]+)\((-?[\d.]+)/g)].map(([, name, value]): [Row, Row, Row] => {
    const v = Number(value)
    if (name === 'hue-rotate') {
      const c = Math.cos((v * Math.PI) / 180),
        s = Math.sin((v * Math.PI) / 180)
      return [
        [0.213 + c * 0.787 - s * 0.213, 0.715 - c * 0.715 - s * 0.715, 0.072 - c * 0.072 + s * 0.928],
        [0.213 - c * 0.213 + s * 0.143, 0.715 + c * 0.285 + s * 0.14, 0.072 - c * 0.072 - s * 0.283],
        [0.213 - c * 0.213 - s * 0.787, 0.715 - c * 0.715 + s * 0.715, 0.072 + c * 0.928 + s * 0.072],
      ]
    }
    if (name === 'saturate')
      return [
        [0.213 + 0.787 * v, 0.715 - 0.715 * v, 0.072 - 0.072 * v],
        [0.213 - 0.213 * v, 0.715 + 0.285 * v, 0.072 - 0.072 * v],
        [0.213 - 0.213 * v, 0.715 - 0.715 * v, 0.072 + 0.928 * v],
      ]
    if (name === 'brightness')
      return [
        [v, 0, 0],
        [0, v, 0],
        [0, 0, v],
      ]
    throw Error('Unsupported paint ' + name)
  })
}
export function recolor(d: Uint8ClampedArray, filter: string) {
  // Each step rounds and clamps into the array, as the browser's filter does.
  for (const [[a, b, c], [e, f, g], [h, i, j]] of matrices(filter))
    for (let n = 0; n < d.length; n += 4) {
      if (!d[n + 3]) continue
      const red = d[n],
        green = d[n + 1],
        blue = d[n + 2]
      d[n] = a * red + b * green + c * blue
      d[n + 1] = e * red + f * green + g * blue
      d[n + 2] = h * red + i * green + j * blue
    }
}
export function tint(image: HTMLImageElement, filter: string) {
  const sheet = document.createElement('canvas')
  sheet.width = image.naturalWidth
  sheet.height = image.naturalHeight
  const c = sheet.getContext('2d')!
  c.drawImage(image, 0, 0)
  const pixels = c.getImageData(0, 0, sheet.width, sheet.height)
  recolor(pixels.data, filter)
  c.putImageData(pixels, 0, 0)
  return sheet
}
