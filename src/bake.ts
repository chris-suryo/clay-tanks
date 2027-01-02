// Development-only plate camera. The stage and workshop source of truth is
// the same set of sculptures and dimensions used by the live game.
import * as T from 'three'
import { railway } from './railway'
import { Game } from './game'
import { canvas, lights, disposeTree } from './clay'
import { stage } from './models'
import { workshop } from './workshop'
import { camera, menuCam, width } from './lens'
const r = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true })
r.shadowMap.type = T.PCFShadowMap
const game = new Game()
const depth = new T.ShaderMaterial({
  vertexShader: `varying float distanceZ;
 void main(){vec4 p=modelViewMatrix*vec4(position,1.);distanceZ=-p.z;
 gl_Position=projectionMatrix*p;}`,
  fragmentShader: `varying float distanceZ;
 void main(){float z=distanceZ*5.;gl_FragColor=vec4(floor(z)/255.,fract(z),0.,1.);}`,
})
function occlusion(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const depthData = new Uint8Array(w * h * 4),
    d = new Float32Array(w * h)
  const gl = r.getContext()
  gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, depthData)
  for (let i = 0; i < w * h; i++) {
    const j = ((h - 1 - ((i / w) | 0)) * w + (i % w)) * 4
    d[i] = (depthData[j] + depthData[j + 1] / 255) * 0.2
  }
  const img = ctx.getImageData(0, 0, w, h)
  const taps = []
  for (let i = 0; i < 26; i++) {
    const a = i * 2.399,
      b = 0.022 + (i / 26) ** 1.62 * 0.41
    taps.push({
      offset: Math.round(((Math.sin(a) * w) / 21) * b) * w + Math.round(((Math.cos(a) * w) / 21) * b),
      r: b,
    })
  }
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x
      let occ = 0
      for (const t of taps) {
        const a = d[i] - d[i + t.offset],
          b = d[i] - d[i - t.offset]
        // Compare opposing samples to reject the camera slope on flat clay.
        if (a + b > 0.036 + t.r * 0.12 && Math.max(a, b) < 1.75) {
          occ += Math.min(1, (a + b) / (t.r * 1.75)) * (1 - Math.max(a, b) * 0.44)
        }
      }
      const corner = (x / w - 0.5) ** 2 + (y / h - 0.5) ** 2
      const shade = 1 - (0.75 * occ) / taps.length - 0.53 * corner * corner
      img.data[i * 4] *= shade
      img.data[i * 4 + 1] *= shade ** 1.13
      img.data[i * 4 + 2] *= shade ** 1.2
    }
  ctx.putImageData(img, 0, 0)
}
async function bake(index: number, w = 1920) {
  const scene = new T.Scene(),
    h = (w * 9) / 16,
    cam = index < 0 ? menuCam : camera
  game.stage = Math.max(0, index)
  game.load()
  const key = lights(scene, true, index >= 0 && ['rain', 'snow'].includes(game.level.biome))
  if (index < 0) workshop(scene)
  else
    stage(
      scene,
      game.level,
      game.walls.filter((w) => !game.freight?.boxes.includes(w)),
      index,
    ).forEach(({ g }) => (g.visible = false))
  const plate = canvas(w, h),
    ctx = plate.getContext('2d')!
  r.setSize(w, h, false)
  r.shadowMap.enabled = true
  r.render(scene, cam)
  ctx.drawImage(r.domElement, 0, 0)
  r.shadowMap.enabled = false
  scene.traverse((m) => {
    if (m instanceof T.Mesh && m.material.transparent) m.visible = false
  })
  scene.overrideMaterial = depth
  r.render(scene, cam)
  occlusion(ctx, w, h)
  if (index >= 0) {
    // Project just the opaque wall meshes, retaining their rounded silhouettes.
    scene.traverse((m) => {
      if (m instanceof T.Mesh) m.visible = !!m.userData.cover
    })
    scene.overrideMaterial = new T.MeshBasicMaterial()
    r.render(scene, cam)
    const cover = canvas(w, h),
      layer = cover.getContext('2d')!
    layer.drawImage(r.domElement, 0, 0)
    layer.globalCompositeOperation = 'source-in'
    layer.drawImage(plate, 0, 0)
    Object.assign(window, { cover: cover.toDataURL('image/webp', 0.97).split(',')[1] })
    scene.overrideMaterial.dispose()
  }
  // Rails belong on the base plate below both WebGL and sprite layers.
  if (index >= 0 && game.freight) {
    const px = w / width
    ctx.save()
    ctx.translate(w / 2 - 15 * px, h / 2 - 8.5 * px * sin)
    ctx.scale(px, px * sin)
    railway(ctx, game.freight, 'floor')
    ctx.restore()
  }
  key.shadow.dispose()
  disposeTree(scene)
  document.body.replaceChildren(plate)
  return plate.toDataURL('image/webp', 0.955).split(',')[1]
}
Object.assign(window, { bake })

