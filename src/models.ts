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
  viper: '#ba164a',
  oracle: '#bcf6fa',
  guard: '#181b30',
  warden: '#a96229',
  king: '#21172f',
}
// What each player finish looks like, in both renderers and the menus.
export const coats = ['#126ee8', '#e84990', '#13b7be', '#a276eb', '#d9a02c']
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
  if (['viper', 'oracle', 'guard', 'king', 'warden'].includes(kind)) {
    const trim = kind === 'oracle' ? '#173bad' : kind === 'viper' ? '#fff0d6' : '#ffbd39'
    for (const side of [-1, 1]) {
      bar(body, trim, -0.33, 0.85, 0.618 * side, 0.85, 0.07, 0.096, 0.03)
      bar(head, trim, 0, 0.72, 0.23 * side, 0.58, 0.05, 0.1, 0.025).rotation.y = side * 0.45
    }
    if (kind === 'king') {
      pipe(head, trim, 0, 0.86, 0, 0.45, 0.28, 0.4)
      for (let i = 0; i < 7; i++)
        ball(
          head,
          trim,
          0.37 * Math.cos(i * 0.898),
          1.04,
          0.37 * Math.sin(i * 0.898),
          0.102,
          0.19,
          0.102,
        )
      ball(head, '#bd194f', 0, 1.01, 0, 0.28, 0.09, 0.28)
    }
    if (kind === 'oracle' || kind === 'warden')
      torus(head, trim, 0, 0.76, 0, 0.315, 0.057).rotation.x = Math.PI / 2
  }
  const muzzle = group(head, 0, 0.344)
  pipe(muzzle, color, 0.849, 0, 0, 0.157, 0.89, 0.192).rotation.z = -Math.PI / 2
  pipe(muzzle, color, 1.285, 0, 0, 0.184, 0.153).rotation.z = -Math.PI / 2
  torus(muzzle, color, 1.365, 0, 0, 0.145, 0.042).rotation.y = Math.PI / 2
  ball(muzzle, '#321c1b', 1.368, 0, 0, 0.016, 0.115, 0.115)
  if (kind === 'guard' || kind === 'king')
    pipe(muzzle, '#ffbb37', 1.17, 0, 0, 0.205, 0.105).rotation.z = Math.PI / 2
  batch(body)
  // Keep the recoiling barrel independent of the rigid turret mesh.
  head.remove(muzzle)
  batch(head)
  batch(muzzle)
  head.add(muzzle)
  // Ambient contact around the tracks, plus the broad key-light shadow.
  shadow(body, 0, 0.005, 2.77, 2.11, 0.83)
  shadow(body, 0, 0.005, 2.39, 1.83, 0.74, 0.016)
  shadow(whole, 0.38, 0.32, 3.29, 2.45, 0.42, 0.018)
  shadow(head, 0.732, 0, 1.88, 0.62, 0.23, -0.699)
  shadow(head, 0, 0, 1.53, 1.4, 0.48, 0.14)
  return { whole, body, head, muzzle }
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

