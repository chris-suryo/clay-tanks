import * as T from 'three'
import { bar, ball, batch, group, shadow, pipe, torus, random, reseed, piece, clay } from './clay'
import type { Kind } from './game'
import type { Biome, Level } from './levels'
import type { Wall } from './physics'

export const paints = {
  blue: '#126ee8',
  amber: '#ff711b',
  red: '#ed3323',
  mint: '#9949cd',
  plum: '#219036',
  brown: '#995532',
  gold: '#ffc414',
  ivory: '#fff2d7',
  coal: '#322e39',
}
export function model(parent: T.Object3D, kind: Kind, paint?: string) {
  const whole = group(parent),
    body = group(whole),
    head = group(whole, 0, 0.72),
    color = paint ?? paints[kind]
  const tire = '#302726',
    hub = '#d8aa77'
  for (const s of [-1, 1]) {
    bar(body, tire, 0, 0.299, 0.514 * s, 1.88, 0.62, 0.47, 0.256, 0.009, 4)
    shadow(body, 0, 0.52 * s, 2.68, 0.978, 0.89, 0.023)
    for (let i = -1; i <= 1; i++) {
      const x = i * 0.54
      ball(body, hub, x, 0.308, 0.753 * s, 0.211, 0.2, 0.067, 20, 0.006)
      torus(body, '#c99967', x, 0.308, 0.803 * s, 0.128, 0.01)
      if (kind === 'red' || kind === 'plum')
        ball(body, '#815543', x, 0.306, 0.807 * s, 0.085, 0.085, 0.02)
    }
    for (let i = -3; i <= 3; i++)
      bar(body, '#473732', i * 0.202, 0.548, 0.647 * s, 0.106, 0.094, 0.162, 0.028, 0.003, 1)
  }
  bar(body, color, 0, 0.628, 0, 1.91, 0.37, 1.52, 0.184, 0.018, 4)
  bar(body, color, 0, 0.709, 0, 1.793, 0.255, 1.429, 0.13, 0.012)
  ball(body, '#59301d', 0, 0.818, 0, 0.566, 0.046, 0.53)
  if (kind === 'mint')
    for (const s of [-1, 1])
      bar(body, '#f3e7a2', -0.68, 0.845, 0.48 * s, 0.13, 0.03, 0.24, 0.015, 0.002)
  const cap = bar(head, color, 0, 0.35, 0, 1.09, 0.72, 1.036, 0.338, 0.022, 6)
  cap.rotation.y = 0.04
  if (kind === 'plum') {
    ball(head, '#f5b83e', 0, 0.72, 0, 0.254, 0.084, 0.25)
    ball(head, color, 0, 0.788, 0, 0.147, 0.045, 0.15)
  }
  if (kind === 'red')
    for (const i of [-1, 1])
      bar(head, '#ffac42', i * 0.13, 0.723, 0, 0.121, 0.054, 0.54, 0.028, 0.003).rotation.y = -0.25
  if (kind === 'coal' || kind === 'ivory' || kind === 'mint')
    ball(head, '#fbda76', 0, 0.722, 0, 0.235, 0.052, 0.146)
  const muzzle = group(head, 0, 0.344)
  pipe(muzzle, color, 0.849, 0, 0, 0.157, 0.89, 0.192).rotation.z = -Math.PI / 2
  pipe(muzzle, color, 1.285, 0, 0, 0.184, 0.153).rotation.z = -Math.PI / 2
  torus(muzzle, color, 1.365, 0, 0, 0.145, 0.042).rotation.y = Math.PI / 2
  ball(muzzle, '#321c1b', 1.368, 0, 0, 0.016, 0.115, 0.115)
  batch(body)
  batch(head)
  // Ambient contact around the tracks, plus the broad key-light shadow.
  shadow(body, 0, 0.005, 2.77, 2.11, 0.83)
  shadow(body, 0, 0.005, 2.39, 1.83, 0.74, 0.016)
  shadow(whole, 0.38, 0.32, 3.29, 2.45, 0.42, 0.018)
  shadow(head, 0.732, 0, 1.88, 0.62, 0.23, -0.699)
  shadow(head, 0, 0, 1.53, 1.4, 0.48, 0.14)
  return { whole, body, head }
}
const olive = ['#878b2a', '#77822d', '#9da132', '#686e20', '#8d962e']
export const sets = {
  garden: { ground: '#d98960', wall: '#f2d4af', bed: '#77752b', leaves: olive, flower: '#ffd12b' },
  rain: {
    ground: '#58908b',
    wall: '#edd2b2',
    bed: '#405637',
    leaves: ['#426e50', '#508848', '#547941', '#709459'],
    flower: '#b687fe',
  },
  snow: {
    ground: '#a2c4dc',
    wall: '#fff8e9',
    bed: '#d5e6e8',
    leaves: ['#356861', '#4b7869', '#5b8d7e', '#467f6a'],
    flower: '#e24430',
  },
  sand: {
    ground: '#e0a25e',
    wall: '#ffe3ae',
    bed: '#bf673c',
    leaves: ['#798839', '#889551', '#839744', '#75883e'],
    flower: '#f54a28',
  },
}
function varied(c: string, k: number) {
  return '#' + new T.Color(c).multiplyScalar(k).getHexString()
}
export function flora(parent: T.Object3D, biome: Biome, seed: number) {
  const r = random(seed),
    set = sets[biome],
    leaf = () => set.leaves[Math.floor(r() * set.leaves.length)]
  function moss(x: number, z: number, scale = 1) {
    const g = group(parent, x, 0, z)
    g.scale.setScalar(scale)
    for (let i = 0; i < 8; i++) {
      const a = i * 2.4,
        b = 0.2 * Math.sqrt(i),
        m = 0.16 + r() * 0.22
      ball(
        g,
        leaf(),
        Math.sin(a) * b,
        m * 0.22,
        Math.cos(a) * b,
        m,
        m * (0.65 + r() * 0.25),
        m,
        10,
        0.035,
      )
    }
    shadow(g, 0, 0, 2, 1.8, 0.58)
  }
  function flower(x: number, z: number, scale = 1, color = set.flower) {
    const g = group(parent, x, 0.16, z)
    g.scale.setScalar(scale)
    g.rotation.y = r() * 5
    for (let i = 0; i < 5; i++) {
      const a = (i * 2 * Math.PI) / 5
      ball(
        g,
        color,
        0.215 * Math.cos(a),
        0.14 + r() * 0.042,
        0.215 * Math.sin(a),
        0.17,
        0.115,
        0.133,
        11,
      ).rotation.y = -a
    }
    ball(g, color === '#ffd12b' ? '#f49913' : '#ffca29', 0, 0.214, 0, 0.142, 0.126, 0.139)
    return g
  }
  function sprig(x: number, z: number, scale = 1) {
    const g = group(parent, x, 0, z)
    g.scale.setScalar(scale)
    g.rotation.y = r() * 5
    for (let j = 0; j < 5; j++) {
      const a = j * 2.4,
        l = group(g)
      l.rotation.y = a
      const b = ball(l, leaf(), 0.26, 0.33, 0, 0.165, 0.481, 0.21, 10, 0.016)
      b.rotation.z = -0.4 - r() * 0.7
      ball(l, '#62742f', 0.17, 0.412, 0, 0.03, 0.364, 0.028).rotation.z = b.rotation.z
    }
  }
  function tree(x: number, z: number, s = 1) {
    const g = group(parent, x, 0, z)
    g.scale.setScalar(s)
    shadow(g, 0, 0, 2.67, 2.67, 0.76)
    if (biome === 'sand') {
      ball(g, '#6d9447', 0, 0.87, 0, 0.34, 1.2, 0.34, 16, 0.024)
      for (const i of [-1, 1]) {
        ball(g, '#719543', i * 0.39, 0.8 + i * 0.15, 0, 0.373, 0.184, 0.18)
        ball(g, '#7d9e4d', i * 0.606, 1.06 + i * 0.15, 0, 0.166, 0.4, 0.175)
      }
      flower(x, z, s).position.y = 2 * s
      return
    }
    pipe(g, '#805036', 0, 0.7, 0, 0.298, 1.58, 0.47)
    for (let i = 0; i < 5; i++) {
      const leg = group(g)
      leg.rotation.y = i * 1.26
      ball(leg, '#7b482b', 0.33, 0.37, 0, 0.243, 0.68, 0.222, 12, 0.024).rotation.z = 0.39
    }
    const treeTop = group(g, 0, 1.92)
    ball(treeTop, leaf(), 0, 0, 0, 0.95, 0.98, 0.94, 16, 0.044)
    for (let i = 0; i < 16; i++) {
      const a = i * 2.4,
        h = 0.11 * i - 0.63,
        v = Math.sqrt(1 - (h - 0.18) ** 2) * 0.8
      const b = ball(
        treeTop,
        biome === 'snow' && i > 8 ? '#f4f7f6' : leaf(),
        v * Math.cos(a),
        h,
        v * Math.sin(a),
        0.475,
        0.54,
        0.51,
        11,
        0.053,
      )
      b.rotation.z = r() - 0.5
    }
  }
  function rock(x: number, z: number, s: number) {
    ball(parent, biome === 'sand' ? '#974c39' : '#817568', x, 0.14, z, s, s * 0.87, s * 0.98, 16, 0.043)
    shadow(parent, x, z, s * 3, s * 3)
  }
  return { tree, flower, sprig, moss, rock }
}

