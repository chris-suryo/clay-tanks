import { cleanName, checkpointFree } from './records'
import { devMode } from './save'
import { sin } from './lens'
import { Pad, MenuStick, unsupportedPad } from './pad'
import { clearLog, share, download, log, pairing, approvedPractice } from './lab'
import './style.css'
import { TouchControls, coarse } from './touch'
import { Game, STEP, idle } from './game'
import { levels } from './levels'
import { available, load, persist, initial, key as saveKey } from './save'
import { controls, art, overlay, hud, type Device, type Panel } from './ui'
import { View } from './view'
import { Foley } from './sound'
const pad = new Pad()
const menuStick = new MenuStick()
const el = (id: string) => document.getElementById(id)!
const field = el('field'),
  ui = el('ui'),
  status = el('hud'),
  bg = el('bg') as HTMLImageElement
let notice = 0
function say(s: string) {
  el('notice').textContent = s
  clearTimeout(notice)
  notice = window.setTimeout(() => (el('notice').textContent = ''), 3400)
}
let unsaved = false
function save() {
  const failed = !persist(settings)
  if (failed && !unsaved) say('Can’t save in this browser. Progress lasts until you close the tab.')
  unsaved = failed
}
function setup() {
  try {
    return new View(field, el('world'), el('fx') as HTMLCanvasElement)
  } catch (e) {
    ui.innerHTML =
      '<div class="shade"><div class="card"><h1>Couldn’t start</h1><p>Reload the page, or try another browser.</p></div></div>'
    throw e
  }
}
const view = setup()
// Resolve device defaults before reading legacy, inaccessible or malformed saves.
if (view.software() || coarse.matches) initial.quality = 'fast'
if (matchMedia('(prefers-reduced-motion: reduce)').matches) initial.shake = 0
const settings = load(),
  sound = new Foley(settings, say)
if (!view.renderer) settings.quality = 'fast'
const game = new Game(settings, save)
const input = idle(),
  keys = new Set<string>()
let pointer: { x: number; y: number } | undefined
let tab = 'audio'
let device: Device = coarse.matches ? 'touch' : 'keys',
  screen = '',
  shown = 0,
  opened = '',
  origin: Panel = 'main'
// One entry per deliberate press. A tap also keeps its own target.
const presses: { aim?: typeof pointer }[] = []
let panel: Panel = 'main',
  scene = -2,
  lastPhase = '',
  delay = 0,
  last = performance.now(),
  acc = 0,
  loadFailed = false,
  ready = false
let refused = false
let frames = 0,
  auto = 0,
  count = 0