export function brick(parent: T.Object3D, w: Wall, biome: Biome, most = Infinity) {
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
  // A sprite cell cuts off a wide shadow, so the baked sheet sets a limit.
  shadow(g, 0, 0, Math.min(most, w.w * 1.43 + 0.65), w.h * 1.43 + 0.65, 0.67)
  shadow(g, 0.21, 0.175, Math.min(most - 0.42, w.w * 1.42 + 0.63), w.h * 1.42 + 0.63, 0.4)
  return g
}
export function stage(scene: T.Scene, level: Level, walls: Wall[], index: number) {
  const biome = level.biome,
    set = sets[biome],
    r = random(147 + index * 33)
  reseed(index * 723)
  const base = group(scene, -15, 0, -8.5)
  const pottery = index >= 20,
    draft = index >= 10 && !pottery,
    mat = index < 5 || draft
  bar(base, '#a76638', 15, -0.59, 8.5, 44, 1, 28, 0.2, 0.005)
  const floor = piece(
    base,
    new T.PlaneGeometry(38, 23, 120, 80).rotateX(-Math.PI / 2),
    pottery ? '#39404d' : level.line ? '#b48356' : draft ? '#24537a' : mat ? '#205e50' : '#d78b63',
    15,
    -0.015,
    8.5,
    0.007,
  )
  floor.castShadow = false
  const pitch = mat ? 1 : 2.5
  function line(x: number, z: number, w: number, d: number) {
    const strip = new T.Mesh(
      new T.PlaneGeometry(w, d),
      new T.MeshBasicMaterial({
        color: pottery
          ? '#303644'
          : level.line
            ? '#754527'
            : draft
              ? '#487897'
              : mat
                ? '#578673'
                : '#ab6042',
      }),
    )
    strip.rotation.x = -Math.PI / 2
    strip.position.set(x, 0, z)
    base.add(strip)
  }
  if (level.line) {
    for (let k = 0; k < 8; k++) {
      const z = k * 2.8 - 1
      line(15, z, 38, 0.045)
      line((k * 13) % 28, z + 1.4, 0.035, 2.8)
      for (let j = 0; j < 40; j++) {
        const grain = bar(
          base,
          j % 3 ? '#ad784e' : '#bd8958',
          r() * 36 - 3,
          0.001,
          z + r() * 2.8,
          1 + r() * 6,
          0.008,
          0.012 + r() * 0.024,
          0.002,
          0,
        )
        grain.castShadow = false
      }
    }
  } else if (pottery) {
    for (let k = 0; k < 5; k++) {
      const z = k * 4.5 - 0.5
      line(15, z, 38, 0.029)
      for (let x = -3 + (k % 2) * 4; x < 34; x += 9) line(x, z + 2.25, 0.028, 4.5)
    }
    for (const x of [-1.74, 31.74])
      for (const z of [3, 13.9]) {
        if ((x < 0) !== (z < 8)) {
          // Off-board clay supplies and a cooling rack balance the kiln lights.
          bar(base, '#4a3640', x, 0.18, z, 1.65, 0.36, 3.2, 0.14)
          if (x < 0) {
            for (let j = -1; j <= 1; j++) {
              pipe(base, ['#bf7357', '#6e9293', '#d7b088'][j + 1], x, 0.55, z + j * 0.82, 0.32, 0.62, 0.18)
              torus(base, '#e0b486', x, 0.88, z + j * 0.82, 0.24, 0.04).rotation.x = Math.PI / 2
            }
          } else {
            for (let j = -2; j <= 2; j++) bar(base, j % 2 ? '#b98462' : '#d6a876', x, 0.46, z + j * 0.48, 1.35, 0.2, 0.38, 0.08)
          }
          continue
        }
        bar(base, '#26202b', x, 0.29, z, 1.95, 0.62, 3.75, 0.23)
        bar(base, '#b26a2d', x, 0.62, z, 1.68, 0.24, 3.43, 0.11)
        bar(base, '#532431', x, 0.77, z, 1.48, 0.16, 3.23, 0.08)
        for (let i = -3; i <= 3; i++) {
          const brick = bar(base, '#ff7727', x, 0.88, z + i * 0.41, 1.24, 0.18, 0.31, 0.08)
          brick.traverse((o) => {
            if (o instanceof T.Mesh)
              o.material = new T.MeshBasicMaterial({ color: i % 2 ? '#ff882b' : '#ffcd60' })
          })
        }
      }
  } else {
    for (let x = mat ? -3 : 0; x <= (mat ? 33 : 30); x += pitch) line(x, 8.5, mat ? 0.017 : 0.049, 23)
    for (let z = -2; z < 20; z += pitch) line(15, z, mat ? 38 : 31.4, mat ? 0.017 : 0.049)
  }
  const tool = group(base, 31.85, 0, 9 + (index % 3))
  tool.rotation.y = mat ? 0.105 : -0.06
  if (index >= 15) {
    tool.position.z = index === 17 ? 12.4 : index === 18 ? 8.5 : 3.5
    tool.scale.z = index === 18 ? 0.36 : index === 16 ? 0.39 : 0.59
  }
  const rod = (color: string, z: number, radius: number, len: number, y = 0.37) => {
    pipe(tool, color, 0, y, z, radius, len).rotation.x = Math.PI / 2
  }
  if (pottery) {
    tool.position.z = 8.5
    tool.scale.z = 0.46
    rod('#ac613a', 0, 0.23, 12)
    rod('#e9c491', 0, 0.58, 7, 0.62)
    for (let k = 0; k < 3; k++) {
      const z = 6.2 + k * 2.16 + r() * 0.28,
        x = -1.92
      const glaze = ['#31528a', '#e5bb88', '#4f9794', '#31528a'][k]
      pipe(base, glaze, x, 0.43, z, 0.79, 0.67, 0.53)
      torus(base, '#edc474', x, 0.76, z, 0.73, 0.073).rotation.x = Math.PI / 2
      pipe(base, '#593835', x, 0.776, z, 0.63, 0.017)
      pipe(base, k % 2 ? '#a76248' : '#183967', x, 0.8, z, 0.53, 0.017)
    }
    for (const [x, z] of level.wheels ?? []) {
      pipe(base, '#774230', x, 0.018, z, 3.96, 0.045)
      pipe(base, '#d39a52', x, 0.055, z, 3.87, 0.05)
      pipe(base, '#555367', x, 0.09, z, 3.62, 0.04)
      for (const radius of [1, 1.9, 2.67, 3.4, 3.74])
        torus(base, radius > 2.9 ? '#ffe1a4' : '#373347', x, 0.112, z, radius, 0.035).rotation.x =
          Math.PI / 2
      for (let j = 0; j < 12; j++)
        bar(
          base,
          '#fff0c6',
          x + 3.72 * Math.cos((j * Math.PI) / 6),
          0.136,
          z + 3.72 * Math.sin((j * Math.PI) / 6),
          0.22,
          0.04,
          0.08,
          0.015,
        ).rotation.y = (-j * Math.PI) / 6
    }
  } else if (level.line) {
    for (const x of [-1.8, 31.8])
      for (const z of [1.4, 15.5]) {
        if ((x < 0) !== (z < 8)) {
          if (x < 0) {
            // A little crate and rolled paper at the edge of the workbench.
            bar(base, '#79513c', x, 0.32, z, 1.18, 0.64, 1.6, 0.12)
            bar(base, '#d39b65', x, 0.66, z, 1.03, 0.12, 1.42, 0.06)
            for (const offset of [-0.35, 0.35]) bar(base, '#976444', x + offset, 0.74, z, 0.1, 0.08, 1.3, 0.03)
          } else {
            bar(base, '#634232', x, 0.18, z, 1.2, 0.36, 2.1, 0.12)
            for (const offset of [-0.55, 0, 0.55]) pipe(base, '#e0bf8f', x, 0.47, z + offset, 0.21, 0.35)
          }
          continue
        }
        bar(base, '#452d2a', x, 0.22, z, 1.12, 0.44, 2.45, 0.16)
        for (const j of [-1, 0, 1]) {
          pipe(base, '#bd9052', x, 0.49, z + j * 0.72, 0.335, 0.15)
          ball(
            base,
            ['#c43c2d', '#ffbb35', '#3a8165'][1 + j],
            x,
            0.59,
            z + j * 0.72,
            0.256,
            0.16,
            0.256,
          )
        }
      }
  } else if (draft) {
    rod('#ecae37', 0, 0.39, 13)
    rod('#b4aca1', 6.94, 0.4, 0.9)
    rod('#f08972', 7.73, 0.39, 0.72)
    for (let i = 0; i < 14; i++) rod('#e1bb83', -6.5 - i * 0.1, 0.38 - i * 0.024, 0.115)
    rod('#2c3139', -7.98, 0.08, 0.36)
    const eraser = group(base, -1.92, 0, index >= 16 ? 1 : 5 + (index % 4))
    eraser.rotation.y = 0.12
    bar(eraser, '#fff4df', 0, 0.25, 0, 1.42, 0.55, 4, 0.18, 0.01)
    bar(eraser, '#dc5545', 0, 0.28, 0.2, 1.49, 0.61, 2.26, 0.08, 0.01)
    for (let j = 0; j < 3; j++)
      bar(eraser, '#fff4df', 0, 0.6, j * 0.16 - 0.62, 1.4, 0.02, 0.06, 0.01, 0)
  } else if (mat) {
    rod('#dda66a', 1, 0.34, 7)
    rod('#ad7541', -2.56, 0.255, 0.55)
    const wire = torus(tool, '#c7bdb1', 0, 0.37, -3.64, 0.46, 0.064)
    wire.rotation.x = -Math.PI / 2
    wire.scale.y = 1.85
    const rule = group(base, -1.87, 0.08, 10 - index * 0.6)
    rule.rotation.y = -0.045
    bar(rule, '#b9b9ad', 0, 0, 0, 1.21, 0.14, 14, 0.06, 0.003)
    for (let i = 0; i < 112; i++)
      bar(
        rule,
        '#343536',
        0.44 - (i % 8 ? 0 : 0.12),
        0.08,
        i * 0.125 - 6.97,
        i % 8 ? 0.28 : 0.54,
        0.016,
        0.025,
        0.005,
        0,
      )
  } else {
    rod('#be7e3d', 0, 0.24, 14)
    rod('#e1aa6b', 0, 0.69, 9, 0.7)
    for (let i = 0; i < 4; i++)
      bar(
        base,
        ['#854631', '#e5b376', '#417974', '#fbdeac'][i],
        -1.87,
        0.14,
        4 + i * 1.62,
        1.4,
        0.35,
        1.42,
        0.11,
        0.014,
      ).rotation.y = r() * 0.35
  }
  for (let i = 0; i < 10; i++)
    ball(
      base,
      i < 5 ? '#faaf31' : '#446abc',
      i < 5 ? -1.8 + r() * 0.64 : 31.7 + r() * 0.53,
      0.15,
      i < 5 ? 14 + r() * 1.9 : 1 + r() * 1.3,
      0.18 + r() * 0.17,
      0.17,
      0.22,
      12,
      0.026,
    )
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
    } else if (!w.soft && !w.rail && !w.freight) brick(base, w, biome)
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
    const x = 15 + s * 15.34,
      z = 8.5 + s * 8.34
    for (let i = 0; i < 6; i++) rim(2.5 + i * 5, 8.5 + s * 8.85, 5.06, 0.72)
    for (let i = 0; i < 4; i++) rim(x, 2.125 + i * 4.25, 0.72, 4.29)
    for (const end of [-0.28, 17.28]) rim(x, end, 0.82, 0.84)
  }
  // Keep these plates independent so the arena can be re-baked on impact.
  const breakables = walls.filter((w) => w.soft).map((w) => ({ w, g: brick(base, w, biome) }))
  return breakables
}

export function pellet(parent: T.Object3D, enemy: boolean, height: number) {
  bar(parent, enemy ? '#ffba28' : '#fff6df', 0, height, 0, 0.542, 0.278, 0.283, 0.139, 0.004, 4)
  if (enemy) torus(parent, '#d94820', -0.074, height, 0, 0.144, 0.027).rotation.y = Math.PI / 2
}
