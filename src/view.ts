import { hatPiece, type Save } from './save'
import { levels } from './levels'
import { railway } from './railway'
import { ruler } from './ruler'
const itemIndex = { heart: 10, shield: 11, fire: 12, bank: 13 }
import { columns, sheetSize, pivot, units, blockSlot, colors } from './atlas'
import * as T from 'three'
import { ball, batch, disposeTree, group, lights, random, shadow, torus, bar } from './clay'
import { coats, brick, model, paints, pellet } from './models'
import { MINE_BLAST, type FX, type Game, type Mine, type Shot, type Tank } from './game'
import { clamp, type Point, type Wall, trace, barrelReach } from './physics'
import { width, height, sin, cos, aimPlane, camera } from './lens'
const randomFX = random(11209)
type Effect = FX & { time: number; life: number }
type Particle = {
  frame: number
  obj: T.Object3D
  vx: number
  vy: number
  vz: number
  life: number
  total: number
  size: number
  smoke: boolean
}
// The player's sheet for each finish: blue, blue1 to blue4.
const coat = (paint: number) => 'blue' + (paint || '')
// Chips that fly off a tank reuse the closest enemy color.
const chips = ['blue', 'red', 'plum', 'mint', 'gold']
const splatColor = (f: FX, game: Game) =>
  f.type === 'crack'
    ? '#c9673c'
    : f.kind === 'blue'
      ? coats[game.paint(f.seat)]
      : f.kind
        ? paints[f.kind]
        : '#ffb538'
