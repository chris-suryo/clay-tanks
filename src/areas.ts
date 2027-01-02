// Development only. The five parts of the workshop around the tables, seen
// from above and from the side, baked for the flight between chapters.
import * as T from 'three'
import { ball, bar, canvas, disposeTree, group, lights, pipe, random, reseed, shadow, torus } from './clay'
import { model, coats } from './models'
import { tilt, sin, cos } from './lens'
type G = T.Object3D
const cream = '#ffe9c4',
  dark = '#4a3a36'
const glow = (m: T.Mesh, color: string) => {
  m.material = new T.MeshBasicMaterial({ color })
  m.castShadow = false
  return m
}
const at = (parent: G, x: number, y: number, z: number, turn = 0) => {
  const g = group(parent, x, y, z)
  g.rotation.y = turn
  return g
}
// Props stand on y = 0 so the same ones work from above and from the side.
function jar(parent: G, x: number, z: number, color: string, r = 1.1, tools = false) {
  const g = at(parent, x, 0, z)
  pipe(g, color, 0, r * 0.75, 0, r, r * 1.5, r * 0.86)
  torus(g, cream, 0, r * 1.5, 0, r * 0.9, 0.12).rotation.x = Math.PI / 2
  pipe(g, '#3a2a28', 0, r * 1.5, 0, r * 0.82, 0.04)
  shadow(g, 0.4, 0.35, r * 3.4, r * 3, 0.6)
  if (tools)
    ['#e8b56b', '#d9683f', '#f1d39a', '#8c5a3a'].forEach((c, i) => {
      const a = i * 1.5 + 0.4,
        b = group(g, Math.cos(a) * 0.4, r * 1.5, Math.sin(a) * 0.3)
      b.rotation.set(Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.4)
      pipe(b, c, 0, 0.8, 0, 0.12, 1.9)
      ball(b, '#54352c', 0, 1.95, 0, 0.22, 0.46, 0.22)
    })
  return g
}
function loaf(parent: G, x: number, z: number, color: string, turn = 0, y = 0) {
  const g = at(parent, x, y, z, turn)
  bar(g, color, 0, 0.55, 0, 3, 1.1, 1.5, 0.4, 0.05, 4)
  if (!y) shadow(g, 0.35, 0.3, 4.4, 2.9, 0.6)
}
function pencil(parent: G, x: number, z: number, turn: number, color = '#ef8a32') {
  const g = at(parent, x, 0, z, turn)
  pipe(g, color, 0, 0.3, 0, 0.3, 6.4).rotation.z = Math.PI / 2
  pipe(g, '#f4d9ad', 3.6, 0.3, 0, 0.3, 0.9, 0.06).rotation.z = Math.PI / 2
  pipe(g, '#ea8f93', -3.5, 0.3, 0, 0.31, 0.7).rotation.z = Math.PI / 2
  shadow(g, 0.2, 0.3, 8.4, 1.5, 0.5)
}
function rule(parent: G, x: number, z: number, turn: number) {
  const g = at(parent, x, 0, z, turn)
  bar(g, '#f0c65a', 0, 0.12, 0, 9.6, 0.22, 1.25, 0.08, 0.01)
  for (let i = -22; i <= 22; i++) bar(g, '#5b3a22', i * 0.21, 0.24, 0.42 - (i % 5 ? 0 : 0.1), 0.035, 0.02, i % 5 ? 0.3 : 0.5, 0.004, 0)
  shadow(g, 0.2, 0.25, 10.8, 2.3, 0.5)
}
function scissors(parent: G, x: number, z: number, turn: number) {
  const g = at(parent, x, 0, z, turn)
  for (const s of [-1, 1]) {
    const half = at(g, 0, 0, 0, s * 0.16)
    bar(half, '#cdd3da', 1.7, 0.16 + s * 0.05, 0, 3.6, 0.1, 0.42, 0.05, 0.003)
    torus(half, '#ea4c35', -1.5, 0.2, s * -0.62, 0.66, 0.19).rotation.x = Math.PI / 2
  }
  ball(g, '#9098a2', 0, 0.3, 0, 0.17, 0.1, 0.17)
  shadow(g, 0.2, 0.25, 6.8, 3, 0.45)
}
// A thrown pot: rings of clay that follow a profile.
function pot(parent: G, x: number, z: number, color: string, kind: number, size = 1) {
  const g = at(parent, x, 0, z)
  const shape = [
    [0.55, 0.9, 1.05, 0.95, 0.6, 0.5, 0.62],
    [0.5, 0.75, 0.95, 1.1, 1.2],
    [0.45, 0.6, 0.7, 0.72, 0.62, 0.42, 0.3, 0.3, 0.42],
    [0.7, 0.74, 0.76, 0.78],
  ][kind % 4]
  shape.forEach((r, i) => {
    if (!i) return
    pipe(g, color, 0, (i - 0.5) * 0.42 * size, 0, r * size, 0.43 * size, shape[i - 1] * size)
  })
  const top = (shape.length - 1) * 0.42 * size,
    lip = shape.at(-1)! * size
  torus(g, color, 0, top, 0, lip * 0.95, 0.07 * size).rotation.x = Math.PI / 2
  pipe(g, '#3b2522', 0, top + 0.005, 0, lip * 0.86, 0.03)
  const band = Math.floor(shape.length / 2)
  torus(g, cream, 0, band * 0.42 * size, 0, shape[band] * size, 0.05 * size).rotation.x = Math.PI / 2
  if (kind === 3) torus(g, color, lip * 1.15, top * 0.55, 0, 0.3 * size, 0.09 * size)
  shadow(g, 0.35, 0.3, 3.3 * size, 2.9 * size, 0.6)
  return g
}
function wheel(parent: G, x: number, z: number) {
  const g = at(parent, x, 0, z)
  pipe(g, '#6c8c99', 0, 0.5, 0, 2.3, 1, 2.5)
  pipe(g, '#dfe5e4', 0, 1.08, 0, 1.9, 0.16)
  for (const r of [0.7, 1.2, 1.6]) torus(g, '#a9b6b8', 0, 1.17, 0, r, 0.03).rotation.x = Math.PI / 2
  const p = pot(g, 0, 0, '#c96f4a', 1, 1)
  p.position.y = 1.16
  shadow(g, 0.6, 0.5, 7, 6.2, 0.6)
}
function scroll(parent: G, x: number, z: number, turn: number, color = '#3f7fb0') {
  const g = at(parent, x, 0, z, turn)
  pipe(g, color, 0, 0.5, 0, 0.5, 6).rotation.z = Math.PI / 2
  for (const s of [-1, 1]) pipe(g, '#f4f1e4', 3.02 * s, 0.5, 0, 0.42, 0.06).rotation.z = Math.PI / 2
  torus(g, '#ea4c35', 0, 0.5, 0, 0.52, 0.07).rotation.y = Math.PI / 2
  shadow(g, 0.3, 0.4, 7.4, 2.2, 0.55)
}
function sheet(parent: G, x: number, z: number, turn: number, w = 9, d = 6.4) {
  const g = at(parent, x, 0.03, z, turn)
  bar(g, '#2f6d9f', 0, 0, 0, w, 0.06, d, 0.03, 0.004)
  shadow(g, 0.2, 0.2, w * 1.2, d * 1.25, 0.35, -0.02)
  const ink = (a: number, b: number, lw: number, ld: number) => glow(bar(g, '#fff', a, 0.05, b, lw, 0.01, ld, 0.004, 0, 1), '#bfe0f2')
  ink(0, -d / 2 + 0.4, w - 0.8, 0.05)
  ink(0, d / 2 - 0.4, w - 0.8, 0.05)
  ink(-w / 2 + 0.4, 0, 0.05, d - 0.8)
  ink(w / 2 - 0.4, 0, 0.05, d - 0.8)
  // A tank in plan.
  if (w < 5) for (const k of [-1, 0, 1]) ink(0, k * 0.8, 2.6 - Math.abs(k), 0.07)
  else for (const s of [-1, 1]) for (const k of [-1, 1]) {
    ink(-0.6, s * 1.3 + k * 0.28, 3.6, 0.06)
    ink(-0.6 + k * 1.8, s * 1.3, 0.06, 0.6)
  }
  if (w < 5) return
  ink(1.5, -0.14, 2.6, 0.06)
  ink(1.5, 0.14, 2.6, 0.06)
  glow(torus(g, '#fff', -0.6, 0.05, 0, 0.8, 0.035), '#bfe0f2').rotation.x = Math.PI / 2
}
function square(parent: G, x: number, z: number, turn: number) {
  const g = at(parent, x, 0, z, turn)
  const edge = (a: number, b: number, c: number, d: number) => {
    const len = Math.hypot(c - a, d - b),
      b2 = bar(g, '#f2b632', (a + c) / 2, 0.14, (b + d) / 2, len + 0.5, 0.22, 0.62, 0.1, 0.008)
    b2.rotation.y = -Math.atan2(d - b, c - a)
  }
  edge(-2.4, 2, 2.6, 2)
  edge(-2.4, 2, -2.4, -2.4)
  edge(-2.4, -2.4, 2.6, 2)
  shadow(g, 0.2, 0.4, 7, 6, 0.4)
}
function tree(parent: G, x: number, z: number, size = 1, kind = 0) {
  const g = at(parent, x, 0, z)
  pipe(g, '#7a4a2c', 0, 0.5 * size, 0, 0.2 * size, size)
  if (kind) for (let i = 0; i < 3; i++) pipe(g, ['#2f6e45', '#3a7f4e', '#4a9159'][i], 0, (1.25 + i * 0.75) * size, 0, 0.12 * size, 1.1 * size, (1.05 - i * 0.26) * size)
  else {
    ball(g, '#5f9a3d', 0, 1.7 * size, 0, 1.05 * size, 0.95 * size, 1 * size, 20, 0.05)
    ball(g, '#73ac48', 0.5 * size, 2.2 * size, 0.1, 0.62 * size, 0.6 * size, 0.6 * size, 16, 0.04)
  }
  shadow(g, 0.5 * size, 0.4 * size, 3.4 * size, 2.9 * size, 0.55)
}
function cottage(parent: G, x: number, z: number, turn: number, wall = '#f0dcae', roof = '#c2482f') {
  const g = at(parent, x, 0, z, turn)
  bar(g, wall, 0, 0.9, 0, 3, 1.8, 2.2, 0.12, 0.02)
  for (const s of [-1, 1]) {
    const side = bar(g, roof, 0, 2.2, 0.68 * s, 3.5, 0.24, 1.9, 0.1, 0.02)
    side.rotation.x = s * 0.72
  }
  bar(g, '#7a4a2c', -0.6, 0.62, 1.12, 0.66, 1.2, 0.1, 0.06, 0.005)
  bar(g, '#ffd76a', 0.7, 1, 1.12, 0.74, 0.7, 0.1, 0.06, 0.005)
  pipe(g, '#8a5a48', 1, 2.9, -0.3, 0.24, 1)
  shadow(g, 0.5, 0.4, 5.4, 4.4, 0.6)
}
function track(parent: G, x0: number, x1: number, z: number) {
  for (let x = x0; x < x1; x += 0.8) bar(parent, '#7b5033', x, 0.07, z, 0.34, 0.14, 2, 0.05, 0.01)
  for (const s of [-0.62, 0.62]) bar(parent, '#aeb4ba', (x0 + x1) / 2, 0.22, z + s, x1 - x0, 0.16, 0.14, 0.04, 0.003)
}
function engine(parent: G, x: number, z: number, color = '#c9402c') {
  const g = at(parent, x, 0.3, z)
  bar(g, dark, 0, 0.35, 0, 4.2, 0.3, 1.5, 0.1)
  pipe(g, color, 0.7, 1.1, 0, 0.62, 2.5).rotation.z = Math.PI / 2
  bar(g, color, -1.25, 1.4, 0, 1.5, 1.9, 1.5, 0.16, 0.015)
  bar(g, dark, -1.25, 2.42, 0, 1.9, 0.18, 1.8, 0.08)
  bar(g, '#bfe6ef', -1.25, 1.75, 0.77, 0.8, 0.7, 0.05, 0.05, 0.003)
  pipe(g, dark, 1.5, 2, 0, 0.3, 0.9, 0.2)
  ball(g, '#ffc229', 0.5, 1.8, 0, 0.28, 0.24, 0.28)
  for (const s of [-1, 1]) for (const k of [-1.3, 0, 1.3]) {
    pipe(g, '#ffc229', k, 0.28, 0.8 * s, 0.5, 0.16).rotation.x = Math.PI / 2
    pipe(g, dark, k, 0.28, 0.89 * s, 0.2, 0.1).rotation.x = Math.PI / 2
  }
  shadow(g, 0.3, 0.4, 6, 3, 0.6, -0.28)
}
function bricks(parent: G, x: number, z: number, turn: number, rows = 3) {
  const g = at(parent, x, 0, z, turn)
  for (let y = 0; y < rows; y++) for (let i = 0; i < 3 - (y === rows - 1 ? 1 : 0); i++)
    bar(g, ['#b5573a', '#c96a45', '#a84c36'][(i + y) % 3], (i - 1) * 1.72 + (y % 2) * 0.5, 0.42 + y * 0.82, 0, 1.64, 0.78, 1.5, 0.12, 0.02)
  shadow(g, 0.4, 0.4, 7, 3.4, 0.6)
}
function coals(parent: G, x: number, z: number, size = 1, seed = 1) {
  const g = at(parent, x, 0, z),
    r = random(seed)
  pipe(g, '#2a2226', 0, 0.35 * size, 0, 1.9 * size, 0.7 * size, 1.6 * size)
  for (let i = 0; i < 26; i++) {
    const a = r() * 7,
      d = Math.sqrt(r()) * 1.5 * size
    const b = ball(g, '#3a2b2b', Math.cos(a) * d, 0.72 * size + r() * 0.2, Math.sin(a) * d, 0.34 * size, 0.26 * size, 0.32 * size, 10, 0.05)
    if (i % 2) glow(b, ['#ff7a26', '#ffb545', '#f2511f'][i % 3])
  }
  shadow(g, 0.4, 0.35, 5.6 * size, 5 * size, 0.6)
}
function lamp(parent: G, x: number, z: number, flip = 1) {
  const g = at(parent, x, 0, z)
  pipe(g, '#e2543b', 0, 0.16, 0, 1, 0.32)
  const a = group(g, 0, 0.3)
  a.rotation.z = 0.35 * flip
  pipe(a, dark, 0, 1.7, 0, 0.1, 3.4)
  const b = group(a, 0, 3.4)
  b.rotation.z = -1.35 * flip
  pipe(b, dark, 0, 1.2, 0, 0.1, 2.4)
  const c = group(b, 0, 2.5)
  c.rotation.z = -1.2 * flip
  pipe(c, '#e2543b', 0, 0.4, 0, 0.35, 1.1, 0.95).rotation.x = Math.PI
  glow(ball(c, '#fff', 0, 0.95, 0, 0.5, 0.3, 0.5), '#fff0b8')
  shadow(g, 0.3, 0.3, 3.2, 2.8, 0.55)
}
function encode(c: HTMLCanvasElement, q = 0.9) {
  return c.toDataURL('image/webp', q).split(',')[1]
}
function shoot(r: T.WebGLRenderer, scene: T.Scene, cam: T.Camera, w: number, h: number, light: T.DirectionalLight) {
  r.setSize(w * 2, h * 2, false)
  r.shadowMap.enabled = true
  r.setClearColor(0x000000, 0)
  r.render(scene, cam)
  const out = canvas(w, h),
    c = out.getContext('2d')!
  c.imageSmoothingQuality = 'high'
  c.drawImage(r.domElement, 0, 0, w, h)
  r.shadowMap.enabled = false
  light.shadow.dispose()
  disposeTree(scene)
  return { out, c }
}
function sunlit(scene: T.Scene, half: number, tall: number) {
  const sun = lights(scene, true)
  Object.assign(sun.shadow.camera, { left: -half, right: half, top: tall, bottom: -tall, far: 90 })
  sun.position.multiplyScalar(2)
  sun.shadow.mapSize.set(4096, 4096)
  sun.shadow.camera.updateProjectionMatrix()
  return sun
}
// The bench around a table. The table itself is laid over the middle.
export function surround(r: T.WebGLRenderer, n: number) {
  const scene = new T.Scene(),
    w = 84,
    h = 30,
    cam = new T.OrthographicCamera(-w / 2, w / 2, h / 2, -h / 2, 0.1, 120)
  cam.position.set(0, 50 * sin, 50 * cos)
  cam.lookAt(0, 0, 0)
  reseed(900 + n * 50)
  const sun = sunlit(scene, 46, 24),
    rnd = random(40 + n),
    pick = (list: string[]) => list[Math.floor(rnd() * list.length)]
  const slab = (c: string, x: number, z: number, a: number, b: number, round = 0.06, rough = 0.008) => bar(scene, c, x, -0.3, z, a, 0.6, b, round, rough)
  if (n === 0)
    for (let i = -4; i <= 4; i++) for (let x = -62 + ((i + 8) % 3) * 7; x < 48; x += 22) slab(pick(['#b0713f', '#a86a3b', '#b87947', '#a5663a']), x + 11, i * 4.1, 21.95, 4.06)
  else if (n === 1) for (let i = -9; i <= 9; i++) slab(pick(['#e4d2b4', '#dbc7a7', '#eadabf', '#d8c3a2']), 0, i * 2, 90, 1.96)
  else if (n === 2) {
    slab('#8fa3a6', 0, 0, 90, 40, 0.06, 0.003)
    for (let x = -42; x <= 42; x += 3.5) bar(scene, '#7c9194', x, 0.005, 0, 0.06, 0.012, 40, 0.004, 0, 1)
    for (let z = -17.5; z <= 17.5; z += 3.5) bar(scene, '#7c9194', 0, 0.005, z, 90, 0.012, 0.06, 0.004, 0, 1)
  } else if (n === 3) {
    slab('#6d9a47', 0, 0, 90, 40, 0.06, 0.05)
    for (let i = 0; i < 90; i++) ball(scene, pick(['#7daa52', '#5f8b3e', '#86b25a']), (rnd() - 0.5) * 84, 0.02, (rnd() - 0.5) * 34, 0.5 + rnd() * 1.1, 0.05, 0.4 + rnd() * 0.7, 10, 0.02)
  } else
    for (let i = -6; i <= 6; i++) for (let x = -46 + (i & 1) * 2.6; x < 46; x += 5.2) slab(pick(['#6e3b30', '#7a4234', '#63342c', '#844a38']), x, i * 2.7, 5.06, 2.56, 0.16, 0.02)
  for (const s of [-1, 1]) {
    const g = group(scene, 0, 0, 0),
      X = (x: number) => s * (20.5 + x)
    // Left and right carry different things, so no view repeats.
    if (n === 0) {
      if (s > 0) {
        jar(g, X(3), -8, '#3d6ea8', 1.25, true)
        rule(g, X(11), -7.6, -0.16)
        scissors(g, X(4.8), 1.2, 0.5)
        loaf(g, X(2.6), 7.6, '#126ee8', 0.25)
        loaf(g, X(6.2), 9, '#ffc229', -0.3)
        pencil(g, X(14), 6, 0.34)
        jar(g, X(15), -0.5, '#5b9c8e', 1.05)
      } else {
        loaf(g, X(3), -7.4, '#ea4c35', 0.2)
        loaf(g, X(6.6), -6, '#a276eb', -0.25)
        pencil(g, X(5), 1.5, -1.1, '#4f9794')
        jar(g, X(3.4), 8.4, '#e0a23c', 1.2, true)
        rule(g, X(13), 7, 0.3)
        scissors(g, X(13), -3, 2.4)
      }
    } else if (n === 1) {
      if (s > 0) {
        wheel(g, X(5.6), -4.5)
        pot(g, X(3), 5.5, '#4f9794', 0, 1.25)
        pot(g, X(7), 8.2, '#c96f4a', 1, 1.2)
        pot(g, X(11.5), 4, '#e0a35c', 2, 1.3)
        pot(g, X(15.5), -6, '#31528a', 3, 1.2)
      } else {
        pot(g, X(3), -7.5, '#c96f4a', 2, 1.35)
        pot(g, X(6.6), -5, '#31528a', 1, 1.15)
        pot(g, X(3), -1.6, '#e8c89a', 3, 1.2)
        loaf(g, X(4.2), 5, '#c98562', 0.4)
        loaf(g, X(3.4), 8.6, '#c98562', -0.1)
        wheel(g, X(12), 3.5)
        pot(g, X(13), -7, '#4f9794', 0, 1.4)
      }
      for (let i = 0; i < 9; i++) ball(g, '#c98562', X(1 + rnd() * 17), 0.1, (rnd() - 0.5) * 24, 0.16 + rnd() * 0.24, 0.15, 0.2, 10, 0.03)
    } else if (n === 2) {
      if (s > 0) {
        sheet(g, X(6.4), -5.5, 0.14)
        scroll(g, X(5), 3, -0.3)
        scroll(g, X(5.4), 5, -0.18, '#e9e2cf')
        square(g, X(14), 6, 0.5)
        pencil(g, X(15), -7, 1, '#2f8f86')
        jar(g, X(3), 9.6, '#37506b', 1)
      } else {
        square(g, X(4.4), -7.4, -0.3)
        sheet(g, X(6.8), 4.6, -0.12)
        pencil(g, X(6), 9.8, 0.2, '#ffc229')
        jar(g, X(3), -1.5, '#e2543b', 1.1, true)
        scroll(g, X(14), -5, 1.2)
      }
    } else if (n === 3) {
      if (s > 0) {
        track(g, 19.5, 44, -6.6)
        engine(g, X(6), -6.6)
        cottage(g, X(4.6), 1.4, -0.3)
        tree(g, X(2.6), 7, 1.2)
        tree(g, X(5.8), 9.2, 1, 1)
        tree(g, X(9.6), 4, 1.3, 1)
        cottage(g, X(14), 6, 0.5, '#d8e3da', '#3d6ea8')
        tree(g, X(16), -1, 1.1)
      } else {
        track(g, -44, -19.5, 7)
        engine(g, X(8), 7, '#3d6ea8')
        tree(g, X(2.4), -8, 1.3, 1)
        tree(g, X(5.4), -9.6, 1)
        tree(g, X(3.4), -3.4, 1.15)
        cottage(g, X(8), -2.6, 0.35, '#f0dcae', '#4d8a52')
        tree(g, X(14), -6.4, 1.4, 1)
      }
    } else {
      if (s > 0) {
        coals(g, X(3.8), -6.6, 1.35, 3)
        bricks(g, X(5), 1, 0.3)
        pot(g, X(3), 7.6, '#4f9794', 0, 1.25)
        pot(g, X(6.8), 8.6, '#e0a35c', 2, 1.15)
        coals(g, X(13), 4, 1.5, 8)
        bricks(g, X(14), -6, -0.5, 2)
      } else {
        bricks(g, X(4.4), -7, -0.2)
        coals(g, X(4.2), 6.4, 1.45, 5)
        pot(g, X(3), 0, '#31528a', 3, 1.25)
        bricks(g, X(13), 4, 0.5)
        coals(g, X(13.5), -6, 1.2, 9)
      }
    }
  }
  const px = 23,
    { out, c } = shoot(r, scene, cam, w * px, h * px, sun)
  grade(c, out.width, out.height, n, false)
  return encode(out, 0.86)
}
// The mood of each part of the room, painted over the clay.
function grade(c: CanvasRenderingContext2D, w: number, h: number, n: number, wall: boolean) {
  const pool = (x: number, y: number, rad: number, color: string, mode: GlobalCompositeOperation) => {
    const g = c.createRadialGradient(x, y, 0, x, y, rad)
    g.addColorStop(0, color)
    g.addColorStop(1, color.slice(0, 7) + '00')
    c.globalCompositeOperation = mode
    c.fillStyle = g
    c.fillRect(0, 0, w, h)
    c.globalCompositeOperation = 'source-over'
  }
  if (!wall) {
    if (n === 4) for (const [x, y] of [[0.75, 0.29], [0.85, 0.62], [0.21, 0.7], [0.1, 0.32]]) pool(w * x, h * y, h * 0.42, '#ff8a2b66', 'screen')
    if (n === 2) pool(w * 0.5, h * 0.2, w * 0.5, '#e6f4ff33', 'screen')
    return
  }
  if (n === 0) pool(w * 0.34, h * 0.4, h * 0.75, '#fff0c055', 'screen')
  if (n === 1) pool(w * 0.5, h * 0.1, h * 0.8, '#ffe0b040', 'screen')
  if (n === 2) pool(w * 0.55, h * 0.2, h * 0.7, '#cfeaff3a', 'screen')
  if (n === 3) pool(w * 0.5, h * 0.3, h * 0.7, '#fff2b033', 'screen')
  if (n === 4) pool(w * 0.5, h * 0.6, h * 0.8, '#ff8a2b88', 'screen')
}
const side = (w: number, h: number, x: number, y: number) => {
  const cam = new T.OrthographicCamera(-w / 2, w / 2, h / 2, -h / 2, 0.1, 120),
    a = 0.12
  cam.position.set(x, y + 50 * Math.sin(a), 50 * Math.cos(a))
  cam.lookAt(x, y, 0)
  return cam
}
// The wall behind each bench. y = 0 is the height of the bench top.
export const wallWide = 20,
  wallTall = 15.2,
  benchWide = 28