const playing = () => game.phase === 'play' && !game.paused
const touch = new TouchControls(
  field,
  playing,
  () => {
    if (settings.twin) {
      pointer = undefined
      sound.wake()
      return
    }
    presses.push({ aim: touch.aim((x, y) => view.world(x, y)) })
    pointer = undefined
    sound.wake()
  },
  () => blur(),
  () => settings.twin,
  () => count > 0,
)
function resetInput() {
  touch.reset()
  pointer = undefined
  keys.clear()
  input.x = input.y = 0
  presses.length = 0
  input.fire = input.mine = input.detonate = false
  pad.blocked = true
  acc = 0
}
function resize() {
  view.resize(settings.quality === 'fast')
  if (ready && game.phase !== 'menu') view.render(game, 0)
}
// The briefing stays interactive while the table and tank sheets load.
// Only Start is gated. A failed request can be retried without losing a run.
function updateStart() {
  if (game.phase !== 'brief') return
  const button = ui.querySelector<HTMLButtonElement>('[data-action="next"]')
  if (!button) return
  button.disabled = !ready && !loadFailed
  button.textContent = ready ? 'Start' : loadFailed ? 'Retry loading' : 'Loading…'
  if (device === 'pad' && !ui.contains(document.activeElement)) focusDefault()
}
async function plate(id: number, serial: number) {
  ready = loadFailed = false
  updateStart()
  field.classList.add('awaiting')
  const src = './plates/' + (id < 0 ? 'menu' : id) + '.webp'
  const image = new Image()
  image.src = src
  try {
    await Promise.all([image.decode(), id < 0 ? null : view.prepare(game)])
  } catch {
    if (scene !== serial) return
    loadFailed = true
    if (id < 0) say('Menu picture missing. You can still play.')
    updateStart()
    return
  }
  if (scene !== serial) return
  bg.style.filter = ''
  bg.src = src
  document.body.style.setProperty('--backdrop', 'url(' + image.src + ')')
  ready = true
  updateStart()
  field.classList.remove('awaiting')
  if (id >= 0) view.render(game, 0)
  // Fetch the likely next mission while this screen is up.
  view.warm(id < 0 ? (settings.run?.stage ?? 0) : id + 1, settings)
}
let selected = 0
async function checkAccess() {
  const allowed = await approvedPractice()
  if (allowed === game.paired) return
  game.paired = allowed
  if (panel === 'choose') refresh()
}
window.addEventListener('storage', (e) => {
  // Another tab saved. Take its progress instead of overwriting it later.
  if ((!e.key || e.key === saveKey) && game.phase === 'menu') {
    delete settings.trackOverride
    Object.assign(settings, load())
    if (!view.renderer) settings.quality = 'fast'
    resize()
    sound.mix()
    refresh()
  }
  if (!e.key || e.key.startsWith('clay.private.optin')) void checkAccess()
})
void checkAccess()
// Show the controls the player last touched, not whatever is plugged in.
function using(next: Device) {
  if (device === next) return
  device = next
  field.classList.toggle('pad', next === 'pad')
  const list = ui.querySelector('.controls')
  if (list) list.outerHTML = controls(settings.twin, device)
  if (next === 'pad' && !playing() && !ui.contains(document.activeElement)) focusDefault()
}
function focusDefault() {
  const pick = (s: string) => ui.querySelector<HTMLElement>(s + ':not(:disabled)')
  const target =
    (game.phase === 'menu' && panel === 'main' && opened && pick('[data-action="' + opened + '"]')) ||
    pick('.prefs nav .active') ||
    pick('.tile[aria-pressed=true]') ||
    pick('.hot')
  target?.focus({ preventScroll: true })
}
function refresh() {
  resetInput()
  field.querySelector('.crossing')?.remove()
  const focused = ui.contains(document.activeElement) ? (document.activeElement as HTMLElement) : undefined
  const menu = game.phase === 'menu',
    id = menu ? -1 : game.serial
  if (id !== scene) {
    scene = id
    void plate(menu ? -1 : game.stage, scene)
    view.scene(game)
    pointer = undefined
    if (!menu)
      input.aim = {
        x: game.player.x + Math.cos(game.player.aim) * 7,
        y: game.player.y + Math.sin(game.player.aim) * 7,
      }
  }
  lastPhase = game.phase
  field.classList.toggle('workshop', menu)
  field.classList.toggle('playing', playing())
  field.classList.toggle('twin', settings.twin)
  ui.innerHTML = overlay(game, panel, selected, tab, device)
  if (panel === 'lab') pairing()
  ui.querySelector<HTMLElement>('.tile[aria-pressed=true]')?.scrollIntoView({ block: 'nearest' })
  updateStart()
  // Redrawing a screen must not lose the player's place on it.
  const now = [game.phase, game.paused, panel, game.serial].join()
  const same = now === screen && focused?.dataset.action
  if (now !== screen) {
    menuStick.reset(true)
    shown = performance.now()
  }
  screen = now
  if (same) ui.querySelector<HTMLElement>('[data-action="' + same + '"]')?.focus({ preventScroll: true })
  if ((focused || device === 'pad') && !ui.contains(document.activeElement)) focusDefault()
  status.innerHTML = playing() ? hud(game) : ''
  if (playing()) updateHUD()
}
function updateHUD() {
  // A heart changes the count during play without a phase transition.
  if (
    game.mode === 'classic' &&
    game.events.some((e) => e.type === 'pickup') &&
    game.level.pickup?.[0] === 'heart'
  )
    status.innerHTML = hud(game)
  const remote = document.getElementById('remote')
  if (remote) remote.hidden = !game.mines.some((m) => !m.enemy && m.ttl <= 3.35)
  const n = 5 - game.shots.filter((s) => !s.owner).length
  status.classList.toggle('slots-full', n === 0)
  const mines = 2 - game.mines.filter((m) => !m.enemy).length
  const left = n + (n === 1 ? ' shot, ' : ' shots, ') + mines + (mines === 1 ? ' mine left' : ' mines left')
  const ammo = status.querySelector('.ammo')
  if (ammo && ammo.ariaLabel !== left) ammo.ariaLabel = left
  if (coarse.matches) status.classList.toggle('recharging', settings.twin && game.player.cool > 0)
  status
    .querySelectorAll('i')
    .forEach((e, i) =>
      e.classList.toggle('empty', i < 5 ? i >= n : i >= 5 + mines),
    )
  const power = el('power')
  const text =
    (game.shield ? 'Shield  ' : '') +
    (game.ammo ? (game.power === 'fire' ? 'Fire ' : 'Bounce ') + game.ammo : '')
  if (power && power.textContent !== text) power.textContent = text
  // A tip lives in the briefing only. Remember the matching action or a clear.
  const learned = ['fire', 'bounce', 'crack', 'place'][game.stage]
  if (
    game.level.hint &&
    !(settings.learned & (1 << game.stage)) &&
    (game.phase === 'clear' ||
      game.events.some((e) => e.type === learned && (learned !== 'fire' || e.kind === 'blue')))
  ) {
    settings.learned |= 1 << game.stage
    save()
  }
}
function pause() {
  if (delay > 0 || game.phase !== 'play') return
  panel = 'main'
  game.pause()
  if (game.paused) sound.interrupt()
  else sound.resume()
  refresh()
}
function action(a: string) {
  if (a !== 'pause') sound.resume()
  if (a !== 'next') sound.play('press')
  if (a !== 'screen') auto = count = 0
  if (game.phase === 'menu' && panel === 'main') opened = a
  switch (a) {
    case 'developer': {
      if (game.phase !== 'menu') return
      const url = new URL(location.href)
      if (devMode) url.searchParams.delete('dev')
      else url.searchParams.set('dev', '1')
      location.replace(url)
      return
    }
    case 'lab':
      panel = 'lab'
      break
    case 'music':
      sound.choose()
      return
    case 'share':
      share()
      void checkAccess()
      break
    case 'export':
      download()
      return
    case 'wipe':
      panel = 'wipe'
      break
    case 'erase':
      if (!devMode) clearLog()
      game.paired = false
      panel = 'lab'
      break
    case 'records':
      panel = 'records'
      break
    case 'guide':
      panel = 'guide'
      break
    case 'garage':
      panel = 'garage'
      for (let i = 0; i < 5; i++) new Image().src = `/plates/sample${i}.webp`
      break
    case 'paint':
      settings.paint = (settings.paint + 1) % (checkpointFree(settings.records) ? 5 : 4)
      save()
      break
    case 'hat': {
      const ids = available(settings)
      settings.hat = ids[(ids.indexOf(settings.hat) + 1) % ids.length]
      save()
      break
    }
    case 'detonate':
      if (playing()) input.detonate = true
      return
    case 'mine':
      if (playing()) input.mine = true
      return
    case 'continue':
      game.resume()
      break
    case 'classic':
      if (settings.run) {
        origin = panel
        panel = 'fresh'
        break
      }
    case 'fresh':
      panel = 'main'
      game.start('classic')
      break
    case 'choose':
      if (!game.paired) void checkAccess()
      selected = game.practiceLimit - 1
      game.menu()
      panel = 'choose'
      break
    case 'settings':
      tab = panel === 'lab' || panel === 'reset' || panel === 'records' ? 'advanced' : 'audio'
      panel = a
      break
    case 'reset':
    case 'leave':
    case 'restart':
      panel = a
      break
    case 'back':
      panel = panel === 'fresh' ? origin : 'main'
      break
    case 'menu':
      game.menu()
      panel = 'main'
      break
    case 'pause':
      pause()
      return
    case 'next':
      if (delay > 0) return
      if (game.phase === 'brief' && !ready) {
        if (loadFailed) void plate(game.stage, scene)
        return
      }
      if (game.phase === 'clear' && game.mode === 'classic') {
        const crossing =
          (game.stage === 4 || game.stage === 9 || game.stage === 14 || game.stage === 19) &&
          !matchMedia('(prefers-reduced-motion: reduce)').matches
        const old = bg.src
        game.next()
        refresh()
        if (crossing) {
          const slide = document.createElement('div')
          slide.className = 'crossing'
          slide.innerHTML = `<img src="${old}" alt=""><div class="bridge"><i></i><b><img src="${art('bluebody', game.save.paint)}" alt=""><img src="${art('bluehead', game.save.paint)}" alt=""></b></div><img src="./plates/spawn${game.stage}.webp" alt="">`
          field.append(slide)
          slide.onclick = () => {
            slide.remove()
            if (auto) auto = Math.min(auto, 1.4)
          }
          slide.onanimationend = (event) => {
            if (event.target === slide) slide.remove()
          }
          setTimeout(() => slide.remove(), 3800)
        }
        auto = ui.querySelector('.tip') ? 0 : crossing ? 4.9 : 1.65
        return
      }
      if (game.phase === 'brief') {
        count = 2.4
        ui.innerHTML =
          '<div class="count"><strong>3</strong><button data-action="skip">Skip</button></div>'
        sound.play('beep')
        return
      }
      sound.play('go')
      game.next()
      break
    case 'skip':
      if (game.phase === 'brief' && ready) {
        const directions = [...keys],
          thumb = touch.left
        touch.left = undefined
        sound.play('go')
        game.next()
        refresh()
        for (const code of directions) keys.add(code)
        touch.left = thumb
        return
      }
      break
    case 'again':
      panel = 'main'
      game.restart()
      break
    case 'touch-mode':
      settings.twin = !settings.twin
      save()
      break
    case 'track':
      settings.track = settings.track === 'march' ? 'pulse' : 'march'
      settings.trackOverride = true
      settings.musicOff = false
      sound.select()
      save()
      break
    case 'band':
      settings.musicOff = !settings.musicOff
      sound.resume()
      save()
      break
    case 'mute':
      settings.muted = !settings.muted
      sound.wake()
      save()
      break
    case 'quality':
      if (!view.renderer || view.renderer.getContext().isContextLost()) {
        say('This browser can’t run Quality. Staying on Performance.')
        return
      }
      settings.quality = settings.quality === 'fine' ? 'fast' : 'fine'
      resize()
      save()
      break
    case 'screen':
      void (
        document.fullscreenElement
          ? document.exitFullscreen()
          : document.documentElement.requestFullscreen()
      ).catch(() => say('Fullscreen unavailable in this window.'))
      return
    case 'confirmReset':
      if (!devMode) clearLog()
      game.paired = false
      delete settings.trackOverride
      Object.assign(settings, initial)
      if (devMode) settings.unlocked = levels.length
      sound.select()
      save()
      resize()
      sound.wake()
      panel = 'settings'
      say('Progress and settings erased.')
      break
    default:
      if (a.startsWith('tab-')) {
        tab = a.slice(4)
        refresh()
        ui.querySelector<HTMLButtonElement>('[data-action="' + a + '"]')?.focus({ preventScroll: true })
        return
      }
      if (a.startsWith('chapter-')) {
        const first = Number(a.slice(8)) * 5
        selected = Math.max(first, Math.min(first + 4, game.practiceLimit - 1))
        refresh()
        if (pad.active) ui.querySelector<HTMLButtonElement>('[data-action="' + a + '"]')?.focus()
        return
      }
      if (a.startsWith('pick-')) {
        selected = Number(a.slice(5))
        refresh()
        return
      }
      if (a.startsWith('stage-')) {
        panel = 'main'
        game.start('practice', Number(a.slice(6)))
      }
  }
  refresh()
}
const buttonAt = (t: EventTarget | null) => (t as Element | null)?.closest<HTMLButtonElement>('button')
// Browsers send click only for a lone finger, and sometimes not even then, so
// a thumb on the stick would disable every button. Mines act on touch, others
// on lift, and the click that may follow is ignored.
const fingers = new Map<number, HTMLButtonElement | undefined>()
let handled = false
// The file picker, share sheet, download and full screen need a real click.
const native = /^(music|share|export|screen)$/
window.addEventListener(
  'pointerdown',
  (e) => {
    handled = false
    if (e.pointerType !== 'touch') return
    const b = buttonAt(e.target) ?? undefined
    fingers.set(e.pointerId, b)
    if (b && /^(mine|detonate)$/.test(b.dataset.action ?? '')) press(b)
  },
  true,
)
window.addEventListener('pointercancel', (e) => fingers.delete(e.pointerId), true)
window.addEventListener(
  'pointerup',
  (e) => {
    const b = fingers.get(e.pointerId)
    fingers.delete(e.pointerId)
    if (!b) return
    if (/^(mine|detonate)$/.test(b.dataset.action ?? '')) handled = true
    else if (!native.test(b.dataset.action ?? '') && buttonAt(document.elementFromPoint(e.clientX, e.clientY)) === b) {
      handled = true
      press(b)
    }
  },
  true,
)
// Caught before anything the button just opened can take it.
window.addEventListener(
  'click',
  (e) => {
    if (!handled || !e.detail) return
    handled = false
    e.preventDefault()
    e.stopPropagation()
  },
  true,
)
field.addEventListener('click', (e) => press(buttonAt(e.target)))
function press(b?: HTMLButtonElement | null) {
  const a = b?.dataset.action
  if (!a || b.disabled) return
  // The second half of a double tap must not answer the question it opened.
  if (
    performance.now() - shown < 400 &&
    (/^(again|fresh|confirmReset|erase)$/.test(a) || (a === 'menu' && panel === 'leave')) &&
    panel !== 'main'
  )
    return
  action(a)
}
ui.addEventListener('input', (e) => {
  const t = e.target as HTMLInputElement
  if (t.id === 'sfx' || t.id === 'musicVolume') {
    settings[t.id] = t.valueAsNumber
    sound.mix()
    save()
  }
  if (t.id === 'nickname') {
    settings.nickname = cleanName(t.value)
    save()
  }
  if (t.id === 'shake') {
    settings.shake = t.valueAsNumber
    el('amount').textContent = t.value === '0' ? 'Off' : t.value + '%'
    save()
  }
})
// iOS may issue orientation, layout and visual viewport changes on different frames.
let settle = 0,
  pendingLayout = false,
  measured = ''