// Shared barrel clearance and recoil, regardless of rendering mode.
function barrelScale(t: Tank, game: Game) {
  return (barrelReach(t, game.tanks, game.walls) / 1.41) * (1 - t.recoil * 0.23)
}
export class View {
  get fxWidth() {
    return this.fx.width
  }
  renderer?: T.WebGLRenderer
  dynamic = new T.Scene()
  fast = false
  sheets = new Map<string, HTMLImageElement>()
  splats: FX[] = []
  private settled = 0
  software() {
    if (!this.renderer) return true
    const gl = this.renderer.getContext(),
      info = gl.getExtension('WEBGL_debug_renderer_info')
    return (
      !!info && /swiftshader|llvmpipe|software/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL))
    )
  }
  private names(stage: number, save: Save, paints = [save.paint], topper = save.hat) {
    const level = levels[stage]
    return [
      ...new Set([
        'extras',
        ...(stage === 24 ? ['piece15'] : []),
        'cover' + stage,
        ...(topper ? ['piece' + hatPiece(topper)] : []),
        ...(level.pickup ? ['piece' + itemIndex[level.pickup[0]]] : []),
        ...paints.map(coat),
        ...level.foes.map((f) => f[0]),
      ]),
    ]
  }
  private sheet(name: string) {
    let img = this.sheets.get(name)
    if (!img) {
      img = new Image()
      img.src = './plates/' + name + '.webp'
      this.sheets.set(name, img)
    }
    return img
  }
  warm(stage: number, save: Save, paints = [save.paint]) {
    if (!levels[stage]) return
    new Image().src = './plates/' + stage + '.webp'
    for (const name of this.names(stage, save, paints)) {
      const img = this.sheet(name)
      // Forget a failed early fetch so opening the mission asks again.
      img.addEventListener('error', () => {
        if (this.sheets.get(name) === img) this.sheets.delete(name)
      })
    }
  }
  async prepare(game: Game) {
    // Stage-specific silhouettes and player finishes are large. Only keep the current ones.
    const wanted = this.names(game.stage, game.save, game.players.map((t) => game.paint(t.seat)), game.hat)
    for (const name of this.sheets.keys())
      if (
        (name.startsWith('cover') && name !== 'cover' + game.stage) ||
        (name.startsWith('blue') && !wanted.includes(name))
      )
        this.sheets.delete(name)
    await Promise.all(
      wanted.map(async (name) => {
        const sheet = this.sheet(name)
        try {
          await sheet.decode()
        } catch (error) {
          if (this.sheets.get(name) === sheet) this.sheets.delete(name)
          throw error
        }
      }),
    )
  }
  panels: { g?: T.Group; w: Wall; fall: number }[] = []
  tanks: ReturnType<typeof model>[] = []
  shots = new Map<Shot, T.Group>()
  mines = new Map<Mine, T.Group>()
  particles: Particle[] = []
  effects: Effect[] = []
  // Keep rolling stock above floor marks and below both tank renderers.
  private rolling = document.createElement('canvas')
  private onRailway = false
  tracks = document.createElement('canvas')
  trackDistance: { x: number; y: number; angle: number }[] = []
  trackTick = 0
  // Which players aim with a stick and need a sight line.
  sights: boolean[] = []
  shake = 0
  clock = 0
  px = 1
  constructor(
    private field: HTMLElement,
    private worldLayer: HTMLElement,
    private fx: HTMLCanvasElement,
  ) {
    worldLayer.insertBefore(this.tracks, fx)
    worldLayer.insertBefore(this.rolling, fx)
    const canvas = document.createElement('canvas')
    try {
      const context = canvas.getContext('webgl2', {
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      })
      if (context && !context.isContextLost()) {
        this.renderer = new T.WebGLRenderer({ canvas, context, antialias: true, alpha: true })
        worldLayer.insertBefore(canvas, fx)
      }
    } catch {
      // A context can disappear between negotiation and Three initialization.
      // Canvas rendering uses the independent fx layer.
      this.renderer = undefined
    }
  }
  resize(fast: boolean) {
    this.fast = fast || !this.renderer
    const w = Math.max(
      320,
      Math.round(Math.min(fast ? 1440 : 1920, this.field.clientWidth * window.devicePixelRatio)),
    )
    const h = Math.round((w * 9) / 16)
    this.px = w / width
    this.tracks.width = w
    this.tracks.height = h
    this.fx.width = w
    this.fx.height = h
    this.renderer?.setSize(fast ? 1 : w, fast ? 1 : h, false)
  }
  world(clientX: number, clientY: number) {
    const b = this.field.getBoundingClientRect()
    return {
      x: ((clientX - b.left) / b.width) * width - width / 2 + 15,
      y: (((clientY - b.top) / b.height) * height - height / 2 + cos * aimPlane) / sin + 8.5,
    }
  }
  screen(p: Point, h = aimPlane) {
    return {
      x: (p.x - 15 + width / 2) * this.px,
      y: ((p.y - 8.5) * sin + height / 2 - h * cos) * this.px,
    }
  }
  scene(game: Game) {
    if (this.renderer) this.renderer.domElement.hidden = game.phase === 'menu' || this.fast
    this.onRailway = !!game.freight
    this.rolling.width = this.rolling.height = 0
    disposeTree(this.dynamic)
    this.trackDistance = []
    this.trackTick = 0
    this.tracks.width = this.tracks.width
    this.tanks = []
    this.splats = []
    this.settled = 0
    this.effects = []
    this.particles = []
    this.panels = []
    this.shots.clear()
    this.mines.clear()
    this.shake = 0
    this.clock = 0
    this.worldLayer.style.transform = ''
    this.fx.getContext('2d')!.clearRect(0, 0, this.fx.width, this.fx.height)
    if (game.phase === 'menu') {
      this.renderer?.clear()
      return
    }
    this.panels = game.walls
      .filter((w) => w.soft && !w.gone)
      .map((w) => ({ w, fall: 0 }))
    lights(this.dynamic, false)
  }
  remove(obj: T.Object3D) {
    obj.removeFromParent()
    disposeTree(obj)
  }
  private splat(f: FX, game: Game) {
    const splat = group(this.dynamic, f.x - 15, 0.015, f.y - 8.5)
    for (let i = 0; i < 6; i++)
      ball(
        splat,
        splatColor(f, game),
        (randomFX() - 0.5) * 1.11,
        0,
        (randomFX() - 0.5) * 0.86,
        0.21 + randomFX() * 0.23,
        0.044 + randomFX() * 0.05,
        0.25,
        8,
      )
    shadow(splat, 0, 0, 1.99, 1.66, 0.35)
    batch(splat)
  }
  burst(f: FX, game: Game) {
    const big = f.type === 'boom' || f.type === 'blast' || f.type === 'crack'
    if (f.type === 'place' || f.type === 'beep') return
    const fire = f.type === 'fire'
    this.shake = Math.max(this.shake, big ? 0.226 : fire ? (f.kind === 'blue' ? 0.086 : 0.038) : 0.055)
    this.effects.push({ ...f, time: 0, life: big ? 0.44 : 0.153 })
    const paint = splatColor(f, game)
    if (big && f.type !== 'blast') {
      this.splats.push(f)
    }
    const count = big ? (this.fast ? 12 : 19) : fire ? 3 : 2
    for (let i = 0; i < count; i++) {
      const smoke = i % 3 === 0 || fire
      const obj = group(this.dynamic, f.x - 15, fire ? 1 : 0.58, f.y - 8.5)
      const a = randomFX() * 6.28,
        v = smoke ? randomFX() * 1.85 + 0.5 : 1.56 + randomFX() * 3
      const size =
        (smoke ? 0.174 : 0.093) * (randomFX() + 0.57) * (f.type === 'boom' ? 2.7 : big ? 1.9 : 1)
      // Performance stamps these from a sheet and needs only the position.
      if (!this.fast) {
        if (smoke) ball(obj, i % 2 ? '#ffeed3' : '#e8c9a7', 0, 0, 0, 0.98, 0.98, 1.02, 12, 0.052)
        else bar(obj, big ? paint : '#ffb72f', 0, 0, 0, 1.71, 1.48, 1.56, 0.52, 0.076, 2)
      }
      const life = (big ? 0.54 : 0.16) * (randomFX() * 0.55 + 0.79)
      this.particles.push({
        frame: smoke
          ? 6
          : big
            ? f.type === 'crack'
              ? 5
              : f.kind
                ? Math.max(0, (colors as readonly string[]).indexOf(f.kind === 'blue' ? chips[game.paint(f.seat)] : f.kind))
                : 7
            : 7,
        obj,
        vx: Math.cos(a) * v,
        vz: Math.sin(a) * v,
        vy: (smoke ? 0.93 : 2.5 + randomFX() * 4) * (big ? 1 : 0.57),
        life,
        total: life,
        size,
        smoke,
      })
    }
  }
  updateParts(dt: number) {
    for (const q of this.particles) {
      q.life -= dt
      if (q.life <= 0) {
        this.remove(q.obj)
        continue
      }
      const p = q.obj.position
      p.x += q.vx * dt
      p.z += q.vz * dt
      p.y += q.vy * dt
      if (!q.smoke) {
        q.vy -= 19 * dt
        if (p.y < 0.12) {
          p.y = 0.12
          q.vy = Math.abs(q.vy) * 0.41
        }
        q.obj.rotation.x += dt * 8
        q.obj.rotation.z += dt * 6
      }
      // Smoke changes shape in discrete frames, separate from smooth vehicle motion.
      const time = q.smoke ? Math.ceil(q.life * 18) / 18 : q.life
      q.obj.scale.setScalar(
        q.size * clamp(time / (q.total * 0.59), 0.01, 1) * (q.smoke ? 1 + (q.total - time) * 1.63 : 1),
      )
    }
    this.particles = this.particles.filter((q) => q.life > 0)
  }
  ordnance(game: Game) {
    const shots = new Set(game.shots)
    const mines = new Set(game.mines)
    for (const [s, g] of this.shots)
      if (!shots.has(s)) {
        this.remove(g)
        this.shots.delete(s)
      }
    for (const [m, g] of this.mines)
      if (!mines.has(m)) {
        this.remove(g)
        this.mines.delete(m)
      }
    for (const s of game.shots) {
      let g = this.shots.get(s)
      if (!g) {
        g = group(this.dynamic)
        pellet(g, !game.byPlayer(s.owner), 0.78)
        shadow(g, 0.028, 0, 0.79, 0.396, 0.64)
        this.shots.set(s, g)
      }
      g.position.set(s.x - 15, 0, s.y - 8.5)
      g.rotation.y = -Math.atan2(s.vy, s.vx)
    }
    for (const m of game.mines) {
      let g = this.mines.get(m)
      if (!g) {
        g = group(this.dynamic, m.x - 15, 0, m.y - 8.5)
        ball(g, '#443334', 0, 0.137, 0, 0.388, 0.202, 0.385)
        torus(g, '#ffb331', 0, 0.24, 0, 0.287, 0.052).rotation.x = -Math.PI / 2
        ball(g, '#fe331f', 0, 0.332, 0, 0.177, 0.132, 0.177)
        shadow(g, 0, 0, 1.26, 1, 0.77)
        this.mines.set(m, g)
      }
      g.visible = !game.freight?.covers(m)
      g.children[2].scale.setScalar(1 + Math.sin(m.ttl * (m.ttl < 1.2 ? 31 : 12)) * 0.26)
    }
  }
  pressTracks(game: Game) {
    const c = this.tracks.getContext('2d')!,
      p = this.px
    // Fade old impressions in small batches without storing a trail of objects.
    if (game.tick > this.trackTick + 48) {
      this.trackTick = game.tick
      c.globalCompositeOperation = 'destination-out'
      c.fillStyle = 'rgba(0,0,0,.17)'
      c.fillRect(0, 0, this.tracks.width, this.tracks.height)
      c.globalCompositeOperation = 'source-over'
    }
    for (const t of game.tanks) {
      if (!t.alive) continue
      // Sample each tread independently, including turns in place. Interpolate
      // between frames so the pattern stays evenly spaced on slower devices.
      for (const side of [-0.56, 0.56]) {
        const id = t.id * 2 + Number(side > 0)
        const x = t.x - Math.sin(t.body) * side,
          y = t.y + Math.cos(t.body) * side
        const mark = (this.trackDistance[id] ??= { x, y, angle: t.body })
        const length = Math.hypot(x - mark.x, y - mark.y)
        if (length < 0.18) continue
        const dx = (x - mark.x) / length,
          dy = (y - mark.y) / length
        const da = Math.atan2(Math.sin(t.body - mark.angle), Math.cos(t.body - mark.angle)) / length
        for (let distance = 0.18; distance <= length; distance += 0.18) {
          mark.x += dx * 0.18
          mark.y += dy * 0.18
          mark.angle += da * 0.18
          const a = this.screen(mark, 0)
          c.save()
          c.translate(a.x, a.y)
          c.scale(p, p * sin)
          c.rotate(mark.angle)
          c.fillStyle = game.stage < 5 ? 'rgba(245,225,175,.19)' : 'rgba(87,34,12,.27)'
          c.fillRect(-0.05, -0.16, 0.091, 0.32)
          c.fillStyle = 'rgba(255,233,191,.19)'
          c.fillRect(0.041, -0.16, 0.028, 0.32)
          c.restore()
        }
      }
    }
  }
  render(game: Game, dt: number) {
    this.pressTracks(game)
    this.clock += dt
    for (const f of game.events) this.burst(f, game)
    for (const panel of this.panels)
      if (panel.w.gone && panel.fall < 1) {
        panel.fall = Math.min(1, panel.fall + dt * 4.7)
      }
    // Fast draws the turntable sheets. Allocate the detailed sculptures only
    // when the player first renders this room in Fine, including mid-run.
    if (!this.fast) this.renderModels(game)
    this.updateParts(dt)
    const amount = game.save.shake * 0.01 * this.shake
    const x = Math.cos(this.clock * 165) * amount,
      y = Math.sin(this.clock * 117) * amount * 0.87
    this.worldLayer.style.transform =
      amount > 0.002 ? 'translate(' + (x / width) * 100 + '%,' + (y / height) * 100 + '%)' : ''
    this.shake *= Math.exp(-dt * 17)
    if (this.renderer) {
      this.renderer.domElement.hidden = this.fast
      if (!this.fast) this.renderer.render(this.dynamic, camera)
    }
    this.draw(game, dt)
  }
  renderModels(game: Game) {
    if (!this.tanks.length)
      this.tanks = game.tanks.map((t) =>
        model(
          this.dynamic,
          t.kind,
          t.kind === 'blue' ? coats[game.paint(t.seat)] : undefined,
        ),
      )
    for (const panel of this.panels) {
      const k = 1 - panel.fall
      if (k && !panel.g) {
        panel.g = brick(this.dynamic, panel.w, game.level.biome)
        panel.g.position.x -= 15
        panel.g.position.z -= 8.5
      }
      if (!panel.g) continue
      panel.g.visible = !!k
      if (k) panel.g.scale.set(k ** 0.28, k ** 1.6, k ** 0.28)
    }
    for (; this.settled < this.splats.length; this.settled++)
      if (!this.onRailway) this.splat(this.splats[this.settled], game)
    for (const t of game.tanks) {
      const m = this.tanks[t.id]
      m.whole.visible = t.alive
      if (t.kind === 'king') m.whole.scale.setScalar(1.16)
      if (!t.alive) continue
      m.whole.position.set(t.x - 15, Math.sin(t.distance * 16) * 0.012, t.y - 8.5)
      m.body.rotation.y = -t.body
      m.head.rotation.y = -t.aim
      m.muzzle.scale.x = barrelScale(t, game)
      m.head.scale.set(1, 1 + t.recoil * 0.127, 1 + t.recoil * 0.13)
      m.body.scale.y = 1 - t.recoil * 0.075
      m.head.position.y = 0.72 - t.recoil * 0.069
    }
    this.ordnance(game)
  }
  // Orthographic turntable frames for software graphics. Only this display
  // path quantizes angles. Simulation and mouse coordinates stay continuous.
  drawSheets(c: CanvasRenderingContext2D, game: Game) {
    const p = this.px
    function stamp(name: string, frame: number, x: number, y: number, w = 1, h = w) {
      const img = sheets.get(name)
      if (!img?.naturalWidth || w <= 0 || h <= 0) return
      const sx = (frame % columns) * sheetSize,
        sy = Math.floor(frame / columns) * sheetSize
      if (name === 'king') {
        w *= 1.16
        h *= 1.16
      }
      const a = units * p * w,
        b = units * p * h
      c.drawImage(img, sx, sy, sheetSize, sheetSize, x - a * 0.5, y - b * pivot, a, b)
    }
    const sheets = this.sheets
    c.imageSmoothingEnabled = true
    for (const { w, fall } of this.panels) {
      const a = this.screen({ x: w.x + w.w * 0.5, y: w.y + w.h * 0.5 }, 0)
      stamp('extras', blockSlot(w.w, w.h), a.x, a.y, (1 - fall) ** 0.28, (1 - fall) ** 1.6)
    }
    for (const m of game.mines) {
      if (game.freight?.covers(m)) continue
      const a = this.screen(m, 0)
      stamp('extras', 8, a.x, a.y, 1 + 0.057 * Math.sin(m.ttl * 20))
    }
    const turn = (a: number, n: number) => ((Math.round((a * n) / (Math.PI * 2)) % n) + n) % n
    for (const t of game.active.sort((a, b) => a.y - b.y)) {
      const a = this.screen(t, Math.sin(t.distance * 16) * 0.013)
      const retract = 1 - barrelScale(t, game)
      const sheet = t.kind === 'blue' ? coat(game.paint(t.seat)) : t.kind
      stamp(sheet, turn(t.body, 32), a.x, a.y, 1, 1 - 0.047 * t.recoil)
      c.save()
      c.translate(a.x, a.y - 1.06 * p * cos)
      c.scale(1, sin)
      c.rotate(t.aim)
      c.beginPath()
      c.rect(-2 * p, -2 * p, (2 + 1.41 * (1 - retract)) * p, 4 * p)
      c.clip()
      c.rotate(-t.aim)
      c.scale(1, 1 / sin)
      c.translate(-a.x, -a.y + 1.06 * p * cos)
      stamp(
        sheet,
        32 + turn(t.aim, 96),
        a.x - retract * p * 0.49 * Math.cos(t.aim),
        a.y - retract * sin * p * 0.49 * Math.sin(t.aim),
        1 - 0.38 * retract,
        1 - 0.24 * retract,
      )
      c.restore()
    }
    for (const s of game.shots) {
      const base = this.screen(s, 0),
        a = this.screen(s)
      const rotation = Math.atan2(s.vy * sin, s.vx)
      c.save()
      c.fillStyle = 'rgba(49,24,8,.31)'
      c.beginPath()
      c.ellipse(base.x, base.y, 0.258 * p, 0.109 * p, rotation, 0, Math.PI * 2)
      c.fill()
      c.translate(a.x, a.y)
      c.rotate(rotation)
      stamp('extras', game.byPlayer(s.owner) ? 9 : 10, 0, 0, Math.hypot(s.vx, s.vy * sin) / Math.hypot(s.vx, s.vy), 1)
      c.restore()
    }
    for (const q of this.particles) {
      const pos = q.obj.position,
        a = this.screen({ x: pos.x + 15, y: pos.z + 8.5 }, pos.y)
      c.save()
      c.translate(a.x, a.y)
      c.rotate(q.obj.rotation.z)
      stamp('extras', q.frame, 0, 0, q.obj.scale.x)
      c.restore()
    }
  }
  // One frame of a baked sheet, for drawing outside the table.
  sprite(c: CanvasRenderingContext2D, name: string, frame: number, x: number, y: number, p: number, size = 1) {
    const img = this.loaded(name)
    if (!img || size <= 0) return
    const a = units * p * size
    c.drawImage(
      img,
      (frame % columns) * sheetSize,
      Math.floor(frame / columns) * sheetSize,
      sheetSize,
      sheetSize,
      x - a / 2,
      y - a * pivot,
      a,
      a,
    )
  }
  loaded(name: string) {
    const img = this.sheets.get(name)
    return img?.naturalWidth ? img : undefined
  }
  tankAt(c: CanvasRenderingContext2D, paint: number, x: number, y: number, p: number, body: number, aim: number, topper?: string) {
    const turn = (a: number, n: number) => ((Math.round((a * n) / (Math.PI * 2)) % n) + n) % n
    this.sprite(c, coat(paint), turn(body, 32), x, y, p)
    this.sprite(c, coat(paint), 32 + turn(aim, 96), x, y, p)
    const hat = topper && this.loaded(topper)
    if (hat) c.drawImage(hat, x - 0.62 * p, y - (1.75 * cos + 0.57) * p, p * 1.24, p * 1.24)
  }
  // A flat picture of the table without the players on it.
  still(game: Game) {
    const players = game.players,
      alive = players.map((t) => t.alive),
      events = game.events
    game.events = []
    for (const t of players) t.alive = false
    this.render(game, 0)
    const out = document.createElement('canvas')
    out.width = this.fx.width
    out.height = this.fx.height
    const c = out.getContext('2d')!
    for (const layer of this.worldLayer.children)
      if ((layer instanceof HTMLImageElement || layer instanceof HTMLCanvasElement) && !layer.hidden && layer.width)
        c.drawImage(layer, 0, 0, out.width, out.height)
    players.forEach((t, i) => (t.alive = alive[i]))
    this.render(game, 0)
    game.events = events
    return out
  }
  private drawFloorProps(c: CanvasRenderingContext2D, game: Game) {
    const p = this.px
    // A mine about to go off shows how far it reaches, walls included.
    for (const m of game.mines)
      if (m.ttl < 1.23) {
        const a = this.screen(m, 0),
          near = this.screen({ x: 0, y: 0 }, 0),
          far = this.screen({ x: 30, y: 17 }, 0)
        c.save()
        c.beginPath()
        c.rect(near.x, near.y, far.x - near.x, far.y - near.y)
        c.clip()
        c.beginPath()
        c.ellipse(a.x, a.y, MINE_BLAST * p, MINE_BLAST * p * sin, 0, 0, Math.PI * 2)
        c.fillStyle = 'rgba(255,97,11,.1)'
        c.fill()
        c.strokeStyle = Math.cos(m.ttl * 30) > 0 ? 'rgba(255,243,152,.6)' : 'rgba(255,97,11,.5)'
        c.lineWidth = 0.07 * p
        c.stroke()
        c.restore()
      }
    if (this.fast || game.freight) {
      for (const f of this.splats) {
        const a = this.screen(f, 0)
        c.fillStyle = f.kind ? splatColor(f, game) : f.type === 'crack' ? '#b95b32' : '#cf8540'
        for (let i = 0; i < 5; i++) {
          c.beginPath()
          c.ellipse(
            a.x + Math.sin(i * 3.4) * p * 0.41,
            a.y + Math.cos(i * 4.7) * p * 0.22,
            0.34 * p,
            0.185 * p,
            i * 0.62,
            0,
            Math.PI * 2,
          )
          c.fill()
        }
      }
    }
    if (game.freight) {
      const a = this.screen({ x: 0, y: 0 }, 0)
      c.save()
      c.translate(a.x, a.y)
      c.scale(p, p * sin)
      railway(c, game.freight)
      c.restore()
    }
  }
  draw(game: Game, dt: number) {
    const c = this.fx.getContext('2d')!,
      p = this.px,
      w = this.fx.width,
      h = this.fx.height
    c.clearRect(0, 0, w, h)
    if (game.stage >= 20) {
      c.save()
      c.globalCompositeOperation = 'screen'
      for (const x of [-1.74, 31.74])
        for (const z of [3, 13.9]) {
          if ((x < 0) !== (z < 8)) continue
          const a = this.screen({ x, y: z }, 0.9)
          const g = c.createRadialGradient(a.x, a.y, 0, a.x, a.y, p * 4.6)
          g.addColorStop(0, '#ff9f3ff0')
          g.addColorStop(0.3, '#ff591866')
          g.addColorStop(1, '#dd290000')
          c.fillStyle = g
          c.globalAlpha = 0.89 + 0.1 * Math.sin(this.clock * 6 + z)
          c.fillRect(a.x - p * 5, a.y - p * 5, p * 10, p * 10)
          for (let k = 0; k < 12; k++) {
            const f = (k * 0.734 + this.clock * 0.28) % 1
            c.fillStyle = '#ffc46a'
            c.globalAlpha = (1 - f) * 0.9
            c.beginPath()
            c.arc(a.x + Math.sin(k * 36 + f * 3) * p * 0.69, a.y + (1.4 - f * 3.8) * p, 0.033 * p, 0, 7)
            c.fill()
          }
        }
      c.restore()
    }
    // WebGL tanks sit on their own canvas. Anything they drive over or behind
    // belongs on the layer below it.
    const under =
      !this.fast && (game.freight || game.wheels.length || game.walls.some((x) => x.rail))
    if (under) {
      if (this.rolling.width !== w || this.rolling.height !== h) {
        this.rolling.width = w
        this.rolling.height = h
      }
      this.rolling.getContext('2d')!.clearRect(0, 0, w, h)
    } else if (this.rolling.width) this.rolling.width = this.rolling.height = 0
    const low = under ? this.rolling.getContext('2d')! : c
    for (const wheel of game.wheels) {
      const a = this.screen(wheel, 0)
      low.save()
      low.translate(a.x, a.y)
      low.scale(p, p * sin)
      const arc = (
        offset: number,
        r: number,
        weight: number,
        color: string,
        start = -0.95,
        end = 0.95,
      ) => {
        low.beginPath()
        low.arc(0, offset, r, wheel.angle + start, wheel.angle + end)
        low.lineCap = 'round'
        low.lineWidth = weight
        low.strokeStyle = color
        low.stroke()
      }
      for (let j = 0; j < 16; j++) {
        const u = (j * Math.PI) / 8
        arc(0, 3.37, 0.09, wheel.clock % 540 >= 330 ? '#ffe895' : '#b58a55', u, u + 0.115)
      }
      low.shadowColor = '#140e20ca'
      low.shadowBlur = p * 0.31
      low.shadowOffsetY = p * 0.24
      arc(0, 2.14, 0.91, '#141932')
      low.shadowColor = 'transparent'
      for (let j = 1; j <= 9; j++) arc(-0.05 * j, 2.14, 0.9, j === 3 ? '#bc8735' : '#263e69')
      arc(-0.49, 2.14, 0.89, '#edc16e')
      arc(-0.49, 2.14, 0.78, '#456b9d')
      arc(-0.49, 2.14, 0.62, '#294678')
      arc(-0.49, 2.14, 0.45, '#243861')
      for (let j = -4; j <= 4; j++) {
        const u = wheel.angle + j * 0.21
        low.save()
        low.translate(2.14 * Math.cos(u), 2.14 * Math.sin(u) - 0.49)
        low.rotate(u + 0.785)
        low.fillStyle = j % 2 ? '#f3deb6' : '#deac50'
        low.fillRect(-0.082, -0.082, 0.164, 0.164)
        low.restore()
      }
      low.restore()
    }
    this.drawFloorProps(low, game)
    for (const wall of game.walls)
      if (wall.rail) {
        const at = this.screen(wall, 0.72)
        ruler(low, wall, at.x, at.y, p)
      }
    if (this.fast) this.drawSheets(c, game)
    c.lineCap = 'round'
    const ring = (x: number, y: number, r: number, color: string, line: number, aspect = 1) => {
      c.beginPath()
      c.strokeStyle = color
      c.lineWidth = line
      c.ellipse(x, y, r, r * aspect, 0, 0, Math.PI * 2)
      c.stroke()
    }
    for (const e of this.effects) {
      const a = e.time / e.life,
        big = e.life > 0.25,
        center = this.screen(e, 0.98)
      const r =
        (e.type === 'blast'
          ? MINE_BLAST * (0.55 + 0.45 * a)
          : big
            ? 0.58 + a * 1.08
            : 0.26 + a * 0.38) * p
      c.save()
      c.translate(center.x, center.y)
      c.globalAlpha = 1 - a
      if (!big || a < 0.51) {
        c.rotate(e.dir || 0)
        for (let j = 0; j < 2; j++) {
          c.fillStyle = j ? '#ffffdc' : '#ffb018'
          c.beginPath()
          for (let i = 0; i < 14; i++) {
            const l = (i % 2 ? 0.33 : 1) * r * (1 - j * 0.32)
            c.lineTo(Math.cos(i * 0.448799) * l, Math.sin(i * 0.448799) * l)
          }
          c.fill()
        }
      }
      c.restore()
      e.time += dt
    }
    this.effects = this.effects.filter((e) => e.time < e.life)
    // Only restore the projected silhouettes facing the player. Never
    // re-sample the floor around the pressed edges or cover a tank in front.
    const cover = this.sheets.get('cover' + game.stage)
    if (cover?.naturalWidth) {
      const edge = this.screen({ x: 0, y: 17 }, 1)
      c.save()
      c.beginPath()
      c.rect(0, edge.y, w, this.fx.height - edge.y)
      c.rect(0, 0, edge.x + 0.07 * p, edge.y)
      c.rect(w - edge.x - 0.07 * p, 0, edge.x + 0.07 * p, edge.y)
      for (const wall of game.walls) {
        if (wall.freight || wall.rail || wall.pit || wall.soft || wall.gone) continue
        // A tank touching the front face must remain above the whole lip.
        // Clip the upper band only around vehicles behind this wall.
        const a = this.screen(wall, 1.1)
        for (const t of game.tanks) {
          if (!t.alive || t.y >= wall.y || t.y < wall.y - 2.2) continue
          const left = Math.max(t.x - 1.55, wall.x - 0.1)
          const right = Math.min(t.x + 1.55, wall.x + wall.w + 0.1)
          // The lip's own art leaves room for a cracked brick standing behind it.
          const brick = game.walls.some(
            (b) =>
              b.soft &&
              !b.gone &&
              Math.abs(b.y + b.h - wall.y) < 0.2 &&
              b.x < right &&
              b.x + b.w > left,
          )
          if (right > left && !brick)
            c.rect(
              a.x + (left - wall.x) * p,
              a.y,
              (right - left) * p,
              Math.min(wall.h * sin + 0.29, 1.32) * p,
            )
        }
      }
      c.clip()
      c.drawImage(cover, 0, 0, w, this.fx.height)
      c.restore()
    }
    if (game.freight) {
      const a = this.screen({ x: 0, y: 0 }, 0)
      c.save()
      c.translate(a.x, a.y)
      c.scale(p, p * sin)
      railway(c, game.freight, true)
      c.restore()
    }
    if (this.fast)
      for (const wall of game.walls) {
        if (
          !wall.soft ||
          wall.gone ||
          !game.active.some(
            (t) => t.y < wall.y && Math.abs(t.x - wall.x - wall.w / 2) < wall.w / 2 + 1.5,
          )
        )
          continue
        const img = this.sheets.get('extras'),
          slot = blockSlot(wall.w, wall.h)
        const a = this.screen({ x: wall.x + wall.w / 2, y: wall.y + wall.h / 2 }, 0)
        if (img?.naturalWidth)
          c.drawImage(
            img,
            (slot % columns) * sheetSize,
            sheetSize,
            sheetSize,
            sheetSize,
            a.x - (units * p) / 2,
            a.y - units * p * pivot,
            units * p,
            units * p,
          )
      }
    const item = game.item
    if (item && !game.taken) {
      const a = this.screen({ x: item[1], y: item[2] }, 0.38 + Math.sin(this.clock * 4) * 0.07)
      const img = this.sheets.get('piece' + itemIndex[item[0] as keyof typeof itemIndex])
      c.save()
      c.shadowColor = '#43190588'
      c.shadowBlur = p * 0.09
      c.shadowOffsetY = 0.17 * p
      if (img?.naturalWidth) c.drawImage(img, a.x - 0.71 * p, a.y - 0.71 * p, p * 1.42, p * 1.42)
      c.restore()
    }
    for (const t of game.players)
      if (game.pockets[t.seat ?? 0]?.shield) {
        const a = this.screen(t)
        ring(a.x, a.y, p * 1.29, '#95f3ff', 0.06 * p, 0.86)
      }
    if (game.player.alive && game.hat) {
      const a = this.screen(game.player, 1.75)
      const hat = this.sheets.get('piece' + hatPiece(game.hat))
      if (hat?.naturalWidth) {
        c.save()
        c.shadowColor = '#23150970'
        c.shadowBlur = 0.05 * p
        c.shadowOffsetY = 0.07 * p
        c.drawImage(hat, a.x - 0.62 * p, a.y - 0.57 * p, p * 1.24, p * 1.24)
        c.restore()
      }
    }
    for (const m of game.mines)
      if (m.ttl < 1.23) {
        const v = this.screen(m, 0.4)
        c.fillStyle = Math.cos(m.ttl * 30) > 0 ? '#fff398' : '#ff610b'
        c.beginPath()
        c.arc(v.x, v.y, 0.13 * p, 0, 2 * Math.PI)
        c.fill()
        c.globalAlpha = 1
      }
    for (const s of game.shots) {
      const v = this.screen(s, 0.78),
        len = Math.hypot(s.vx, s.vy)
      for (let j = 0; j < (s.hot ? 6 : 3); j++) {
        c.globalAlpha = 0.85 - j * (s.hot ? 0.13 : 0.245)
        c.strokeStyle = s.hot
          ? j < 2
            ? '#ffef43'
            : '#ff5016'
          : s.bounces === 2
            ? '#bc89ff'
            : game.byPlayer(s.owner)
              ? '#fff5d7'
              : '#ffdd8b'
        c.lineWidth = (s.hot ? 0.17 - 0.028 * j : 0.092 - 0.018 * j) * p
        c.beginPath()
        for (const off of [0.34, 0.485]) {
          const k = ((j * 0.237 + off) * p) / len
          c.lineTo(v.x - s.vx * k, v.y - s.vy * k * sin)
        }
        c.stroke()
      }
    }
    c.globalAlpha = 1
    for (const t of game.players) {
      if (!t.alive) continue
      const seat = t.seat ?? 0
      if (this.sights[seat] && game.phase === 'play') {
        const dx = Math.cos(t.aim),
          dy = Math.sin(t.aim),
          limit = trace(t, dx, dy, game.walls, 0.16, 6).t
        for (let j = 1.75; j < limit; j += 0.55) {
          const a = this.screen({ x: t.x + dx * j, y: t.y + dy * j })
          c.beginPath()
          c.arc(a.x, a.y, 0.071 * p, 0, Math.PI * 2)
          c.fillStyle = '#fff7c9'
          c.strokeStyle = '#392207ab'
          c.lineWidth = 0.07 * p
          c.stroke()
          c.fill()
        }
      }
      const a = this.screen(t, 0)
      c.save()
      c.translate(
        a.x,
        Math.max(
          0.65 * p,
          a.y - p * ((game.hat && !seat ? 2.15 : 1.57) + Math.sin(this.clock * 4) * 0.038),
        ),
      )
      c.scale(p, p)
      c.lineJoin = 'round'
      // Two players also get a number, so color is never the only clue.
      if (game.crew > 1) {
        c.beginPath()
        c.roundRect(-0.34, -0.62, 0.68, 0.66, 0.16)
        c.moveTo(-0.16, 0.03)
        c.lineTo(0.16, 0.03)
        c.lineTo(0, 0.25)
        c.closePath()
        c.fillStyle = coats[game.paint(seat)]
        c.strokeStyle = '#fff3d6'
        c.lineWidth = 0.13
        c.stroke()
        c.fill()
        c.fillStyle = '#fff'
        c.strokeStyle = '#2b1c16'
        c.lineWidth = 0.1
        c.font = '800 0.58px Outfit, sans-serif'
        c.textAlign = 'center'
        c.strokeText(String(seat + 1), 0, -0.085)
        c.fillText(String(seat + 1), 0, -0.085)
        c.restore()
        continue
      }
      c.lineWidth = 0.095
      c.strokeStyle = '#493120'
      c.beginPath()
      c.moveTo(-0.202, 0)
      c.lineTo(0.202, 0)
      c.lineTo(0, 0.269)
      c.closePath()
      c.stroke()
      c.strokeStyle = '#ffde48'
      c.lineWidth = 0.035
      c.stroke()
      c.fillStyle = '#ffe968'
      c.fill()
      c.restore()
    }
    const snow = game.level.biome === 'snow'
    if (snow || game.level.biome === 'rain') {
      const time = Math.floor(this.clock * 24) / 24
      c.strokeStyle = snow ? '#fff' : '#daeeff'
      for (let i = 0; i < (snow ? 68 : 126); i++) {
        const x = ((i * 0.61471 + 2 + Math.sin(time + i) * 0.015) % 1) * w
        const y = ((i * 0.4734 + time * (snow ? 0.115 : 1.11) * (1 + (i % 6) * 0.09)) % 1) * h
        c.globalAlpha = snow ? 0.56 : 0.28
        c.lineWidth = p * (snow ? 0.046 : 0.021)
        c.beginPath()
        c.moveTo(x, y)
        c.lineTo(x - (snow ? 0 : 0.052) * p, y + (snow ? 0.01 : 0.26) * p)
        c.stroke()
      }
      c.globalAlpha = 1
    }

    if (game.wave === 2 && game.health > 0) {
      c.save()
      c.textAlign = 'center'
      c.translate(w / 2, 0.76 * p)
      c.scale(p, p)
      c.beginPath()
      c.roundRect(-2.22, -0.59, 4.44, 1.18, 0.48)
      c.fillStyle = '#21192a'
      c.fill()
      c.lineWidth = 0.065
      c.strokeStyle = '#f1bc66'
      c.stroke()
      c.font = 'bold 1.03px sans-serif'
      c.shadowColor = '#090913'
      c.shadowBlur = p * 0.12
      for (let j = 0; j < 3; j++) {
        c.fillStyle = j < game.health ? '#ffb647' : '#6b5966'
        c.fillText('♥', (j - 1) * 1.18, 0.36)
      }
      c.restore()
      c.save()
      const boss = game.tanks[game.waveEnd]
      const a = this.screen(boss, 1.3)
      c.translate(a.x, a.y)
      c.scale(p, p)
      for (let j = 0; j < 3 - game.health; j++) {
        c.rotate(j ? 2.5 : 0.2)
        c.beginPath()
        c.moveTo(-0.26, 0.12)
        c.lineTo(-0.5, 0.24)
        c.lineTo(-0.4, 0.34)
        c.lineTo(-0.66, 0.5)
        c.strokeStyle = '#ffbb54'
        c.lineWidth = 0.055
        c.stroke()
      }
      if (game.armor > 0) {
        c.globalAlpha = game.armor / 135
        c.fillStyle = '#ffe499'
        c.beginPath()
        c.arc(0, 0, 0.72, 0, 7)
        c.fill()
      }
      c.restore()
    }
    if (game.grace > 0) {
      const remaining = game.grace,
        length = game.wave === 2 ? 300 : 240
      const fade = Math.min(1, (length - remaining) / 45, remaining / 45)
      c.save()
      c.globalAlpha = fade
      c.fillStyle = '#110e20a6'
      c.fillRect(0, 0, w, h)
      c.translate(w / 2, h / 2)
      c.scale(p, p)
      const ink = c.createLinearGradient(-16, 0, 16, 0)
      ink.addColorStop(0, '#141322')
      ink.addColorStop(0.5, '#422538')
      ink.addColorStop(1, '#141322')
      c.fillStyle = ink
      c.fillRect(-18, -1.55, 36, 3.1)
      c.fillStyle = '#d79e4e'
      for (const sign of [-1, 1]) c.fillRect(-18 * fade, sign * 1.52, 36 * fade, 0.043)
      c.textAlign = 'center'
      c.fillStyle = '#ffdf9c'
      const royal = game.wave === 2
      for (const side of [-1, 1]) {
        c.save()
        c.scale(side, 1)
        const x = royal ? 7.9 : 4.5
        for (let j = 0; j < 3; j++) {
          c.save()
          c.translate(x + j * 0.56, 0)
          c.rotate(Math.PI / 4)
          c.fillStyle = ['#ffc366', '#c07e43', '#854930'][j]
          c.fillRect(-0.14, -0.14, 0.28, 0.28)
          c.restore()
        }
        c.restore()
      }
      if (royal) {
        const crown = this.sheets.get('piece15')
        if (crown?.naturalWidth) c.drawImage(crown, -1.73, -4.1, 3.46, 3.46)
      }
      c.font = '1.32px Block'
      c.fillText(game.wave === 2 ? 'THE SOVEREIGN' : 'WAVE 2', 0, 0.46)
      c.restore()
    }
  }
}