export function wall(r: T.WebGLRenderer, n: number) {
  const scene = new T.Scene(),
    cam = side(wallWide, wallTall, 0, 3.5)
  reseed(3000 + n * 70)
  const sun = sunlit(scene, 14, 12),
    rnd = random(7 + n),
    pick = (list: string[]) => list[Math.floor(rnd() * list.length)]
  sun.position.set(-9, 15, 17)
  const plain = (c: string, rough = 0.02) => bar(scene, c, 0, 3, -0.5, 24, 24, 1, 0.05, rough)
  const shelf = (y: number, c: string, w = 14, x = 0) => {
    bar(scene, c, x, y - 0.15, 0.9, w, 0.3, 1.9, 0.08, 0.01)
    for (const s of [-1, 1]) bar(scene, c, x + s * (w / 2 - 1), y - 0.7, 0.5, 0.28, 0.9, 1, 0.08, 0.01)
    return group(scene, x, y, 1)
  }
  if (n === 0) {
    plain('#eccf9f')
    bar(scene, '#c98d5a', 0, -2.2, 0.06, 24, 7, 0.2, 0.04, 0.01)
    // A sunny window, then tools on a peg board.
    bar(scene, '#a5663a', -4.6, 6, 0.1, 7, 6.6, 0.4, 0.12, 0.01)
    for (const x of [-1, 1]) for (const y of [-1, 1]) glow(bar(scene, '#fff', -4.6 + x * 1.55, 6 + y * 1.45, 0.3, 2.85, 2.65, 0.1, 0.05, 0), y > 0 ? '#bfe6f2' : '#d9f0e4')
    for (const [x, y, s] of [[-6.6, 4, 0.9], [-5.4, 3.8, 1.1], [-3.6, 3.9, 1]]) glow(ball(scene, '#fff', x, y, 0.32, s, s * 0.7, 0.04), '#a8d69a')
    bar(scene, '#b87947', -4.6, 2.5, 0.7, 7.8, 0.3, 1.4, 0.1, 0.01)
    bar(scene, '#b8804d', 5, 5.6, 0.1, 7.4, 6, 0.3, 0.1, 0.01)
    for (let i = 0; i < 9; i++) for (let j = 0; j < 7; j++) ball(scene, '#8a5a35', 1.8 + i * 0.8, 3.2 + j * 0.8, 0.26, 0.07, 0.07, 0.03, 8, 0)
    for (const [i, c] of ['#ea4c35', '#126ee8', '#ffc229'].entries()) {
      pipe(scene, c, 2.6 + i * 1.1, 6.7, 0.5, 0.2, 2)
      bar(scene, '#cdd3da', 2.6 + i * 1.1, 5, 0.5, 0.3, 1.7, 0.12, 0.05, 0.004)
    }
    torus(scene, '#d3d8dd', 6.9, 6.6, 0.5, 1, 0.16)
    bar(scene, '#5b9c8e', 6.9, 4.5, 0.5, 2, 0.8, 0.5, 0.16)
  } else if (n === 1) {
    plain('#d98a62', 0.05)
    bar(scene, '#b9633f', 0, -2.2, 0.06, 24, 7, 0.2, 0.04, 0.03)
    let k = 0
    for (const y of [3.4, 7.2]) {
      const g = shelf(y, '#f0ddbd', 17)
      for (let x = -7; x <= 7.1; x += 2.35) pot(g, x, 0, ['#4f9794', '#f0e2c6', '#31528a', '#c96f4a', '#e0a35c', '#8bb39a'][k % 6], k * 3 + (y > 5 ? 1 : 0), 0.95 + rnd() * 0.25), k++
    }
  } else if (n === 2) {
    plain('#3e6f92', 0.01)
    bar(scene, '#2c5573', 0, -2.2, 0.06, 24, 7, 0.2, 0.04, 0.006)
    for (const [x, y, a, w, d] of [[-5.6, 6.6, 0.03, 6.6, 4.6], [1.6, 7, -0.03, 5.6, 4.2], [7, 6.3, 0.05, 4.4, 3.4]]) {
      const g = group(scene, x, y, 0.1)
      g.rotation.set(Math.PI / 2, a, 0)
      sheet(g, 0, 0, 0, w, d)
      for (const s of [-1, 1]) ball(g, '#ffc229', (s * w) / 2 - s * 0.35, 0.2, -d / 2 + 0.3, 0.16, 0.14, 0.16)
    }
    const g = shelf(2.7, '#dfe7e6', 15)
    for (let i = 0; i < 6; i++) pipe(g, ['#3f7fb0', '#e9e2cf'][i % 2], -6 + i * 0.95, 0.42 + (i % 3 === 1 ? 0.03 : 0), 0, 0.42, 1.8).rotation.x = Math.PI / 2
    for (let i = 0; i < 5; i++) bar(g, ['#ea4c35', '#ffc229', '#f4f1e4', '#2f8f86', '#37506b'][i], 2.4 + i * 0.55, 0.9, 0, 0.5, 1.7 + (i % 2) * 0.3, 1.3, 0.06, 0.006)
  } else if (n === 3) {
    plain('#7fa564', 0.02)
    bar(scene, '#5d8449', 0, -2.2, 0.06, 24, 7, 0.2, 0.04, 0.01)
    // A route map, a clock and two shelves of engines.
    bar(scene, '#8a5733', -5, 7.3, 0.1, 7.6, 4.8, 0.3, 0.12)
    bar(scene, '#f4e8c8', -5, 7.3, 0.25, 7, 4.2, 0.15, 0.05, 0.004)
    const points = [[-7.9, 6], [-6.6, 7.6], [-5, 6.9], [-3.4, 8.4], [-2.1, 7.6]]
    points.forEach(([x, y], i) => {
      ball(scene, '#c9402c', x, y, 0.4, 0.22, 0.22, 0.1)
      if (!i) return
      const [a, b] = points[i - 1],
        l = bar(scene, '#3d6ea8', (x + a) / 2, (y + b) / 2, 0.36, Math.hypot(x - a, y - b), 0.12, 0.06, 0.03, 0)
      l.rotation.z = Math.atan2(y - b, x - a)
    })
    pipe(scene, '#8a5733', 4, 8, 0.2, 1.9, 0.4).rotation.x = Math.PI / 2
    pipe(scene, '#fff6df', 4, 8, 0.42, 1.6, 0.1).rotation.x = Math.PI / 2
    bar(scene, dark, 4, 8.5, 0.55, 0.16, 1.2, 0.06, 0.04, 0)
    bar(scene, dark, 4.42, 7.9, 0.55, 0.9, 0.16, 0.06, 0.04, 0)
    const g = shelf(3, '#a5663a', 16)
    engine(g, -4.8, 0, '#c9402c')
    engine(g, 0.4, 0, '#3d6ea8')
    tree(g, 3.9, 0, 0.8, 1)
    cottage(g, 6.2, 0, 0, '#f0dcae', '#4d8a52')
  } else {
    for (let y = -6; y < 12; y++) for (let x = -11 + (y & 1) * 1.1; x < 12; x += 2.2) bar(scene, pick(['#5b302a', '#673830', '#522a27', '#714035']), x, y * 1.05, -0.3, 2.1, 0.97, 0.8, 0.14, 0.03)
    // The kiln mouth.
    for (let i = 0; i <= 12; i++) {
      const a = (i / 12) * Math.PI,
        b = bar(scene, i % 2 ? '#b5573a' : '#c96a45', Math.cos(a) * 4.6, 3.6 + Math.sin(a) * 4.6, 0.5, 1.5, 1.15, 1.4, 0.16, 0.02)
      b.rotation.z = a
    }
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) bar(scene, i % 2 ? '#b5573a' : '#c96a45', 4.6 * s, 3 - i * 1.16, 0.5, 1.5, 1.08, 1.4, 0.16, 0.02)
    glow(ball(scene, '#fff', 0, 3.6, 0.15, 3.9, 3.9, 0.05, 30, 0), '#e8501d')
    glow(bar(scene, '#fff', 0, 0, 0.15, 7.8, 7.2, 0.1, 0.02, 0), '#e8501d')
    glow(ball(scene, '#fff', 0, 2.2, 0.2, 2.9, 3.4, 0.05, 30, 0), '#ff8a2b')
    glow(ball(scene, '#fff', 0, 1.2, 0.25, 1.9, 2.5, 0.05, 30, 0), '#ffd067')
    for (let i = 0; i < 5; i++) pot(at(scene, -2.6 + i * 1.3, 0.6 + (i % 2) * 0.1, 0.9), 0, 0, '#7a2f22', i, 0.62)
    bar(scene, '#3a2629', 0, 0.4, 0.9, 8, 0.4, 1.6, 0.1)
  }
  // A timber post ends one part of the room and begins the next.
  for (const s of [-1, 1]) bar(scene, '#6b4129', 10 * s, 3, 0.7, 1.3, 24, 1.4, 0.12, 0.02)
  const px = 62,
    { out, c } = shoot(r, scene, cam, wallWide * px, wallTall * px, sun)
  grade(c, out.width, out.height, n, true)
  return encode(out, 0.86)
}
// The bench itself, with a few things standing on it.
export function bench(r: T.WebGLRenderer, n: number) {
  const w = benchWide + 1,
    h = 9,
    scene = new T.Scene(),
    cam = side(w, h, 0, 0.6)
  reseed(5000 + n * 70)
  const sun = sunlit(scene, 17, 10)
  sun.position.set(-9, 17, 15)
  const [top, body, face, knob] = [
    ['#c98a52', '#8f5730', '#a9693c', '#ffc229'],
    ['#efe0c4', '#b9785a', '#cf8f6d', '#4f9794'],
    ['#cfdada', '#4a7190', '#5f8aa9', '#f2b632'],
    ['#79a653', '#7d4f30', '#93603b', '#c9402c'],
    ['#4a3a40', '#4e2a27', '#68382f', '#ff9a3c'],
  ][n]
  bar(scene, top, 0, -0.35, 0, benchWide, 0.7, 6.4, 0.18, 0.02)
  bar(scene, body, 0, -3.6, -0.2, benchWide - 1, 6, 5.8, 0.1, 0.012)
  for (let i = -2; i <= 2; i++) {
    bar(scene, face, i * 5.3, -1.75, 2.75, 4.9, 1.7, 0.4, 0.16, 0.016)
    bar(scene, face, i * 5.3, -3.7, 2.75, 4.9, 1.8, 0.4, 0.16, 0.016)
    for (const y of [-1.7, -3.65]) ball(scene, knob, i * 5.3, y, 3.1, 0.3, 0.3, 0.24)
  }
  const g = group(scene, 0, 0, 0.6)
  if (n === 0) {
    jar(g, -10.5, 0, '#3d6ea8', 1.15, true)
    loaf(g, -6.4, 0.3, '#126ee8')
    loaf(g, -3.2, 0.2, '#ffc229', 0.1)
    loaf(g, -4.9, 0.1, '#ea4c35', 0.05, 1.05)
    rule(g, 2.8, 1, 0.05)
    jar(g, 9, 0, '#5b9c8e', 1.05)
    jar(g, 11.6, 0.4, '#e0a23c', 0.9, true)
  } else if (n === 1) {
    pot(g, -11, 0, '#4f9794', 0, 1.15)
    wheel(g, -6, -0.2)
    pot(g, -1.2, 0.3, '#31528a', 3, 1.2)
    pot(g, 1.6, -0.3, '#f0e2c6', 1, 1.1)
    loaf(g, 5.6, 0.2, '#c98562')
    pot(g, 9.2, 0, '#e0a35c', 2, 1.05)
    pot(g, 11.8, 0.3, '#c96f4a', 0, 0.95)
  } else if (n === 2) {
    lamp(g, -11.4, -0.4, 1)
    scroll(g, -4.8, 0.9, 0.04)
    scroll(g, -4.4, -0.4, -0.02, '#e9e2cf')
    jar(g, 0.9, 0, '#e2543b', 1, true)
    pencil(g, 6, 1.2, 0.04, '#ffc229')
    jar(g, 11.4, 0, '#37506b', 1.05)
  } else if (n === 3) {
    tree(g, -12, 0, 0.95, 1)
    tree(g, -10, -0.6, 0.8)
    cottage(g, -6.8, -0.4, 0.1)
    track(g, -13.5, 13.5, 1.8)
    engine(g, 1, 1.8)
    for (const [i, c] of ['#3d6ea8', '#ffc229'].entries()) {
      bar(g, c, -4 - i * 4.3 + 0.6, 1, 1.8, 3.6, 1.1, 1.5, 0.14, 0.02)
      for (const k of [-1, 1]) pipe(g, dark, -4 - i * 4.3 + 0.6 + k, 0.48, 2.6, 0.36, 0.15).rotation.x = Math.PI / 2
    }
    tree(g, 6.6, -0.6, 1, 1)
    cottage(g, 9.4, -0.4, -0.1, '#d8e3da', '#3d6ea8')
    tree(g, 12.4, -0.2, 0.9)
  } else {
    bricks(g, -10.6, 0, 0.05)
    coals(g, -5.6, 0, 1.15, 4)
    pot(g, -1.6, 0.3, '#4f9794', 0, 1.05)
    pot(g, 1, -0.2, '#e0a35c', 3, 1.15)
    coals(g, 5.6, 0.2, 1.15, 6)
    bricks(g, 10.6, 0, -0.05, 2)
  }
  const px = 60,
    { out } = shoot(r, scene, cam, w * px, h * px, sun)
  return encode(out, 0.88)
}
// Helicopter and tanks for the side view, and something close to the camera.
export function riders(r: T.WebGLRenderer, heli: (g: T.Group) => void) {
  const scene = new T.Scene(),
    sun = sunlit(scene, 20, 8)
  reseed(7000)
  sun.position.set(-7, 15, 15)
  const w = 8 + 5 * 3.6,
    cam = side(w, 5.2, w / 2, 0)
  const g = group(scene, 4.6, -0.1)
  const turned = group(g) as T.Group
  turned.rotation.y = -0.32
  heli(turned)
  coats.forEach((c, i) => {
    const t = group(scene, 8 + 3.6 * i + 1.8, -0.9)
    t.rotation.y = -0.32
    const m = model(t, 'blue', c)
    m.whole.traverse((o) => {
      if (o instanceof T.Mesh && o.material.transparent) o.visible = false
    })
  })
  const px = 100,
    { out } = shoot(r, scene, cam, w * px, 5.2 * px, sun)
  return encode(out, 0.94)
}
export function near(r: T.WebGLRenderer) {
  const scene = new T.Scene(),
    cam = side(15, 15, 0, 3.2),
    sun = sunlit(scene, 14, 12)
  reseed(8000)
  const g = group(scene, -2.6, -4.4)
  g.scale.setScalar(2.6)
  jar(g, 0, 0, '#3a4f6b', 1.1, true)
  const k = group(scene, 4.4, -4.4)
  k.scale.setScalar(2.2)
  pot(k, 0, 0, '#8c4a34', 2, 1.3)
  const { out } = shoot(r, scene, cam, 600, 600, sun)
  const soft = canvas(600)
  const c = soft.getContext('2d')!
  c.filter = 'blur(7px) brightness(.55)'
  c.drawImage(out, 0, 0)
  return encode(soft, 0.8)
}