export function brick(parent: T.Object3D, w: Wall, biome: Biome) {
  const x = w.x + w.w / 2,
    z = w.y + w.h / 2
  const g = group(parent, x, 0, z)
  const height = w.soft ? 0.882 : 0.94
  const b = bar(
    g,
    w.soft ? '#ce693c' : sets[biome].wall,
    0,
    height / 2,
    0,
    w.w + 0.015,
    height,
    w.h + 0.015,
    0.238,
    0.034,
    5,
  )
  b.rotation.y = Math.sin(x + z) * 0.011
  b.userData.cover = !w.soft
  if (w.soft) {
    const path = [
      [0.02, -0.404],
      [-0.094, -0.24],
      [0.062, -0.08],
      [-0.109, 0.16],
      [0.042, 0.32],
      [-0.036, 0.401],
    ]
    for (let i = 0; i < path.length - 1; i++) {
      const [x, z] = path[i],
        dx = (path[i + 1][0] - x) * w.w,
        dz = (path[i + 1][1] - z) * w.h
      bar(
        g,
        '#773923',
        x * w.w + dx / 2,
        height + 0.032,
        z * w.h + dz / 2,
        0.078,
        0.052,
        Math.hypot(dx, dz) + 0.03,
        0.015,
        0.003,
        1,
      ).rotation.y = Math.atan2(dx, dz)
    }
    bar(g, '#773923', -0.06, 0.58, w.h / 2, 0.07, 0.565, 0.03, 0.012, 0.004).rotation.z = -0.11
    for (const s of [-1, 1]) ball(g, '#ffb669', s * w.w * 0.293, height, 0, 0.082, 0.037, 0.085)
  }
  shadow(g, 0, 0, w.w * 1.43 + 0.65, w.h * 1.43 + 0.65, 0.67)
  shadow(g, 0.21, 0.175, w.w * 1.42 + 0.63, w.h * 1.42 + 0.63, 0.4)
  return g
}
export function stage(scene: T.Scene, level: Level, walls: Wall[], index: number) {
  const biome = level.biome,
    set = sets[biome],
    r = random(147 + index * 33)
  reseed(index * 723)
  const base = group(scene, -10, 0, -6)
  const { moss, flower, tree, rock, sprig } = flora(base, biome, index + 8791)
  const below = bar(base, set.bed, 10, -0.561, 6, 45, 1, 34, 0.46, 0.025)
  below.castShadow = false
  const floor = piece(
    base,
    new T.PlaneGeometry(20.68, 12.68, 120, 80).rotateX(-Math.PI / 2),
    set.ground,
    10,
    -0.015,
    6,
    0.012,
  )
  floor.castShadow = false
  for (const w of walls) {
    if (w.pit) {
      const pit = group(base, w.x + w.w / 2, 0, w.y + w.h / 2)
      // Pressed clay lip, shaded inner face and recessed dark center.
      const bands = ['#bd7540', '#754125', '#552e20', '#311c1b', '#1e1414']
      bands.forEach((c, i) => {
        const b = bar(
          pit,
          c,
          0,
          -0.082 + i * 0.021,
          i * 0.042 - 0.036,
          w.w + 0.09 - i * 0.148,
          0.27,
          w.h + 0.08 - i * 0.154,
          0.135,
          0.009,
          5,
        )
        b.castShadow = false
      })
      for (let i = 0; i < 6; i++)
        ball(
          pit,
          '#aa5c30',
          (r() - 0.5) * w.w,
          0.047,
          w.h / 2 + r() * 0.115,
          0.052 + r() * 0.081,
          0.08,
          0.096,
        )
    } else if (!w.soft) brick(base, w, biome)
  }
  function rim(x: number, z: number, w: number, d: number) {
    const b = bar(
      base,
      varied(set.wall, 0.92 + r() * 0.13),
      x,
      0.418,
      z,
      w,
      0.91 + r() * 0.078,
      d,
      0.24,
      0.029,
      4,
    )
    b.rotation.y = (r() - 0.5) * 0.038
    b.userData.cover = true
    shadow(base, x, z, w * 1.52 + 0.57, d * 1.56 + 0.48, 0.76)
  }
  for (const s of [-1, 1]) {
    const x = 10 + s * 10.4,
      z = 6 + s * 6.4
    for (let i = 0; i < 6; i++) rim(1.66 + i * 3.333, z, 3.35, 0.84)
    for (let i = 0; i < 4; i++) rim(x, 1.5 + i * 3, 0.84, 3.02)
    for (const zz of [-0.32, 12.32]) rim(x, zz, 1.16, 1.1)
    for (let i = 0; i < 42; i++) moss(i * 0.56 - 1.45, z + s * (0.99 + r() * 0.86), 0.83 + r() * 0.84)
    for (let i = 0; i < 25; i++) moss(x + s * (1 + r()), i * 0.64 - 1.6, 0.88 + r() * 0.92)
    for (let i = 0; i < 7; i++) {
      const u = i * 3 + r() * 1.5,
        v = z + s * (0.87 + r() * 0.5)
      if (i % 2) rock(u, v, 0.42 + r() * 0.35)
      else sprig(u, v, 1.4)
      flower(u + 0.5, v, 0.88 + r() * 0.39, i % 3 === 2 ? '#fff4da' : set.flower)
      flower(u + 1.16, v + 0.25, 0.62 + r() * 0.28)
    }
    for (let i = 0; i < 4; i++) {
      const v = 1.78 + i * 2.63,
        u = x + s * (1 + r() * 0.34)
      if (i === 1 || i === 3) rock(u, v, 0.645)
      else sprig(u, v, 1.21)
      flower(u, v + 0.82)
      flower(u + 0.36 * s, v + 1.26, 0.74)
    }
    tree(x + s * 1.18, 1.2, 1.08)
    tree(x + s * 1.46, 12.99, 1.34)
    for (const edge of [0, 20]) {
      for (let j = 0; j < 7; j++)
        moss(
          edge + (edge === 0 ? 1 : -1) * (0.22 + j * 0.24),
          6 + s * (5.93 - r() * 0.22),
          0.4 + r() * 0.32,
        )
      flower(edge + (edge === 0 ? 0.68 : -0.68), 6 + s * 5.49, 0.78)
      for (let j = 0; j < 4; j++)
        moss(edge + (edge === 0 ? 1 : -1) * r() * 0.14, 6 + s * (5.8 - j * 0.33), 0.52)
    }
    for (let j = 0; j < 5; j++)
      moss(7 + s * 2.4 + j * 0.28, 6 + s * (6 - r() * 0.16), 0.36 + r() * 0.23)
  }
  for (let i = 0; i < 155; i++) {
    const x = r() * 20,
      z = r() * 12
    if (Math.min(x, z, 20 - x, 12 - z) > 0.94 && r() < 0.6) continue
    const size = r() * 0.064 + 0.018
    ball(
      base,
      varied(set.ground, 0.72 + r() * 0.49),
      x,
      0.003,
      z,
      size,
      size * 0.45,
      size * 0.77,
      6,
      0.003,
    )
  }
  if (biome === 'rain')
    for (const [x, z] of [
      [2.8, 8.1],
      [11.7, 2.1],
      [16.3, 10.6],
      [4.2, 4.5],
      [10, 8.7],
      [17, 4],
    ]) {
      ball(base, '#629ea7', x, 0, z, 0.87, 0.036, 0.58, 32)
      torus(base, '#97c3c2', x, 0.034, z, 0.26, 0.019).rotation.x = -Math.PI / 2
      torus(base, '#89b4b4', x, 0.027, z, 0.4, 0.012).rotation.x = -Math.PI / 2
    }
  // Keep these plates independent so the arena can be re-baked on impact.
  const breakables = walls.filter((w) => w.soft).map((w) => ({ w, g: brick(base, w, biome) }))
  return breakables
}

export function pellet(parent: T.Object3D, enemy: boolean, height: number) {
  bar(parent, enemy ? '#ffba28' : '#fff6df', 0, height, 0, 0.542, 0.278, 0.283, 0.139, 0.004, 4)
  if (enemy) torus(parent, '#d94820', -0.074, height, 0, 0.144, 0.027).rotation.y = Math.PI / 2
}
