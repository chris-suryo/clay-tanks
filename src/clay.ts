import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
export function random(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
}
const rand = random(309)
export function canvas(w: number, h: number = w) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return c
}
// Tileable kneaded clay. R/G hold height slopes, B carries marbling and grit.
function plasticine() {
  const n = 512,
    field = new Float32Array(n * n),
    ridge = new Float32Array(n * n)
  function octave(size: number, amount: number) {
    const grid = Float32Array.from({ length: size * size }, () => rand() - 0.5)
    function at(i: number, j: number) {
      return grid[(i % size) + (j % size) * size]
    }
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const u = (x * size) / n,
          v = (y * size) / n,
          i = u | 0,
          j = v | 0
        let a = u - i,
          b = v - j
        a = a * a * (3 - 2 * a)
        b = b * b * (3 - 2 * b)
        field[y * n + x] +=
          amount *
          ((1 - b) * ((1 - a) * at(i, j) + a * at(i + 1, j)) +
            b * ((1 - a) * at(i, j + 1) + a * at(i + 1, j + 1)))
      }
  }
  for (const [s, a] of [
    [4, 0.5],
    [8, 0.36],
    [16, 0.35],
    [32, 0.22],
    [64, 0.18],
    [128, 0.1],
    [256, 0.063],
    [512, 0.036],
  ])
    octave(s, a)
  // Incomplete, slightly skewed whorls as if pressed with a thumb.
  for (let k = 0; k < 48; k++) {
    const x0 = (rand() * n) | 0,
      y0 = (rand() * n) | 0,
      rot = rand() * 6,
      a = Math.cos(rot),
      b = Math.sin(rot)
    const radius = 30 + rand() * 69
    for (let y = -100; y <= 100; y++)
      for (let x = -100; x <= 100; x++) {
        const i = ((x0 + x + n) % n) + ((y0 + y + n) % n) * n
        const u = (x * a - y * b) * 1.47,
          v = x * b + y * a
        const r = Math.hypot(u + v * v * 0.002, v)
        if (r < radius)
          ridge[i] +=
            (location.pathname.endsWith('art.html') && location.search === '?hero'
              ? 0.009
              : 0.072) *
            Math.sin((r + field[i] * 3) * 1.32) *
            Math.sin((r / radius) * Math.PI) ** 2
      }
  }
  const bytes = new Uint8Array(n * n * 4),
    paper = canvas(n),
    ctx = paper.getContext('2d')!,
    img = ctx.createImageData(n, n)
  function sample(x: number, y: number) {
    const i = ((x + n) % n) + ((y + n) % n) * n
    return field[i] + ridge[i]
  }
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const i = x + y * n,
        u = sample(x + 1, y) - sample(x - 1, y),
        v = sample(x, y + 1) - sample(x, y - 1)
      bytes[i * 4] = T.MathUtils.clamp(128 + u * 460, 0, 255)
      bytes[i * 4 + 1] = T.MathUtils.clamp(128 + v * 460, 0, 255)
      bytes[i * 4 + 2] = T.MathUtils.clamp(128 + field[i] * 139 + (rand() - 0.5) * 40, 0, 255)
      bytes[i * 4 + 3] = 255
      img.data.set([128 + u * 440, 128 + u * 440, 128 + u * 440, 100], i * 4)
    }
  ctx.putImageData(img, 0, 0)
  document.documentElement.style.setProperty('--grain', 'url(' + paper.toDataURL() + ')')
  const tex = new T.DataTexture(bytes, n, n)
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.magFilter = T.LinearFilter
  tex.minFilter = T.LinearMipMapLinearFilter
  tex.generateMipmaps = true
  tex.needsUpdate = true
  return tex
}
const grain = plasticine()
export const clay = new T.MeshStandardMaterial({ roughness: 0.76, vertexColors: true })
clay.onBeforeCompile = (shader) => {
  shader.uniforms.clayMap = { value: grain }
  shader.vertexShader =
    'varying vec3 knead; varying vec3 axisN;\n' +
    shader.vertexShader.replace(
      '#include <begin_vertex>',
      `
 #include <begin_vertex>
 knead = position;
 axisN = normal;`,
    )
  shader.fragmentShader =
    'uniform sampler2D clayMap; varying vec3 knead; varying vec3 axisN;\n' +
    shader.fragmentShader.replace(
      '#include <normal_fragment_maps>',
      `
 #include <normal_fragment_maps>
 vec3 weight = pow(abs(normalize(axisN)), vec3(5.));
 weight /= dot(weight,vec3(1.));
 vec3 p=knead*.158;
 vec3 xG=texture2D(clayMap,p.yz).rgb-.5;
 vec3 yG=texture2D(clayMap,p.xz).rgb-.5;
 vec3 zG=texture2D(clayMap,p.xy).rgb-.5;
 vec3 dent=weight.x*vec3(0.,xG.rg)+weight.y*vec3(yG.r,0.,yG.g)+weight.z*vec3(zG.rg,0.);
 float stain = dot(weight,vec3(xG.b,yG.b,zG.b));
 diffuseColor.rgb*=1.+stain*.34;
 dent+=.21*(texture2D(clayMap,p.xz*2.5+p.yy).rgr-.5);
 normal=normalize(normal-normalMatrix*dent*.63);`,
    )
  // Three declares normalMatrix in the vertex shader only. Reconstruct the
  // surface directions from derivatives instead, matching nonuniform scales.
  shader.fragmentShader = shader.fragmentShader.replace(
    'normalMatrix*dent*.63',
    `(
 normalize(dFdx(vViewPosition))*dot(dent,normalize(dFdx(knead)))+
 normalize(dFdy(vViewPosition))*dot(dent,normalize(dFdy(knead))))*-.99`,
  )
}
export const group = (parent: T.Object3D, x = 0, y = 0, z = 0) => {
  const g = new T.Group()
  g.position.set(x, y, z)
  parent.add(g)
  return g
}
let seed = 3651
export function reseed(value: number) {
  seed = value
}
function mold(g: T.BufferGeometry, color: string, rough: number) {
  const pos = g.attributes.position,
    normal = g.attributes.normal
  const colors = new Float32Array(pos.count * 3),
    tone = new T.Color(color)
  const phase = ++seed * 7
  g.computeBoundingBox()
  const min = g.boundingBox!.min.y,
    dy = g.boundingBox!.max.y - min
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      y = pos.getY(i),
      z = pos.getZ(i)
    const wave =
      Math.sin(5 * x + z * 1.4 + phase) * Math.cos(y * 6 + z * 5 + phase * 1.3) +
      0.45 * Math.sin(12 * x - 7 * z + 5 * y + phase)
    const h = rough * (1.14 * wave + 0.6 * Math.cos(3 * x - 3 * y + z + phase))
    pos.setXYZ(i, x + h * normal.getX(i), y + h * normal.getY(i), z + h * normal.getZ(i))
    const a = normal.getX(i) + Math.sin(8 * z + phase + 3 * y) * rough * 2.2,
      b = normal.getY(i) + Math.sin(9 * x + y * 1.1 + phase) * rough * 2.6,
      c = normal.getZ(i) + Math.cos(8 * x + phase * 3 + 4 * z) * rough * 2.6
    const l = Math.hypot(a, b, c)
    normal.setXYZ(i, a / l, b / l, c / l)
    const ao = dy > 0 ? Math.min(1, 0.5 + ((y - min) / dy) * 0.86) : 1
    const k = ao * (1 + wave * 0.038)
    colors[i * 3] = tone.r * k
    colors[i * 3 + 1] = tone.g * k
    colors[i * 3 + 2] = tone.b * k
  }
  g.setAttribute('color', new T.BufferAttribute(colors, 3))
  return g
}
export function piece(
  parent: T.Object3D,
  g: T.BufferGeometry,
  c: string,
  x: number,
  y: number,
  z: number,
  rough = 0.012,
) {
  const m = new T.Mesh(mold(g, c, rough), clay)
  m.position.set(x, y, z)
  m.castShadow = m.receiveShadow = true
  parent.add(m)
  return m
}
export function bar(
  parent: T.Object3D,
  c: string,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  r = 0.18,
  rough = 0.012,
  segments = 3,
) {
  return piece(parent, new RoundedBoxGeometry(w, h, d, segments, r), c, x, y, z, rough)
}
export function ball(
  parent: T.Object3D,
  c: string,
  x: number,
  y: number,
  z: number,
  w: number,
  h = w,
  d = w,
  detail = 12,
  rough = 0.01,
) {
  const geo = new T.SphereGeometry(1, detail, Math.ceil(detail * 0.72))
  geo.scale(w, h, d)
  return piece(parent, geo, c, x, y, z, Math.min(rough, 0.085 * Math.min(w, h, d)))
}
export function pipe(
  parent: T.Object3D,
  c: string,
  x: number,
  y: number,
  z: number,
  r: number,
  h: number,
  r2 = r,
) {
  return piece(parent, new T.CylinderGeometry(r, r2, h, 22, 3), c, x, y, z, 0.003)
}
export function torus(
  parent: T.Object3D,
  c: string,
  x: number,
  y: number,
  z: number,
  r: number,
  t: number,
) {
  return piece(parent, new T.TorusGeometry(r, t, 8, 32), c, x, y, z, 0.002)
}
// Bake transforms and tints into a single mesh for a rigid assembly.
export function batch(g: T.Group) {
  const parts: T.BufferGeometry[] = []
  g.updateWorldMatrix(true, true)
  const inv = g.matrixWorld.clone().invert()
  const meshes: T.Mesh[] = []
  g.traverse((m) => {
    if (m instanceof T.Mesh && m.material === clay) {
      const part = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry
      part.applyMatrix4(new T.Matrix4().multiplyMatrices(inv, m.matrixWorld))
      parts.push(part)
      meshes.push(m)
    }
  })
  if (!parts.length) return
  const geo = mergeGeometries(parts)
  for (const m of meshes) {
    m.removeFromParent()
    m.geometry.dispose()
  }
  const result = new T.Mesh(geo, clay)
  result.castShadow = result.receiveShadow = true
  g.add(result)
  return result
}
const shade = canvas(128),
  ctx = shade.getContext('2d')!,
  grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
