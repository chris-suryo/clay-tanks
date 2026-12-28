import { MarchingCubes } from 'three/addons/objects/MarchingCubes.js'
import * as T from 'three'
import { group, bar, ball, piece, pipe, torus, reseed, random, shadow } from './clay'
import { flora, model } from './models'
// Centerlines of individually rolled letters in local sign coordinates.
const paths: Record<string, number[][][]> = {
  C: [
    [
      [0.85, 0.87],
      [0.61, 1],
      [0.27, 0.94],
      [0.07, 0.64],
      [0.08, 0.31],
      [0.32, 0.04],
      [0.64, 0.01],
      [0.86, 0.14],
    ],
  ],
  L: [
    [
      [0.09, 1],
      [0.085, 0.55],
      [0.09, 0.04],
      [0.74, 0.025],
    ],
  ],
  A: [
    [
      [0.015, 0],
      [0.2, 0.53],
      [0.47, 1],
      [0.71, 0.55],
      [0.932, 0],
    ],
    [
      [0.19, 0.34],
      [0.77, 0.34],
    ],
  ],
  Y: [
    [
      [0, 1],
      [0.47, 0.48],
      [0.9, 1],
    ],
    [
      [0.47, 0.5],
      [0.47, -0.015],
    ],
  ],
  T: [
    [
      [0.02, 0.98],
      [0.5, 1],
      [0.96, 1],
    ],
    [
      [0.47, 0.95],
      [0.5, 0.04],
    ],
  ],
  N: [
    [
      [0.045, 0],
      [0.04, 0.98],
      [0.93, 0.03],
      [0.916, 1],
    ],
  ],
  K: [
    [
      [0.08, 0.99],
      [0.08, 0],
    ],
    [
      [0.87, 1],
      [0.12, 0.41],
    ],
    [
      [0.41, 0.58],
      [0.91, 0],
    ],
  ],
  S: [
    [
      [0.8, 0.91],
      [0.55, 1],
      [0.25, 0.97],
      [0.09, 0.76],
      [0.24, 0.58],
      [0.64, 0.46],
      [0.81, 0.28],
      [0.69, 0.06],
      [0.32, 0],
      [0.07, 0.12],
    ],
  ],
}
function sign(parent: T.Object3D) {
  const base = group(parent, 0, 5.49, 0.06)
  base.rotation.x = -Math.atan2(6.4, 18)
  const shape = new T.Shape()
  const outline = [
    [-4.03, -0.07],
    [-3.29, 0.24],
    [-3.19, 1.15],
    [-2.59, 1.68],
    [-1.44, 1.76],
    [-0.65, 1.69],
    [0.51, 1.8],
    [1.58, 1.72],
    [2.85, 1.59],
    [3.3, 1.14],
    [3.31, 0.34],
    [3.92, -0.05],
    [4, -1.16],
    [3.53, -1.69],
    [2.52, -1.69],
    [1.28, -1.66],
    [0.14, -1.76],
    [-1.04, -1.71],
    [-1.72, -1.75],
    [-2.79, -1.67],
    [-3.65, -1.7],
    [-4.04, -1.19],
  ]
  const curve = new T.CatmullRomCurve3(
    outline.map(([x, y]) => new T.Vector3(x, y, 0)),
    true,
  )
  curve.getPoints(144).forEach(({ x, y }, i) => (i ? shape.lineTo(x, y) : shape.moveTo(x, y)))
  shape.closePath()
  piece(
    base,
    new T.ExtrudeGeometry(shape, {
      depth: 0.31,
      bevelSegments: 6,
      bevelSize: 0.267,
      bevelThickness: 0.315,
    }),
    '#b85a2d',
    0,
    0,
    -0.55,
    0.009,
  )
  // Fuse the rolled strokes into one surface by sampling a distance field.
  function glyph(g: T.Group, letter: string) {
    const n = 52,
      mc = new MarchingCubes(n, new T.MeshBasicMaterial(), false, false, 24000)
    mc.isolation = 0
    const lines = paths[letter].map((path) =>
      new T.CatmullRomCurve3(
        path.map(([x, y]) => new T.Vector3(x - 0.46, y - 0.5, 0)),
        false,
        'catmullrom',
        0.31,
      ).getPoints(path.length * 9),
    )
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const q = new T.Vector3((x * 2) / n - 1, (y * 2) / n - 1, 0)
        let dd = 2
        for (const line of lines) {
          let dl = 2
          for (const v of line) dl = Math.min(dl, q.distanceTo(v))
          dd = Math.min(dl, dd) - Math.max(0, 0.13 - Math.abs(dl - dd)) ** 2 / 0.52
        }
        for (let z = 0; z < n; z++)
          mc.field[x + y * n + z * n * n] = 0.197 - Math.hypot(dd, ((z * 2) / n - 1) * 1.05)
      }
    mc.update()
    const geo = new T.BufferGeometry()
    for (const key of ['position', 'normal'])
      geo.setAttribute(
        key,
        new T.BufferAttribute(
          mc.geometry.attributes[key].array.slice(0, mc.geometry.drawRange.count * 3),
          3,
        ),
      )
    geo.normalizeNormals()
    piece(g, geo, '#fff0cf', 0, 0, 0, 0.013)
    mc.geometry.dispose()
  }
  const rnd = random(8712)
  for (const [i, word] of ['CLAY', 'TANKS'].entries())
    for (const [j, letter] of word.split('').entries()) {
      const g = group(
        base,
        (j - (word.length - 1) * 0.5) * 1.544,
        (i ? -0.86 : 0.859) + rnd() * 0.083,
        0.281,
      )
      g.scale.set(1.113, 1.15, 1.15)
      g.rotation.z = rnd() * 0.16 - 0.08
      glyph(g, letter)
    }
  for (const side of [-1, 1]) {
    const sparks = group(base, side * 4.11, 0.64, 0)
    sparks.scale.x = side
    for (const [x, y, a] of [
      [0.28, 0.84, 0.8],
      [0.87, 0.24, 0.23],
    ]) {
      const ray = group(sparks, x, y)
      ray.rotation.z = a
      ball(ray, '#ffbf1a', 0, 0, 0, 0.584, 0.192, 0.174, 18, 0.013)
    }
  }
}
export function workshop(scene: T.Scene) {
  reseed(1142)
  const r = random(686)
  const { tree, moss, flower, sprig, rock } = flora(scene, 'garden', 1618)
  bar(scene, '#a07759', 0, -0.68, 0, 40, 1, 30, 0.2, 0.03)
  for (let j = 0; j < 6; j++)
    bar(scene, j % 2 ? '#ad7550' : '#aa734e', 0, -0.293, -8 + j * 3.1, 34, 0.52, 3.085, 0.075, 0.015)
  bar(scene, '#836251', 0, 4, -9.6, 32, 17, 1, 0.22, 0.04)
  const mat = bar(scene, '#929139', 0, 0.026, 1.21, 16.33, 0.29, 7.22, 0.145, 0.025, 5)
  mat.rotation.y = -0.016
  for (const s of [-1, 1]) {
    const tank = model(scene, s < 0 ? 'blue' : 'amber')
    tank.whole.position.set(5.55 * s, 0.18, 2.44)
    tank.whole.scale.setScalar(2.04)
    tank.body.rotation.y = s < 0 ? -0.5 : 0.5
    tank.head.rotation.y = s < 0 ? -0.43 : -Math.PI + 0.43
    for (let i = 0; i < 7; i++) moss(s * (3.22 + i * 0.74), -0.15 + r() * 0.85, 1.14 + r() * 0.95)
    for (let i = 0; i < 5; i++) moss(s * (6.57 + i * 0.425), 3.81 + r() * 0.8, 1.05 + r() * 0.53)
    sprig(s * 8.04, 2.55, 1.6)
    sprig(s * 6.92, 0.3, 2.25)
    flower(s * 7.27, 4.18, 1.57)
    flower(s * 7.91, 4.47, 0.9, '#fff0c2')
    rock(s * 6.08, 4.62, 0.51)
    tree(s * 5.31, -0.97, 1.07)
  }
  for (let i = 0; i < 11; i++) moss(-4.71 + i * 0.91, 4.61 + r() * 0.38, 0.62 + r() * 0.47)
  for (let i = 0; i < 2; i++) flower((i ? 1 : -1) * 4.66, 4.72, 1.02, i ? '#fff3d4' : '#ffd237')
  const cup = group(scene, -7.48, 0.05, -3.4)
  shadow(cup, 0, 0, 4.4, 3.9)
  pipe(cup, '#d7a878', 0, 1.36, 0, 1.423, 2.65, 1.27)
  torus(cup, '#ecc096', 0, 2.663, 0, 1.29, 0.153).rotation.x = -Math.PI / 2
  ball(cup, '#523423', 0, 2.693, 0, 1.21, 0.055, 1.18)
  for (const [a, c] of [
    [0.299, '#ae653a'],
    [-0.39, '#e8a254'],
    [-0.064, '#ae653a'],
  ] as const) {
    const g = group(cup, -a * 1.512, 2.42, 0)
    g.rotation.z = a * 0.83
    pipe(g, c, 0, 1.23, 0, 0.208, 3.66, 0.157)
    if (a > 0) {
      pipe(g, '#bdb4a4', 0, 3.08, 0, 0.249, 0.366)
      torus(g, '#a39586', 0, 3.845, 0, 0.606, 0.075).scale.set(0.79, 1.17, 1)
    } else ball(g, c, 0, 3, 0, 0.258, 0.91, 0.195)
  }
  const right = group(scene, 7.5, 0, -4.55)
  pipe(right, '#c8915c', 0, 1.93, 0, 1.481, 3.73)
  ball(right, '#c8915c', 0, 3.77, 0, 1.477, 0.548, 1.477, 40)
  pipe(right, '#994923', 0, 4.39, 0, 1.32, 0.48)
  torus(right, '#b6592b', 0, 4.58, 0, 1.15, 0.176).rotation.x = -Math.PI / 2
  bar(right, '#af7c55', -1, 0.39, 1.95, 5.63, 0.846, 2.62, 0.324, 0.04)
  bar(right, '#cd5929', -1.751, 1.58, 1.94, 1.46, 1.55, 1.68, 0.342, 0.033).rotation.y = 0.24
  bar(right, '#365b81', -0.1, 1.676, 1.876, 1.642, 1.783, 1.732, 0.382, 0.035).rotation.y = -0.212
  sign(scene)
}