const portrait = matchMedia('(orientation: portrait)')
function measure() {
  pendingLayout = false
  const vv = window.visualViewport
  document.documentElement.classList.toggle('zoomed', (vv?.scale ?? 1) > 1.02)
  if (vv && Math.abs(vv.scale - 1) > 0.02) return // preserve intentional pinch zoom
  const width = Math.min(innerWidth, vv?.width ?? innerWidth),
    height = Math.min(innerHeight, vv?.height ?? innerHeight)
  const root = document.documentElement
  root.style.setProperty('--vw', width + 'px')
  root.style.setProperty('--vh', height + 'px')
  const vertical = portrait.matches || height > width
  root.classList.toggle('vertical', vertical)
  field.inert = vertical
  if (vertical && (playing() || count)) blur()
  if (scrollX || scrollY) window.scrollTo(0, 0)
  const size = field.clientWidth + 'x' + field.clientHeight + '@' + devicePixelRatio
  if (size !== measured && !vertical) {
    measured = size
    resize()
  }
}
function layout() {
  if (!coarse.matches) {
    resize()
    return
  }
  if (!pendingLayout) {
    pendingLayout = true
    requestAnimationFrame(measure)
  }
  clearTimeout(settle)
  settle = window.setTimeout(measure, 320)
}
window.addEventListener('resize', layout)
if (coarse.matches) {
  measure()
  window.visualViewport?.addEventListener('resize', layout)
  window.addEventListener('pageshow', layout)
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) layout()
  })
  const rotate = () => {
    blur()
    layout()
  }
  portrait.addEventListener('change', rotate)
  window.addEventListener('orientationchange', rotate)
}
document.addEventListener('fullscreenchange', () => {
  resize()
  if (panel === 'settings') refresh()
})
function blur() {
  menuStick.reset()
  sound.interrupt()
  auto = 0
  if (count) {
    count = 0
    refresh()
  }
  resetInput()
  if (playing()) pause()
}
// A page may be frozen without blur, including under browser resource pressure.
document.addEventListener('freeze', blur)
window.addEventListener('pagehide', blur)
view.renderer?.domElement.addEventListener('webglcontextlost', (e) => {
  e.preventDefault()
  if (settings.quality !== 'fine') return
  // Keep the simulation stopped until the player explicitly resumes.
  blur()
  settings.quality = 'fast'
  resize()
  if (panel === 'settings') refresh()
  say('Graphics interrupted. Switched to Performance.')
})
window.addEventListener('blur', blur)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) blur()
})
ui.addEventListener('change', (e) => {
  const t = e.target as HTMLInputElement
  if (t.id === 'nickname') t.value = settings.nickname
})
window.addEventListener('pointerdown', (e) => using(e.pointerType === 'touch' ? 'touch' : 'keys'), true)
window.addEventListener('keydown', (e) => {
  if (e.isTrusted) using('keys')
  if (e.altKey || e.metaKey || e.ctrlKey || field.inert) return
  // A held Enter would press one button after another.
  if (e.code === 'Enter' && e.repeat) {
    e.preventDefault()
    return
  }
  const crossing = field.querySelector<HTMLElement>('.crossing')
  if (crossing && /^(Enter|Escape|Space)$/.test(e.code)) {
    e.preventDefault()
    crossing.click()
    return
  }
  if (e.code === 'Escape' && !e.repeat) {
    e.preventDefault()
    if (count) {
      count = 0
      refresh()
      return
    }
    if (panel !== 'main') action(panel === 'wipe' ? 'lab' : /reset|records|lab/.test(panel) ? 'settings' : 'back')
    else if (/brief|hit|clear|over|victory/.test(game.phase)) {
      if (!delay) action(game.mode === 'practice' ? 'choose' : 'menu')
    } else pause()
    return
  }
  if (
    !playing() &&
    game.phase === 'brief' &&
    panel === 'main' &&
    /^(Arrow(Up|Down|Left|Right)|Key[WASD])$/.test(e.code)
  ) {
    e.preventDefault()
    keys.add(e.code)
    return
  }
  if (!playing()) {
    if (
      e.code === 'Enter' &&
      !e.repeat &&
      panel === 'main' &&
      !delay &&
      game.phase !== 'menu' &&
      !(e.target instanceof HTMLButtonElement)
    ) {
      e.preventDefault()
      if (count) {
        action('skip')
        return
      }
      action(game.paused ? 'pause' : game.phase === 'over' ? 'continue' : 'next')
    }
    return
  }
  if (
    [
      'KeyW',
      'KeyA',
      'KeyS',
      'KeyD',
      'ArrowUp',
      'ArrowDown',
      'ArrowLeft',
      'ArrowRight',
      'KeyF',
      'KeyE',
      'Space',
    ].includes(e.code)
  ) {
    e.preventDefault()
    keys.add(e.code)
    if (e.code === 'KeyF' && !e.repeat) presses.push({})
    if (e.code === 'KeyE' && !e.repeat) input.detonate = true
    if (e.code === 'Space' && !e.repeat) input.mine = true
  }
})
window.addEventListener('keyup', (e) => keys.delete(e.code))
function aim(e: PointerEvent) {
  pointer = { x: e.clientX, y: e.clientY }
}
field.addEventListener('pointermove', (e) => {
  if (!playing() || e.pointerType === 'touch') return
  if (e.movementX || e.movementY) using('keys')
  aim(e)
})
field.addEventListener('pointerdown', (e) => {
  if (
    e.pointerType !== 'touch' &&
    playing() &&
    e.button === 0 &&
    !(e.target as Element).closest('button')
  ) {
    e.preventDefault()
    aim(e)
    presses.push({})
    sound.wake()
  }
})
field.addEventListener('contextmenu', (e) => e.preventDefault())
const pressed = (a: string, b: string) => Number(keys.has(a) || keys.has(b))
function padMenu(button: boolean[]) {
  if (delay || field.inert) return
  const crossing = field.querySelector<HTMLElement>('.crossing')
  if (crossing) {
    if (button[0]) crossing.click()
    return
  }
  if (button[1] || (button[9] && (panel !== 'main' || game.paused))) {
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape' }))
    return
  }
  if (button[9]) {
    ui.querySelector<HTMLElement>('.hot:enabled, [data-action=skip]')?.click()
    return
  }
  const items = Array.from(ui.querySelectorAll<HTMLElement>('button:enabled,input[type=range]')).filter(
    (e) => e.offsetWidth,
  )
  if (!items.length) return
  const current = items.indexOf(document.activeElement as HTMLElement)
  const index =
    current >= 0
      ? current
      : Math.max(
          0,
          items.findIndex((e) => e.matches('.hot,.tile[aria-pressed=true]')),
        )
  // Start is still loading. Do not fall through to Main menu.
  if (button[0] && current < 0 && panel === 'main' && game.phase === 'brief' && !ready) return
  const item = items[index]
  if (panel === 'choose' && item.matches('.tile')) {
    if (button[15] || (button[0] && item.matches('[aria-pressed=true]'))) {
      const play = ui.querySelector<HTMLButtonElement>('[data-action^="stage-"]')
      if (button[0]) play?.click()
      else {
        // The highlighted mission is the one that gets played.
        item.click()
        ui.querySelector<HTMLButtonElement>('[data-action^="stage-"]')?.focus()
      }
      return
    }
    if (button[0]) {
      item.click()
      ui.querySelector<HTMLButtonElement>('.tile[aria-pressed=true]')?.focus()
      return
    }
  }
  if (button[0]) {
    item.click()
    return
  }
  if (item instanceof HTMLInputElement && (button[14] || button[15])) {
    item.valueAsNumber += button[14] ? -5 : 5
    item.dispatchEvent(new Event('input', { bubbles: true }))
    return
  }
  const dir = button[12] || button[14] ? -1 : button[13] || button[15] ? 1 : 0
  if (!dir) return
  auto = 0
  const list = ui.querySelector('.guide-list')
  if (list && (button[12] || button[13])) {
    list.scrollBy({ top: dir * list.clientHeight * 0.4 })
    return
  }
  // Follow the picture where a row or column sits beside another.
  const beside = item.matches('.tile')
    ? button[14] && item
    : item.matches('.chapters button')
      ? button[12]
        ? ui.querySelector('[data-action=back]')
        : button[13] && (ui.querySelector('.tile[aria-pressed=true]:enabled') ?? item)
      : item.matches('[data-action^="stage-"]')
        ? button[14] && ui.querySelector('.tile[aria-pressed=true]')
        : item.matches('.prefs nav button')
          ? button[15] && ui.querySelector('.prefs section :is(button,input):enabled')
          : item.matches('.prefs section button') &&
            (button[14] ? ui.querySelector('.prefs nav .active') : button[15] && item)
  if (beside) (beside as HTMLElement).focus()
  else items[(index + dir + items.length) % items.length].focus()
}
function frame(now: number) {
  const controller = pad.read()
  if (!document.hidden && document.hasFocus()) {
    if (controller.used) using('pad')
    else if (!refused && unsupportedPad()) {
      refused = true
      say('This browser doesn’t support that controller.')
    }
    if (controller.lost) {
      using(coarse.matches ? 'touch' : 'keys')
      say('Controller disconnected.')
    }
    if (controller.lost && (playing() || count || auto)) blur()
    else {
      if (playing()) {
        menuStick.reset()
        if (controller.pressed[9]) pause()
        else {
          if (controller.pressed[4]) input.mine = true
          if (controller.pressed[5]) input.detonate = true
        }
      } else {
        const menuButtons = controller.pressed.slice()
        // The D-pad repeats like the stick.
        const [up, down, left, right] = controller.held.slice(12, 16).map(Number)
        menuButtons.fill(false, 12, 16)
        const direction =
          up || down || left || right
            ? menuStick.read(right - left, down - up, now)
            : menuStick.read(controller.move?.x ?? 0, controller.move?.y ?? 0, now)
        if (direction !== undefined) menuButtons[direction] = true
        if (controller.aim) ui.querySelector('.guide-list, .log')?.scrollBy(0, controller.aim.y * (now - last) * 0.7)
        if (menuButtons.some(Boolean)) padMenu(menuButtons)
      }
    }
  }
  sound.themeFor(game.phase === 'menu' ? -1 : game.stage, game.wave)
  const dt = Math.min(0.12, Math.max(0, (now - last) / 1000))
  last = now
  if (!document.hidden && ready) {
    if (!delay && auto > 0 && (auto -= dt) <= 0) action('next')
    else if (count > 0) {
      const old = Math.ceil(count / 0.8)
      count -= dt
      if (count <= 0) {
        action('skip')
        requestAnimationFrame(frame)
        return
      } else if (old !== Math.ceil(count / 0.8)) {
        ui.querySelector('strong')!.textContent = String(Math.ceil(count / 0.8))
        sound.play('beep')
      }
    }
  }
  if (!document.hidden && playing() && ready) {
    input.x = pressed('KeyD', 'ArrowRight') - pressed('KeyA', 'ArrowLeft')
    input.y = pressed('KeyS', 'ArrowDown') - pressed('KeyW', 'ArrowUp')
    input.moveScale = 1
    if (controller.move) {
      input.x = controller.move.x
      input.y = controller.move.y
      input.moveScale = Math.min(1, Math.hypot(input.x, input.y))
    }
    if (controller.aim) {
      pointer = undefined
      input.aim = {
        x: game.player.x + controller.aim.x * 7,
        y: game.player.y + controller.aim.y * 7,
      }
    } else if (pad.active && !pointer)
      input.aim = {
        x: game.player.x + Math.cos(game.player.aim) * 7,
        y: game.player.y + Math.sin(game.player.aim) * 7,
      }
    if (touch.left?.active) {
      input.x = touch.left.dx
      input.y = touch.left.dy
      input.moveScale = 1
    }
    const stick = settings.twin && touch.right?.active ? touch.right : undefined
    const touchAim = settings.twin
      ? stick
        ? { x: game.player.x + stick.dx, y: game.player.y + stick.dy / sin }
        : undefined
      : touch.aim((x, y) => view.world(x, y))
    if (touchAim) input.aim = touchAim
    else if (pointer) input.aim = view.world(pointer.x, pointer.y)
    view.stickAim = !!stick || !!(pad.active && !pointer && !touchAim)
    if (controller.fire) presses.push({})
    acc += dt
    // Round to the nearest step. Browsers round frame times, and an exact
    // comparison turns that into uneven motion and shots one frame late.
    while (acc >= STEP / 2 && playing()) {
      if (stick) {
        input.aim = { x: game.player.x + stick.dx, y: game.player.y + stick.dy / sin }
      }
      const press = presses.shift()
      input.fire = !!(press || stick)
      input.hold = !press
      if (press?.aim) input.aim = press.aim
      if (input.fire || input.x || input.y || input.mine)
        game.device = press?.aim || touch.left || touchAim ? 'touch' : pad.active ? 'pad' : 'keys'
      const wave = game.wave
      game.step(input)
      if (game.wave !== wave) sound.play('go')
      acc -= STEP
      input.fire = false
      input.mine = input.detonate = false
    }
    updateHUD()
    sound.tread(game.player.distance, game.serial)
    for (const e of game.events) sound.play(e.type, e.kind === 'blue')
    if (game.phase !== lastPhase) {
      // A failed save matters more than a failed log entry.
      log(game, (s) => unsaved || say(s))
      // Arm once on victory so blur during the impact can cancel advancement.
      // The wait only starts once the results are visible. Rewards get longer.
      if (game.phase === 'clear' && game.mode === 'classic')
        auto = game.bonus || game.toppers.length || game.discovered.length ? 4.5 : 3
      delay = 0.78
      resetInput()
      field.classList.remove('playing')
      status.innerHTML = ''
    }
    view.render(game, dt)
    game.events.length = 0
    frames++
  } else if (delay > 0) {
    view.render(game, dt)
    delay = Math.max(0, delay - dt)
    if (!delay) {
      sound.play(game.phase === 'clear' || game.phase === 'victory' ? 'win' : 'lost')
      refresh()
    }
  }
  requestAnimationFrame(frame)
}
resize()
if (devMode) {
  settings.unlocked = levels.length
  selected = 20
  panel = 'choose'
} else if (new URLSearchParams(location.search).get('practice') === '16') {
  settings.unlocked = Math.max(settings.unlocked, 16)
  game.start('practice', 15)
} else if (new URLSearchParams(location.search).get('practice') === '15') {
  settings.unlocked = Math.max(settings.unlocked, 15)
  game.start('practice', 14)
} else if (
  new URLSearchParams(location.search).get('chapter') === '3' &&
  !settings.run &&
  !settings.won
) {
  settings.unlocked = Math.max(settings.unlocked, 11)
  game.start('classic', 10)
}
refresh()
requestAnimationFrame(frame)
// Explicit localhost QA session. Gameplay and saves never depend on this.
if (['localhost', '127.0.0.1'].includes(location.hostname) && location.search === '?qa=1') {
  Object.assign(window, {
    qa: {
      state: () => ({
        phase: game.phase,
        paused: game.paused,
        stage: game.stage,
        mode: game.mode,
        lives: game.lives,
        save: settings,
        elapsed: game.elapsed,
        frames,
        tanks: game.tanks,
        walls: game.walls,
        wheels: game.wheels,
        fired: game.stats.shots,
        shots: game.shots,
        mines: game.mines,
        freight: game.freight ? { branch: game.freight.branch, choice: game.freight.routeChoice, pos: game.freight.pos, cars: game.freight.cars } : null,
        ready,
        delay,
      }),
      project: (x: number, y: number) => {
        const b = field.getBoundingClientRect(),
          v = view.screen({ x, y })
        return {
          x: b.left + (v.x * b.width) / view.fxWidth,
          y: b.top + (v.y * b.width) / view.fxWidth,
        }
      },
      stage: (stage: number) => {
        if (!levels[stage]) return
        delay = 0
        panel = 'main'
        game.start('classic')
        game.stage = stage
        game.load()
        refresh()
      },
      end: (won: boolean) => {
        if (!playing()) return
        for (const t of game.tanks) if (t.alive && (won ? t.id !== 0 : t.id === 0)) game.kill(t)
        // Test outcomes enter the same update and transition code as real impacts.
      },
    },
  })
}