grad.addColorStop(0, 'rgba(255,255,255,1)')
grad.addColorStop(0.48, 'rgba(255,255,255,.69)')
grad.addColorStop(0.78, 'rgba(255,255,255,.19)')
grad.addColorStop(1, 'rgba(255,255,255,0)')
ctx.fillStyle = grad
ctx.fillRect(0, 0, 128, 128)
const softMap = new T.CanvasTexture(shade)
const stamp = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)
const shadeMats = new Map<string, T.MeshBasicMaterial>()
export function shadow(
  parent: T.Object3D,
  x: number,
  z: number,
  w: number,
  d: number,
  a = 0.52,
  y = 0.012,
  c = '#321806',
) {
  const key = c + a
  if (!shadeMats.has(key))
    shadeMats.set(
      key,
      new T.MeshBasicMaterial({
        map: softMap,
        transparent: true,
        color: c,
        depthWrite: false,
        opacity: a,
      }),
    )
  const m = new T.Mesh(stamp, shadeMats.get(key))
  m.position.set(x, y, z)
  m.scale.set(w, 1, d)
  parent.add(m)
  return m
}
export function disposeTree(root: T.Object3D) {
  root.traverse((m) => {
    if (m instanceof T.Mesh && m.geometry !== stamp) m.geometry.dispose()
  })
  root.clear()
}
export function lights(scene: T.Scene, shadows: boolean, snow = false) {
  const hemi = new T.HemisphereLight(
    snow ? '#e0f2ff' : '#fff0dc',
    snow ? '#a7a5be' : '#f5b27a',
    1.53,
  )
  const sun = new T.DirectionalLight(snow ? '#fff7ea' : '#fff1db', 2.29)
  sun.position.set(-7, 14, -6)
  const fill = new T.DirectionalLight('#fff9f2', 0.44)
  fill.position.set(5, 4, 6)
  sun.castShadow = shadows
  if (shadows) {
    Object.assign(sun.shadow.camera, {
      left: -15,
      right: 15,
      top: 13,
      bottom: -13,
      near: 0.1,
      far: 42,
    })
    sun.shadow.mapSize.set(2048, 2048)
    sun.shadow.bias = -0.00035
    sun.shadow.normalBias = 0.025
    sun.shadow.radius = 7
    sun.shadow.blurSamples = 8
  }
  scene.add(sun, hemi, fill)
  return sun
}
