import * as T from 'three'
import { ball, bar, torus, pipe, group, lights, disposeTree, reseed } from './clay'

// Small original sculptures photographed from the same angle as the tanks.
export function trinket(r: T.WebGLRenderer, id: number) {
  const scene = new T.Scene(),
    cam = new T.OrthographicCamera(-0.85, 0.85, 0.85, -0.85, 0.1, 15)
  cam.position.set(0, 5.4, 4)
  cam.lookAt(0, 0.24, 0)
  lights(scene, false)
  reseed(339 + id)
  const g = group(scene, 0, 0, 0)
  const dark = '#343045',
    sun = '#ffb323',
    red = '#ea4332',
    white = '#fff8cf',
    blue = '#208ae2'
  function blob(c: string, x: number, y: number, z: number, a: number, b = a, d = a) {
    return ball(g, c, x, y, z, a, b, d, 24, 0.019)
  }
  function rim(c: string, y: number, w: number) {
    blob(c, 0, y, 0, w, 0.105, w * 0.94)
  }
  function hat(c: string, w: number, h: number) {
    pipe(g, c, 0, h / 2 + 0.09, 0, w, h, w * 0.93)
    rim(c, h + 0.09, w)
  }
  if (id === 1) {
    rim(dark, 0.05, 0.6)
    hat(dark, 0.38, 0.52)
    pipe(g, red, 0, 0.23, 0, 0.385, 0.14)
  }
  if (id === 2) {
    blob(red, 0, 0.2, 0, 0.44, 0.31, 0.42)
    blob(red, 0, 0.11, 0.38, 0.43, 0.07, 0.31)
    blob(white, 0, 0.51, 0, 0.075)
    blob(white, 0, 0.31, 0.38, 0.116, 0.12, 0.04)
  }
  if (id === 3) {
    for (let i = 0; i < 8; i++) {
      let a = (i * Math.PI) / 4
      blob(white, 0.35 * Math.sin(a), 0.14, 0.35 * Math.cos(a), 0.15, 0.135, 0.26).rotation.y = a
    }
    blob(sun, 0, 0.24, 0, 0.26, 0.18, 0.26)
  }
  if (id === 4) {
    rim('#a35b30', 0.08, 0.69)
    hat('#bd7034', 0.39, 0.29)
    pipe(g, dark, 0, 0.21, 0, 0.4, 0.12)
    blob(sun, 0, 0.23, 0.4, 0.08)
  }
  if (id === 5) {
    blob('#606880', 0, 0.1, 0, 0.48, 0.42, 0.48)
    for (const s of [-1, 1]) {
      blob(white, 0.47 * s, 0.32, 0, 0.15, 0.35, 0.15).rotation.z = -s * 0.65
      blob(sun, 0.31 * s, 0.25, 0, 0.17)
    }
  }
  if (id === 6) {
    blob(blue, 0, 0.1, 0, 0.48, 0.37, 0.47)
    pipe(g, sun, 0, 0.54, 0, 0.062, 0.27)
    blob(red, 0, 0.69, 0, 0.65, 0.06, 0.128).rotation.y = -0.4
    blob(sun, 0, 0.74, 0, 0.11)
  }
  if (id === 7) {
    pipe(g, '#ad58be', 0, 0.4, 0, 0.05, 0.76, 0.45)
    blob(sun, 0, 0.8, 0, 0.16)
    for (let i = 0; i < 5; i++)
      blob(white, 0.285 * Math.sin(i * 1.25), 0.26, 0.285 * Math.cos(i * 1.25), 0.08)
  }
  if (id === 8) {
    blob(sun, 0, 0.15, 0, 0.42, 0.27, 0.49)
    blob(sun, 0, 0.48, 0.23, 0.31)
    blob('#ff7023', 0, 0.44, 0.51, 0.21, 0.082, 0.15)
    for (const s of [-1, 1]) blob(dark, s * 0.14, 0.59, 0.48, 0.053)
  }
  if (id === 9) {
    pipe(g, sun, 0, 0.2, 0, 0.47, 0.32, 0.4)
    for (let i = 0; i < 6; i++) {
      let a = (i * Math.PI) / 3,
        x = 0.43 * Math.sin(a),
        z = 0.43 * Math.cos(a)
      blob(sun, x, 0.39, z, 0.107, 0.29, 0.107)
      blob(red, x, 0.67, z, 0.09)
    }
    blob(red, 0, 0.26, 0.46, 0.105)
  }
  if (id === 15) {
    const glaze = '#158a92'
    pipe(g, glaze, 0, 0.25, 0, 0.49, 0.36, 0.41)
    for (const y of [0.08, 0.39])
      torus(g, sun, 0, y, 0, y < 0.2 ? 0.42 : 0.49, 0.045).rotation.x = Math.PI / 2
    for (let i = 0; i < 7; i++) {
      const a = (i * Math.PI * 2) / 7,
        x = 0.43 * Math.sin(a),
        z = 0.43 * Math.cos(a)
      blob(glaze, x, 0.48, z, 0.147, 0.235, 0.147)
      blob(sun, x, 0.705, z, 0.078)
      blob('#fff1bc', x * 1.16, 0.26, z * 1.16, 0.059)
    }
    blob('#14335c', 0, 0.436, 0, 0.35, 0.07, 0.35)
  }
  if (id === 14) {
    blob('#20334e', 0, 0.12, 0.39, 0.54, 0.09, 0.31)
    hat('#285383', 0.49, 0.32)
    for (let i = -3; i <= 3; i++) {
      const x = i * 0.12
      blob('#e7eddb', x, 0.502 - x * x * 0.22, 0, 0.022, 0.024, Math.sqrt(0.22 - x * x) * 0.92)
    }
    pipe(g, dark, 0, 0.18, 0, 0.502, 0.1)
    blob(sun, 0, 0.28, 0.49, 0.104, 0.104, 0.05)
  }
  if (id >= 10 && id <= 13) {
    g.rotation.x = -0.91
    const shape = new T.Shape()
    if (id === 10) {
      shape.moveTo(0, -0.54)
      shape.bezierCurveTo(-1, 0.24, -0.42, 0.79, 0, 0.33)
      shape.bezierCurveTo(0.43, 0.79, 1, 0.24, 0, -0.54)
    }
    if (id === 11) {
      shape.moveTo(-0.46, 0.39)
      shape.lineTo(0, 0.56)
      shape.lineTo(0.46, 0.39)
      shape.quadraticCurveTo(0.48, -0.27, 0, -0.54)
      shape.quadraticCurveTo(-0.48, -0.27, -0.46, 0.39)
      bar(g, white, 0, 0, 0.22, 0.14, 0.56, 0.09, 0.045)
      bar(g, white, 0, 0.07, 0.23, 0.51, 0.14, 0.09, 0.045)
    }
    if (id === 12) {
      shape.moveTo(-0.05, 0.67)
      shape.bezierCurveTo(0.21, 0.47, 0.55, -0.02, 0.36, -0.33)
      shape.bezierCurveTo(0.1, -0.8, -0.77, -0.48, -0.36, 0.24)
      shape.quadraticCurveTo(-0.11, -0.12, -0.05, 0.67)
      blob(sun, 0, -0.27, 0.23, 0.2, 0.25, 0.08)
    }
    if (id === 13) {
      for (const s of [-1, 1])
        bar(g, '#ac55ec', 0.21 * s, 0, 0, 0.22, 0.94, 0.23, 0.1).rotation.z = -s * 0.49
      blob(white, -0.4, 0.41, 0, 0.173)
      bar(g, '#ac55ec', 0.43, 0.34, 0, 0.45, 0.29, 0.24, 0.095).rotation.z = -0.45
    }
    if (id !== 13) {
      const m = new T.Mesh(
        new T.ExtrudeGeometry(shape, {
          depth: 0.12,
          bevelThickness: 0.086,
          bevelSize: 0.08,
          bevelSegments: 6,
        }),
        new T.MeshStandardMaterial({ color: [red, blue, '#fa681c'][id - 10], roughness: 0.74 }),
      )
      g.add(m)
    }
  }
  r.setSize(192, 192, false)
  r.render(scene, cam)
  const data = r.domElement.toDataURL('image/webp', 0.98).split(',')[1]
  disposeTree(scene)
  return data
}