import { model, paints, coats, brick, pellet } from './models'
import { ball, bar, group, shadow, torus } from './clay'
import { columns, units, sheetSize, pivot, colors, softSizes } from './atlas'
import { sin, cos } from './lens'
function bakeSheet(kind: keyof typeof paints | 'extras', coat = 0) {
  const scene = new T.Scene()
  const rows = kind === 'extras' ? 2 : 8,
    w = columns * units,
    h = rows * units
  const cam = camera.clone()
  cam.left = -w / 2
  cam.right = w / 2
  cam.top = h / 2
  cam.bottom = -h / 2
  cam.updateProjectionMatrix()
  function slot(i: number) {
    const dy = (Math.floor(i / columns) + pivot) * units - h / 2
    return group(scene, ((i % columns) + 0.5) * units - w / 2, -dy * cos, dy * sin)
  }
  lights(scene, false)
  if (kind !== 'extras') {
    const m = model(new T.Group(), kind, coat ? coats[coat] : undefined)
    for (let i = 0; i < 128; i++) {
      const g = slot(i)
      if (i < 32) {
        const body = m.body.clone()
        g.add(body)
        body.rotation.y = (-i * Math.PI) / 16
        shadow(g, 0.308, 0.233, 2.89, 2.35, 0.46, 0.018)
      } else {
        const head = m.head.clone()
        g.add(head)
        head.rotation.y = (-(i - 32) * Math.PI) / 48
      }
    }
  } else {
    colors.forEach((k, i) => {
      const c =
        k === 'shard' ? '#c9673c' : k === 'smoke' ? '#ffe6c6' : k === 'gold' ? '#ffb72f' : paints[k]
      if (k === 'smoke') ball(slot(i), c, 0, 0, 0, 1, 1, 1, 16, 0.067)
      else bar(slot(i), c, 0, 0, 0, 1.52, 1.46, 1.6, 0.54, 0.067, 3).rotation.y = 0.58
    })
    const m = slot(8)
    ball(m, '#443334', 0, 0.137, 0, 0.388, 0.202, 0.385)
    torus(m, '#ffb331', 0, 0.24, 0, 0.287, 0.052).rotation.x = -Math.PI / 2
    ball(m, '#fe331f', 0, 0.332, 0, 0.177, 0.132, 0.177)
    shadow(m, 0, 0, 1.26, 1, 0.77)
    for (let i = 0; i < 2; i++) {
      const g = slot(9 + i)
      pellet(g, !!i, 0)
    }
    if (softSizes.length > 16) throw Error('Expand the extras sheet')
    softSizes.forEach((size, i) => {
      const [w, h] = size.split('x').map(Number)
      brick(slot(i + 16), { x: -w / 2, y: -h / 2, w, h, soft: true, gone: false }, 'garden', units)
    })
  }
  r.setSize(sheetSize * columns, sheetSize * rows, false)
  r.shadowMap.enabled = false
  r.setClearColor(0x000000, 0)
  r.render(scene, cam)
  const data = r.domElement.toDataURL('image/webp', 0.94).split(',')[1]
  disposeTree(scene)
  return data
}
Object.assign(window, { bakeSheet })
import { trinket } from './trinkets'
Object.assign(window, { trinket: (id: number) => trinket(r, id) })

// Home Screen artwork uses the same sculpture as the in-game player.
function tankIcon(size: number) {
  const scene = new T.Scene()
  const cam = new T.OrthographicCamera(-1.48, 1.48, 1.48, -1.48, 0.1, 32)
  cam.position.set(5, 5.8, 8)
  cam.lookAt(0.03, 0.69, 0)
  const key = lights(scene, true)
  key.position.set(-3, 7, 2)
  Object.assign(key.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3 })
  key.shadow.camera.updateProjectionMatrix()
  bar(scene, '#efad59', 0, -0.21, 0, 12, 0.42, 12, 0.1, 0)
  const tank = model(scene, 'blue')
  tank.head.rotation.y = -0.19
  tank.head.rotation.z = 0.24
  ball(tank.head, '#2362c7', 0, 0.71, 0, 0.28, 0.075, 0.28)
  r.setSize(1024, 1024, false)
  r.shadowMap.enabled = true
  r.render(scene, cam)
  const tile = canvas(size, size)
  const ctx = tile.getContext('2d')!
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(r.domElement, 0, 0, size, size)
  key.shadow.dispose()
  disposeTree(scene)
  return tile.toDataURL().split(',')[1]
}
Object.assign(window, { tankIcon })

function hero(kind: 'blue' | 'amber', part: 'body' | 'head', coat = 0) {
  const scene = new T.Scene(),
    cam = new T.OrthographicCamera(-1.6, 1.6, 1.6, -1.6, 0.1, 30)
  cam.position.set(0, 10, 0.001)
  cam.lookAt(0, 0, 0)
  lights(scene, false)
  const color = coat ? coats[coat] : paints[kind]
  const tank = model(scene, kind, color)
  tank.body.visible = part === 'body'
  tank.head.visible = part === 'head'
  ball(tank.head, color, 0, 0.7, 0, 0.27, 0.08, 0.27)
  for (const s of [-1, 1]) {
    bar(tank.body, '#312923', 0, 0.31, 0.798 * s, 1.76, 0.6, 0.32, 0.145, 0.007)
    for (let i = -4; i <= 4; i++)
      bar(tank.body, '#453933', i * 0.177, 0.57, 0.83 * s, 0.154, 0.11, 0.25, 0.046, 0.007)
  }
  r.setSize(640, 640, false)
  r.shadowMap.enabled = false
  r.render(scene, cam)
  const img = r.domElement.toDataURL('image/webp', 0.98).split(',')[1]
  disposeTree(scene)
  return img
}
Object.assign(window, { hero })

// The chapter flight: a helicopter seen by the game camera, its rotor from
// straight above, and the clutter on the bench between two tables.
import { pipe } from './clay'
function flight(part: 'heli' | 'rotor' | 'bench') {
  const scene = new T.Scene()
  const [w, h, px] = part === 'heli' ? [8, 5, 96] : part === 'rotor' ? [6.4, 6.4, 90] : [22, 22, 54]
  const cam = camera.clone()
  if (part === 'rotor') {
    cam.position.set(0, 10, 0.001)
    cam.lookAt(0, 0, 0)
  }
  Object.assign(cam, { left: -w / 2, right: w / 2, top: h / 2, bottom: -h / 2 })
  cam.updateProjectionMatrix()
  lights(scene, false)
  const orange = '#ff8a2b',
    cream = '#ffe9c4',
    dark = '#4a3a36'
  if (part === 'rotor') {
    for (let i = 0; i < 4; i++) {
      const arm = group(scene)
      arm.rotation.y = (i * Math.PI) / 2
      bar(arm, dark, 1.58, 0, 0, 2.9, 0.09, 0.34, 0.04, 0.01)
      bar(arm, cream, 2.8, 0.03, 0, 0.56, 0.16, 0.39, 0.05, 0.004)
    }
    ball(scene, orange, 0, 0.16, 0, 0.34, 0.16, 0.34)
  } else if (part === 'heli') {
    const g = group(scene, 0.55)
    ball(g, orange, 0, 0, 0, 1.62, 0.98, 1, 40, 0.012)
    ball(g, '#7fcfe6', 0.86, 0.16, 0, 0.86, 0.74, 0.83, 36, 0.006)
    bar(g, orange, 1.02, 0.42, 0, 1.2, 1.02, 0.16, 0.07, 0.006)
    const band = torus(g, cream, -0.42, 0, 0, 0.96, 0.1)
    band.rotation.y = Math.PI / 2
    for (const s of [-1, 1]) bar(g, '#7fcfe6', -0.02, 0.5, 0.74 * s, 0.56, 0.42, 0.34, 0.12, 0.006)
    bar(g, cream, -0.1, 0.96, 0, 0.9, 0.26, 0.72, 0.12, 0.01)
    pipe(g, orange, -2.05, 0.18, 0, 0.19, 2.5, 0.42).rotation.z = Math.PI / 2
    bar(g, cream, -3.25, 0.5, 0, 0.56, 1.15, 0.17, 0.08, 0.012).rotation.z = 0.25
    bar(g, orange, -3.0, 0.24, 0, 0.42, 0.11, 1.35, 0.05, 0.01)
    torus(g, dark, -3.3, 0.4, 0.2, 0.34, 0.055)
    ball(g, cream, -3.3, 0.4, 0.24, 0.1, 0.1, 0.08)
    for (const s of [-1, 1]) {
      pipe(g, dark, 0.05, -1.12, 0.86 * s, 0.1, 2.7).rotation.z = Math.PI / 2
      ball(g, dark, 1.4, -1.06, 0.86 * s, 0.14, 0.14, 0.12)
      for (const x of [-0.6, 0.7]) pipe(g, dark, x, -0.85, 0.72 * s, 0.07, 0.62).rotation.x = -0.42 * s
    }
    pipe(g, dark, 0, 1.06, 0, 0.13, 0.5)
  } else {
    const clutter = group(scene, 0, 0, 0)
    const put = (x: number, z: number, turn = 0) => {
      const g = group(clutter, x, 0, z)
      g.rotation.y = turn
      return g
    }
    // Jars of brushes, loaves of clay, a cutter, a sponge and a tin of glaze.
    const jar = (x: number, z: number, color: string, r = 1.15) => {
      const g = put(x, z)
      pipe(g, color, 0, 0.8, 0, r, 1.6, r * 0.86)
      torus(g, cream, 0, 1.6, 0, r * 0.9, 0.13).rotation.x = Math.PI / 2
      pipe(g, '#3a2a28', 0, 1.6, 0, r * 0.82, 0.04)
      shadow(g, 0.5, 0.4, r * 3.4, r * 3, 0.6)
      return g
    }
    const pot = jar(-6.6, -6.2, '#3d6ea8', 1.3)
    ;['#e8b56b', '#d9683f', '#f1d39a', '#8c5a3a'].forEach((c, i) => {
      const a = i * 1.5 + 0.4,
        b = group(pot, Math.cos(a) * 0.45, 1.6, Math.sin(a) * 0.45)
      b.rotation.set(Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5)
      pipe(b, c, 0, 1.1, 0, 0.13, 2.4)
      ball(b, '#54352c', 0, 2.45, 0, 0.24, 0.5, 0.24)
    })
    jar(7.4, 7.6, '#5b9c8e', 1.05)
    ball(put(7.4, 7.6), '#e8f0d8', 0, 1.62, 0, 0.84, 0.1, 0.84)
    for (const [x, z, c, a] of [[-6.8, 4.9, '#126ee8', 0.25], [-4.5, 6.3, '#ffc229', -0.3], [-7, 7.9, '#ea4c35', 0.1]] as const) {
      const g = put(x, z, a)
      bar(g, c, 0, 0.55, 0, 3, 1.1, 1.5, 0.4, 0.05, 4)
      shadow(g, 0.35, 0.3, 4.4, 2.9, 0.6)
    }
    const ruler = put(3.4, -7.2, -0.16)
    bar(ruler, '#f0c65a', 0, 0.12, 0, 10.5, 0.22, 1.25, 0.08, 0.01)
    for (let i = -24; i <= 24; i++) bar(ruler, '#5b3a22', i * 0.21, 0.24, 0.42 - (i % 5 ? 0 : 0.1), 0.035, 0.02, i % 5 ? 0.3 : 0.5, 0.004, 0)
    shadow(ruler, 0.2, 0.25, 11.6, 2.3, 0.5)
    const pencil = put(1.4, 7.3, 0.34)
    pipe(pencil, '#ef8a32', 0, 0.3, 0, 0.3, 7).rotation.z = Math.PI / 2
    pipe(pencil, '#f4d9ad', 3.9, 0.3, 0, 0.3, 0.9, 0.06).rotation.z = Math.PI / 2
    pipe(pencil, '#ea8f93', -3.8, 0.3, 0, 0.31, 0.7).rotation.z = Math.PI / 2
    shadow(pencil, 0.2, 0.3, 9, 1.5, 0.5)
    const star = put(8.2, -4.1, 0.3)
    torus(star, '#c9ced6', 0, 0.35, 0, 1.05, 0.13).rotation.x = Math.PI / 2
    shadow(star, 0.2, 0.2, 3, 2.7, 0.5)
    ;[[-2.6, -9.3, '#4f9794', 0.5], [-3.2, -8.1, '#e84990', 0.34], [4.9, 5.1, '#a276eb', 0.42], [8.9, 3.4, '#ffc229', 0.3]].forEach(([x, z, c, s]) => {
      const g = put(x as number, z as number)
      ball(g, c as string, 0, (s as number) * 0.8, 0, s as number, (s as number) * 0.85, s as number)
      shadow(g, 0.15, 0.12, (s as number) * 3.3, (s as number) * 2.8, 0.6)
    })
  }
  const W = Math.round(w * px),
    H = Math.round(h * px),
    big = 2
  r.setSize(W * big, H * big, false)
  r.shadowMap.enabled = false
  r.setClearColor(0x000000, 0)
  r.render(scene, cam)
  const out = canvas(W, H),
    c = out.getContext('2d')!
  c.imageSmoothingQuality = 'high'
  c.drawImage(r.domElement, 0, 0, W, H)
  disposeTree(scene)
  return out.toDataURL('image/webp', 0.94).split(',')[1]
}
Object.assign(window, { flight })
