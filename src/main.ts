import { cleanName, checkpointFree } from './records'
import { devMode } from './save'
import { sin } from './lens'
import { Pad, Joiner, MenuStick, unsupportedPad } from './pad'
import { Seat } from './seats'
import { Link, Room, RoomError, edition, knock, weather } from './net'
import { Feed, Mirror, Post, openEvents, packEvents, scene as screenOf } from './sync'
import { loadCoop, saveCoop, coopKey } from './coop'
import { arenas, arenaFor, seconds } from './battle'
import { clearLog, share, download, log, pairing, approvedPractice } from './lab'
import './style.css'
import { TouchControls, coarse } from './touch'
import { Game, STEP, idle } from './game'
import { levels } from './levels'
import { finish, available, load, persist, initial, hatPiece, key as saveKey } from './save'
import { controls, art, overlay, hud, type Device, type Panel } from './ui'
import { View } from './view'
import { Airlift, loadFlight, flightReady, type Rider } from './airlift'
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
  const failed = !persist(settings) || (game.mode === 'coop' && !visit && !saveCoop(game.coop))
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
game.coop = loadCoop()
// Empty when one person plays. They can use every device at once, as before.
let seats: Seat[] = []
const lobby = { battle: false, teams: false, arena: -1 }
const joiner = new Joiner()
// Online, one computer hosts the game and the others visit it.
let room: Room | undefined
let visit: { code: string; you: number; seats: Seat[]; mirror: Mirror; link?: Link; inbox: typeof game.events; away: boolean } | undefined
let typed = ''
const feed = new Feed()
let fed = 0
const guests = () => seats.filter((s) => s.online && s.link?.open)
// Every screen has loaded this mission.
const set = () => ready && seats.every((s) => !s.link?.open || s.loaded === game.serial)
// One player on this screen drives with any device, as in a solo game.
const single = () => seats.filter((s) => !s.online).length === 1 && seats.every((s) => !s.pad)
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
  for (const seat of seats) seat.reset()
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
  button.disabled = !set() && !loadFailed
  button.textContent = set() ? 'Start' : loadFailed ? 'Retry loading' : 'Loading…'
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
  loaded()
  field.classList.remove('awaiting')
  if (id >= 0) view.render(game, 0)
  if (id % 5 === 4 && game.mode !== 'practice' && !game.battle) loadFlight((id - 4) / 5)
  // Fetch the likely next mission while this screen is up.
  view.warm(
    id < 0 ? (settings.run?.stage ?? 0) : game.battle ? arenaFor(game.battle, game.battle.round + 1).stage : id + 1,
    settings,
    id < 0 ? undefined : game.players.map((t) => game.paint(t.seat)),
  )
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
  if ((!e.key || e.key === saveKey || e.key === coopKey) && game.phase === 'menu') {
    delete settings.trackOverride
    Object.assign(settings, load())
    game.coop = loadCoop()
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
  const list = panel === 'lobby' ? null : ui.querySelector('.controls')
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
  if (game.phase === 'menu' && !/^(lobby|coop-fresh)$/.test(panel)) {
    closeRoom()
    seats = []
  }
  resetInput()
  endFlight(false)
  const focused = ui.contains(document.activeElement) ? (document.activeElement as HTMLElement) : undefined
  const menu = game.phase === 'menu',
    id = menu ? -1 : game.serial
  if (id !== scene) {
    scene = id
    void plate(menu ? -1 : game.stage, scene)
    view.scene(game)
    pointer = undefined
    if (!menu)
      for (const t of game.players)
        (seats[t.seat ?? 0]?.input ?? input).aim = {
          x: t.x + Math.cos(t.aim) * 7,
          y: t.y + Math.sin(t.aim) * 7,
        }
  }
  lastPhase = game.phase
  field.classList.toggle('workshop', menu)
  field.classList.toggle('playing', playing())
  field.classList.toggle('twin', settings.twin)
  ui.innerHTML = overlay(game, panel, selected, tab, device, {
    ...lobby,
    seats: seats.map((s) => s.device(coarse.matches ? 'touch' : 'keys')),
    code: panel === 'join' ? typed : (visit?.code ?? room?.code),
    you: visit?.you,
    gone: room && seats.some((s) => s.online && s.away) ? seats.findIndex((s) => s.online && s.away) : undefined,
  })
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
  if (panel === 'join' && device === 'keys') ui.querySelector<HTMLElement>('#code')?.focus({ preventScroll: true })
  if ((focused || device === 'pad') && !ui.contains(document.activeElement)) focusDefault()
  status.innerHTML = playing() ? hud(game) : ''
  if (playing()) updateHUD()
  tell()
}
function updateHUD() {
  // A heart changes the count during play without a phase transition.
  if (
    game.mode === 'classic' &&
    game.events.some((e) => e.type === 'pickup') &&
    game.level.pickup?.[0] === 'heart'
  )
    status.innerHTML = hud(game)
  // Mine buttons belong to the player using this screen.
  const here = game.players[Math.max(0, seats.findIndex((t) => t.here))]
  const own = (m: { enemy?: boolean; owner?: number }) => !m.enemy && (m.owner ?? 0) === here.id
  const remote = document.getElementById('remote')
  if (remote) remote.hidden = !here.alive || !game.mines.some((m) => own(m) && m.ttl <= 3.35)
  if (coarse.matches) status.classList.toggle('recharging', settings.twin && here.cool > 0)
  const counters = status.querySelectorAll<HTMLElement>('.ammo')
  game.players.forEach((t, seat) => {
    const ammo = counters[seat]
    if (!ammo) return
    const n = 5 - game.shots.filter((s) => s.owner === t.id).length
    const mines = 2 - game.mines.filter((m) => !m.enemy && (m.owner ?? 0) === t.id).length
    const left =
      (seats.length ? 'Player ' + (seat + 1) + ': ' : '') +
      n + (n === 1 ? ' shot, ' : ' shots, ') + mines + (mines === 1 ? ' mine left' : ' mines left')
    if (ammo.ariaLabel !== left) ammo.ariaLabel = left
    ammo.classList.toggle('spent', n === 0)
    ammo.classList.toggle('down', !t.alive)
    ammo
      .querySelectorAll('i')
      .forEach((e, i) => e.classList.toggle('empty', i < 5 ? i >= n : i >= 5 + mines))
  })
  const power = el('power')
  const text =
    (game.shield ? 'Shield  ' : '') +
    (game.ammo ? (game.power === 'fire' ? 'Fire ' : 'Bounce ') + game.ammo : '')
  if (power && power.textContent !== text) power.textContent = text
  // The last seconds of a round replace its number.
  const time = game.battle ? seconds - game.elapsed : Infinity
  if (time <= 10.5) status.querySelector('.where')!.textContent = String(Math.max(0, Math.round(time)))
  // A tip lives in the briefing only. Remember the matching action or a clear.
  const learned = ['fire', 'bounce', 'crack', 'place'][game.stage]
  if (
    game.level.hint &&
    game.crew === 1 &&
    !(settings.learned & (1 << game.stage)) &&
    (game.phase === 'clear' ||
      game.events.some((e) => e.type === learned && (learned !== 'fire' || e.kind === 'blue')))
  ) {
    settings.learned |= 1 << game.stage
    save()
  }
}
// The flight between chapters. The next briefing waits underneath.
let flight: Airlift | undefined,
  quiet = () => {}
function endFlight(go: boolean) {
  if (!flight) return
  flight.canvas.remove()
  flight = undefined
  quiet()
  if (!go) return
  if (!ui.querySelector('.tip') && !visit) auto = 1.65
  if (device === 'pad') focusDefault()
}
// Goes on to the next mission, by helicopter when it is in another area.
function board(go: () => void) {
  const area = Math.floor(game.stage / 5),
    table =
      game.stage % 5 === 4 && area < 4 && flightReady(area) && !matchMedia('(prefers-reduced-motion: reduce)').matches
        ? view.still(game)
        : undefined,
    riders = game.players.map(
      (t): Rider => ({
        paint: game.paint(t.seat),
        topper: !t.seat && game.hat ? 'piece' + hatPiece(game.hat) : undefined,
        from: t.alive ? { x: t.x, y: t.y, body: t.body, aim: t.aim } : undefined,
      }),
    )
  go()
  refresh()
  if (!table) return false
  flight = new Airlift(view, table, area, riders)
  flight.canvas.onclick = () => endFlight(true)
  field.append(flight.canvas)
  quiet = sound.rotor()
  return true
}
function pause() {
  if (delay > 0 || game.phase !== 'play') return
  if (visit) {
    request('pause', !game.paused)
    return
  }
  panel = 'main'
  game.pause()
  if (game.paused) sound.interrupt()
  else sound.resume()
  refresh()
}
// Tells the host that this screen has the mission.
function loaded() {
  if (visit && ready && game.phase !== 'menu' && scene === game.serial) visit.link?.send({ k: 'r', n: visit.mirror.serial })
}
// Redraws without letting go of what the player is already holding.
function held(change: () => void) {
  const directions = [...keys],
    thumb = touch.left
  touch.left = undefined
  change()
  for (const code of directions) keys.add(code)
  touch.left = thumb
}
// Hosting. Guests see the host's screens and send their controls.
async function invite() {
  if (room || visit) return
  const mine = (room = new Room())
  const place = (who: string) =>
    seats.find((s) => s.who === who) ??
    (game.phase === 'menu'
      ? panel === 'lobby' && seats.length < (lobby.battle ? 4 : 2)
        ? 'new'
        : undefined
      : seats.find((s) => s.online && s.away))
  mine.welcome = (who) => !!place(who)
  mine.waiting = () => (game.phase === 'menu' ? panel === 'lobby' && seats.length < (lobby.battle ? 4 : 2) : seats.some((s) => s.online && s.away))
  mine.onguest = (who, link) => {
    link.onmessage = (m) => {
      if (m.k !== 'hi') return
      const found = m.v === edition ? place(who) : undefined
      if (!found || room !== mine) {
        link.send({ k: 'bye', why: m.v === edition ? 'full' : 'version' })
        link.close()
        return
      }
      const seat = found === 'new' ? Seat.remote() : found
      if (found === 'new') seats.push(seat)
      const old = seat.link
      Object.assign(seat, { who, link, post: new Post(), loaded: -1, away: false })
      old?.close()
      link.onmessage = (m) => hear(seat, m)
      link.onclose = () => seat.link === link && drop(seat)
      sound.play('press')
      if (game.phase !== 'menu') say('Player ' + (seats.indexOf(seat) + 1) + ' is back.')
      if (playing()) tell()
      else {
        // The count starts over once everyone has loaded.
        count = 0
        refresh()
      }
    }
  }
  refresh()
  try {
    await mine.open()
  } catch {
    if (room === mine) room = undefined
    say('Can’t go online right now.')
  }
  if (panel === 'lobby' && game.phase === 'menu') refresh()
}
function closeRoom() {
  for (const s of seats) dismiss(s, 'over')
  room?.close()
  room = undefined
}
function dismiss(seat: Seat, why: string) {
  const link = seat.link
  seat.link = undefined
  link?.send({ k: 'bye', why })
  link?.close()
}
function drop(seat: Seat) {
  const i = seats.indexOf(seat)
  seat.link = undefined
  if (i < 0) return
  say('Player ' + (i + 1) + ' left.')
  if (game.phase === 'menu') seats.splice(i, 1)
  else {
    // Their own place stays theirs.
    seat.away = true
    count = 0
    if (playing()) {
      pause()
      return
    }
  }
  refresh()
}
// A message from a guest. Anything odd is ignored.
function hear(seat: Seat, m: any) {
  if (m.k === 'i' && m.n === game.serial) seat.post?.take(m)
  else if (m.k === 'r') {
    seat.loaded = m.n
    updateStart()
  } else if (m.k === 'bye') seat.link?.close()
  else if (m.k === 'do' && m.n === game.serial && !delay) {
    // Nothing starts while the host is away, in a menu or still in the air.
    if (!(m.a === 'pause' && m.on) && (document.hidden || field.inert || flight || panel !== 'main')) {
      seat.link?.send({ k: 'wait' })
      return
    }
    if (m.a === 'pause') {
      if (count && m.on) {
        count = 0
        refresh()
      } else if (!!m.on !== game.paused) pause()
    } else if (m.a === 'skip' && count) action('skip')
    else if (m.a === 'next' && m.phase === game.phase && /brief|clear|victory/.test(game.phase) && !count) action('next')
    else if (m.a === 'checkpoint' && game.phase === 'over' && game.mode === 'coop') action('checkpoint')
  }
}
// Shows every guest the screen the host is on.
function tell() {
  const menu = game.phase === 'menu'
  seats.forEach((seat, you) => {
    if (!seat.link?.open) return
    seat.link.send({
      k: 'g',
      n: game.serial,
      you,
      phase: game.phase,
      paused: game.paused,
      mode: game.mode,
      stage: game.stage,
      battle: game.battle,
      tally: game.tally,
      lives: game.lives,
      count,
      away: seats.map((s) => s.away),
      looks: { paints: menu ? [0, 1, 2, 3].map((i) => finish(settings, i)) : seats.map((_, i) => game.paint(i)), hat: settings.hat },
      lobby: menu ? lobby : undefined,
      now: /play|clear|over|victory/.test(game.phase) ? { k: 's', a: seat.post?.seq ?? 0, ...feed.read(game, seats.map((s) => s.input)) } : undefined,
    })
  })
}
// Visiting.
const trouble: Record<string, string> = {
  missing: 'No game has that code.',
  quiet: 'Player 1 isn’t answering. Try again.',
  full: 'That game is full.',
  failed: 'Couldn’t connect. Try another network.',
  offline: 'Can’t go online right now.',
  version: 'Both players need to reload the page.',
  over: 'Player 1 ended the game.',
}
async function enter(code: string) {
  if (visit || !/^[BCDFGHJKMNPQRTVWXZ]{4}$/.test(code)) {
    if (!visit) say(trouble.missing)
    return
  }
  const v = (visit = { code, you: 1, seats: [], mirror: new Mirror(game, 1), inbox: [], away: false })
  panel = 'joining'
  refresh()
  await meet(v, 1)
}
async function meet(v: NonNullable<typeof visit>, tries: number) {
  let why = 'failed'
  while (tries-- > 0 && visit === v) {
    try {
      const link = await knock(v.code, () => visit !== v)
      if (visit !== v) {
        link.close()
        return
      }
      v.link = link
      link.onmessage = (m) => visit === v && follow(v, m)
      link.onclose = () => {
        if (visit !== v) return
        // The line dropped. The same id gets the same tank back.
        v.away = true
        if (game.phase === 'menu') panel = 'joining'
        else {
          game.paused = game.phase === 'play'
          panel = 'lost'
        }
        count = delay = 0
        endFlight(false)
        refresh()
        void meet(v, 2)
      }
      link.send({ k: 'hi', v: edition })
      return
    } catch (e) {
      why = e instanceof RoomError ? e.why : 'failed'
      if (why === 'missing') break
    }
  }
  if (visit === v) depart(v.away && why !== 'full' ? 'Connection lost.' : trouble[why])
}
function depart(words = '') {
  const v = visit
  if (!v) return
  const joined = game.looks
  visit = undefined
  v.link?.send({ k: 'bye' })
  v.link?.close()
  game.looks = undefined
  game.battle = null
  game.mode = 'classic'
  game.crew = 1
  game.coop = loadCoop()
  count = delay = 0
  game.menu()
  panel = joined ? 'main' : 'join'
  typed = ''
  refresh()
  if (words) say(words)
}
const request = (a: string, on?: boolean) => visit?.link?.send({ k: 'do', a, on, phase: game.phase, n: visit.mirror.serial })
// The host's word on what is happening.
function follow(v: NonNullable<typeof visit>, news: any) {
  const m = news.k === 'g' ? screenOf(news) : news
  if (!m) return
  if (m.k === 's') v.mirror.take(m)
  else if (m.k === 'e') {
    if (m.n === v.mirror.serial) v.inbox.push(...openEvents(m.l).filter((e) => e.type !== 'bounce' && !(/fire|place/.test(e.type) && e.seat === v.you)))
  } else if (m.k === 'wait') say('Waiting for Player 1.')
  else if (m.k === 'bye') depart(trouble[m.why] ?? trouble.over)
  else if (news.k === 'g') {
    const back = v.away || panel === 'joining'
    if (back) say('')
    v.away = false
    v.you = m.you
    game.looks = m.looks
    seats = (m.away as boolean[]).map((away, i) => (i === m.you ? new Seat(input) : Seat.remote(away)))
    if (m.lobby) {
      Object.assign(lobby, m.lobby)
      if (game.phase !== 'menu') game.menu()
      panel = 'lobby'
      count = delay = 0
      refresh()
      return
    }
    if (m.n !== v.mirror.serial) {
      const arrive = () => {
        game.mode = m.mode
        game.crew = seats.length
        game.battle = m.battle
        game.stage = m.stage
        game.load()
        v.mirror.start(m.n, m.you)
        v.inbox = []
        panel = 'main'
        count = delay = 0
      }
      if (game.phase === 'clear' && game.mode === 'coop' && m.stage === game.stage + 1) board(arrive)
      else arrive()
      game.phase = 'brief'
    }
    Object.assign(game, { tally: m.tally, lives: m.lives, battle: m.battle })
    const live = playing() && m.phase === 'play' && !m.paused && !back
    if (back) v.mirror.forget()
    if (m.now && (back || m.phase !== game.phase)) v.mirror.settle(m.now)
    const ended = playing() && /clear|over|victory/.test(m.phase)
    if (game.paused !== m.paused) {
      if (m.paused) sound.interrupt()
      else sound.resume()
    }
    if (m.phase === 'play' && game.phase === 'brief') sound.play('go')
    if (back || (game.paused && !m.paused) || m.phase !== game.phase) panel = 'main'
    const starting = game.phase !== 'play'
    game.phase = m.phase
    game.paused = m.paused
    if (ended) {
      // Hold on the last hit before the results, like the host does.
      delay = 0.78
      resetInput()
      field.classList.remove('playing')
      status.innerHTML = ''
      return
    }
    loaded()
    // Someone else came or went. This player is still driving.
    if (delay > 0 || live) return
    // A mission that starts while this player is away waits for them. The host
    // can still resume without them.
    if (starting && playing() && (document.hidden || field.inert)) request('pause', true)
    if (m.count > 0) {
      endFlight(false)
      if (scene !== game.serial) held(refresh)
      if (!count) countdown()
      count = m.count
      return
    }
    count = 0
    if (!flight || m.phase !== 'brief') held(refresh)
  }
}
// What a guest may do here. The rest is asked of the host.
function visiting(a: string) {
  if (a === 'menu') depart()
  else if (a === 'mode-join') {
    visit!.link = undefined
    depart()
    panel = 'join'
  } else if (a === 'next' && game.phase === 'brief' && !ready) {
    if (loadFailed) void plate(game.stage, scene)
    return true
  } else if (/^(next|skip|checkpoint)$/.test(a)) request(a)
  else return /^(lobby|lobby-back|players|mode-|teams|arena|join|coop|battle|continue|classic|fresh|choose|restart|again|leave|reset|confirmReset|stage-|invite)/.test(a)
  return true
}
function countdown() {
  count = 2.4
  ui.innerHTML = '<div class="count"><strong>3</strong><button data-action="skip">Skip</button></div>'
  sound.play('beep')
}
function action(a: string) {
  if (a !== 'pause') sound.resume()
  if (a !== 'next') sound.play('press')
  if (a !== 'screen') auto = count = 0
  if (game.phase === 'menu' && panel === 'main') opened = a
  if (visit && visiting(a)) return
  if (a.startsWith('letter-')) {
    typed = (typed.length > 3 ? '' : typed) + a.at(-1)
    if (typed.length < 4) refresh()
    else void enter(typed)
    return
  }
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
    case 'lobby':
      // Whoever opened this is player one, on the device they used.
      panel = 'lobby'
      seats = [device === 'pad' && pad.index !== undefined ? Seat.controller(pad.index) : new Seat(input)]
      break
    case 'lobby-back':
      panel = 'lobby'
      break
    case 'players':
      game.menu()
      panel = 'lobby'
      seats = seats.filter((s) => !s.away || s.pad)
      break
    case 'mode-coop':
    case 'mode-battle':
      lobby.battle = a === 'mode-battle'
      panel = 'lobby'
      if (!seats.length) seats = [new Seat(input)]
      if (!lobby.battle) for (const s of seats.splice(2)) dismiss(s, 'full')
      break
    case 'mode-join':
      typed = ''
      panel = 'join'
      break
    case 'enter':
      void enter(typed)
      return
    case 'invite':
      void invite()
      return
    case 'copy':
      void navigator.clipboard
        ?.writeText(location.origin + location.pathname + '?join=' + room?.code)
        .then(() => say('Invite link copied.'))
        .catch(() => {})
      return
    case 'teams':
      lobby.teams = !lobby.teams
      break
    case 'arena':
      lobby.arena = lobby.arena === arenas.length - 1 ? -1 : lobby.arena + 1
      break
    case 'join':
      if (panel !== 'lobby' || seats.length >= (lobby.battle ? 4 : 2) || seats.some((s) => s.here)) return
      seats.push(new Seat(input))
      break
    case 'coop-fresh':
      panel = a
      break
    case 'battle':
    case 'coop':
    case 'coop-new':
      if (seats.length < 2) return
      panel = 'main'
      // The cursor stays on screen while anyone plays with the mouse.
      using(seats.every((s) => s.pad || s.online) ? 'pad' : coarse.matches ? 'touch' : 'keys')
      if (a === 'battle') game.startBattle(seats.length, lobby.teams, lobby.arena)
      else game.startCoop(a === 'coop')
      break
    case 'checkpoint':
      game.startCoop(true)
      break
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
      if (game.phase === 'brief' && !set()) {
        if (loadFailed) void plate(game.stage, scene)
        return
      }
      if (game.phase === 'clear' && game.mode !== 'practice') {
        if (board(() => game.next())) return
        auto = ui.querySelector('.tip') ? 0 : 1.65
        return
      }
      if (game.phase === 'brief') {
        countdown()
        tell()
        return
      }
      sound.play('go')
      game.next()
      break
    case 'skip':
      if (game.phase === 'brief' && set()) {
        held(() => {
          sound.play('go')
          game.next()
          refresh()
        })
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
      game.coop = null
      saveCoop(null)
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
    (/^(again|fresh|coop-new|confirmReset|erase)$/.test(a) || (a === 'menu' && panel === 'leave')) &&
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
  if (t.id === 'code') {
    typed = t.value = t.value.toUpperCase().replace(/[^BCDFGHJKMNPQRTVWXZ]/g, '')
    if (typed.length === 4) action('enter')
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
function blur(e?: Event) {
  const online = !!visit || seats.some((s) => s.link)
  // Another window in front does not stop an online game. A hidden page does.
  if (online && e?.type === 'blur' && !document.hidden) {
    resetInput()
    return
  }
  if (visit) {
    endFlight(false)
    if (game.phase === 'play' ? !game.paused : count) request('pause', true)
    resetInput()
    return
  }
  menuStick.reset()
  sound.interrupt()
  endFlight(false)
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
      if (visit) {
        request('pause', true)
        return
      }
      count = 0
      refresh()
      return
    }
    if (panel === 'joining' || panel === 'lost') action(panel === 'lost' ? 'menu' : 'mode-join')
    else if (visit && panel === 'lobby') return
    else if (panel !== 'main') action(panel === 'wipe' ? 'lab' : panel === 'coop-fresh' ? 'lobby-back' : /reset|records|lab/.test(panel) ? 'settings' : 'back')
    else if (/brief|hit|clear|over|victory/.test(game.phase)) {
      // Leaving ends an online game for everyone, so it takes a click.
      if (!delay && !visit && !guests().length) action(game.mode === 'practice' ? 'choose' : 'menu')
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
      action(game.paused ? 'pause' : game.phase !== 'over' ? 'next' : game.mode === 'coop' ? 'checkpoint' : 'continue')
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
  if (button[1] || (button[9] && panel !== 'lobby' && (panel !== 'main' || game.paused))) {
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape' }))
    return
  }
  if (button[9]) {
    ui.querySelector<HTMLElement>('.hot:enabled, [data-action=skip]')?.click()
    return
  }
  const items = Array.from(ui.querySelectorAll<HTMLElement>('button:enabled:not([data-action=join]),#code,input[type=range]')).filter(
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
  if (button[0] && current < 0 && panel === 'main' && game.phase === 'brief' && !set()) return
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
  if (item instanceof HTMLInputElement && item.type === 'range' && (button[14] || button[15])) {
    item.valueAsNumber += button[14] ? -5 : 5
    item.dispatchEvent(new Event('input', { bubbles: true }))
    return
  }
  const dir = button[12] || button[14] ? -1 : button[13] || button[15] ? 1 : 0
  if (!dir) return
  auto = 0
  // Letters sit in two rows of nine.
  if (item.dataset.letter && (button[12] || button[13])) {
    const next = items[index + dir * 9]
    ;(next?.dataset.letter ? next : items.find((e) => (dir > 0 ? e.dataset.action === 'back' : e.id === 'code')))?.focus()
    return
  }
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
// Seats and controllers outside play: joining, leaving and coming back.
function join(fresh: number[], pressed: boolean[]) {
  if (visit) return
  const taken = (i: number) => seats.some((s) => s.id === i)
  if (panel === 'lobby' && game.phase === 'menu') {
    // One controller can show up twice. Its copy presses at the same moment.
    const left = seats.findIndex((s) => s.state?.lost)
    if (left >= 0) {
      seats.splice(left, 1)
      refresh()
      return
    }
    const id = fresh.some(taken) ? undefined : fresh[0]
    if (id !== undefined && seats.length < (lobby.battle ? 4 : 2)) {
      seats.push(Seat.controller(id))
      sound.resume()
      sound.play('press')
      refresh()
      pressed.fill(false)
    } else if (pressed[1] && seats.findIndex((s) => s.id === pad.index) > 0) {
      seats = seats.filter((s) => s.id !== pad.index)
      refresh()
      pressed.fill(false)
    }
    return
  }
  const gone = seats.find((s) => s.away && s.pad),
    id = fresh.find((i) => !taken(i))
  if (!gone || id === undefined) return
  gone.adopt(id)
  say('Player ' + (seats.indexOf(gone) + 1) + ' is back.')
  pressed.fill(false)
}
function frame(now: number) {
  const controller = pad.read(),
    fresh = joiner.read()
  for (const seat of seats) {
    const state = seat.read()
    if (state) seat.away = seat.away ? !state.used : state.lost
  }
  if (!document.hidden && document.hasFocus()) {
    const shared = seats.length > 0 && (panel === 'lobby' || !single())
    if (shared) join(fresh, controller.pressed)
    if (controller.used && !(shared && playing())) using('pad')
    else if (!refused && unsupportedPad()) {
      refused = true
      say('This browser doesn’t support that controller.')
    }
    const lost = shared ? seats.findIndex((s) => s.state?.lost) : controller.lost ? 0 : -1
    if (lost >= 0) {
      if (!shared) using(coarse.matches ? 'touch' : 'keys')
      say(shared ? 'Player ' + (lost + 1) + '’s controller disconnected.' : 'Controller disconnected.')
    }
    if (lost >= 0 && (playing() || count || auto)) blur()
    else {
      if (playing()) {
        menuStick.reset()
        if (shared ? seats.some((s) => s.state?.pressed[9]) : controller.pressed[9]) pause()
        else if (!shared) {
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
  if (flight && !document.hidden) {
    if (ready && !flight.landed)
      flight.land(
        view.still(game),
        game.players.map(({ x, y, body, aim }) => ({ x, y, body, aim })),
      )
    if (!flight.step(dt)) endFlight(true)
  }
  if (!document.hidden && set()) {
    if (!delay && auto > 0 && (auto -= dt) <= 0) action('next')
    else if (count > 0) {
      const old = Math.ceil(count / 0.8)
      count -= dt
      if (count <= 0 && visit) count = 0.01
      else if (count <= 0) {
        action('skip')
        requestAnimationFrame(frame)
        return
      } else if (old !== Math.ceil(count / 0.8)) {
        const number = ui.querySelector('.count strong')
        if (number) number.textContent = String(Math.ceil(count / 0.8))
        sound.play('beep')
      }
    }
  }
  if (!document.hidden && playing() && ready) {
    // Alone, a controller, keys, mouse and touch all drive the same tank.
    const own = seats.length && !single() ? undefined : controller,
      here = Math.max(0, seats.findIndex((t) => t.here)),
      hero = game.players[here],
      inputs = seats.length ? seats.map((t) => t.input) : [input]
    input.x = pressed('KeyD', 'ArrowRight') - pressed('KeyA', 'ArrowLeft')
    input.y = pressed('KeyS', 'ArrowDown') - pressed('KeyW', 'ArrowUp')
    input.moveScale = 1
    if (own?.move) {
      input.x = own.move.x
      input.y = own.move.y
      input.moveScale = Math.min(1, Math.hypot(input.x, input.y))
    }
    if (own?.aim) {
      pointer = undefined
      input.aim = {
        x: hero.x + own.aim.x * 7,
        y: hero.y + own.aim.y * 7,
      }
    } else if (own && pad.active && !pointer)
      input.aim = {
        x: hero.x + Math.cos(hero.aim) * 7,
        y: hero.y + Math.sin(hero.aim) * 7,
      }
    if (touch.left?.active) {
      input.x = touch.left.dx
      input.y = touch.left.dy
      input.moveScale = 1
    }
    const stick = settings.twin && touch.right?.active ? touch.right : undefined
    const touchAim = settings.twin
      ? stick
        ? { x: hero.x + stick.dx, y: hero.y + stick.dy / sin }
        : undefined
      : touch.aim((x, y) => view.world(x, y))
    if (touchAim) input.aim = touchAim
    else if (pointer) input.aim = view.world(pointer.x, pointer.y)
    const sight = !!stick || !!(own && pad.active && !pointer && !touchAim)
    if (own?.fire) presses.push({})
    view.sights = [sight]
    seats.forEach((seat, i) => {
      view.sights[i] = seat.pad ? true : sight
      seat.steer(game.players[i])
    })
    acc += dt
    // Round to the nearest step. Browsers round frame times, and an exact
    // comparison turns that into uneven motion and shots one frame late.
    while (acc >= STEP / 2 && playing()) {
      if (stick) {
        input.aim = { x: hero.x + stick.dx, y: hero.y + stick.dy / sin }
      }
      const press = presses.shift()
      input.fire = !!(press || stick)
      input.hold = !press
      if (press?.aim) input.aim = press.aim
      if (input.fire || input.x || input.y || input.mine)
        game.device = press?.aim || touch.left || touchAim ? 'touch' : pad.active ? 'pad' : 'keys'
      const wave = game.wave
      for (const seat of seats)
        if (seat.post) Object.assign(seat.input, seat.post.next())
        else if (seat.pad) {
          seat.input.hold = false
          seat.input.fire = seat.shots > 0
          if (seat.shots) seat.shots--
        }
      if (visit) {
        try {
          visit.mirror.step(input)
        } catch {
          // Only a broken host sends what cannot be played.
          depart('Connection lost.')
          break
        }
      }
      else game.step(...inputs)
      if (game.wave !== wave) sound.play('go')
      acc -= STEP
      for (const i of inputs) i.fire = i.mine = i.detonate = false
    }
    if (visit) {
      visit.link?.fling(visit.mirror.packet())
      game.events.push(...visit.inbox.splice(0))
    } else if (guests().length) {
      if (game.events.length) for (const s of guests()) s.link!.send({ k: 'e', n: game.serial, l: packEvents(game.events) })
      if (now - fed > 30) {
        fed = now
        const snap = feed.read(game, seats.map((s) => s.input))
        for (const s of guests()) s.link!.fling({ k: 's', a: s.post!.seq, ...snap })
      }
    }
    updateHUD()
    sound.tread(game.players.reduce((n, t) => n + t.distance, 0), game.serial)
    for (const e of game.events) sound.play(e.type, e.kind === 'blue')
    if (game.phase !== lastPhase) {
      // A failed save matters more than a failed log entry.
      if (game.crew === 1) log(game, (s) => unsaved || say(s))
      // Arm once on victory so blur during the impact can cancel advancement.
      // The wait only starts once the results are visible. Rewards get longer.
      if (game.phase === 'clear' && game.mode !== 'practice')
        auto = game.bonus || game.toppers.length || game.discovered.length ? 4.5 : 3
      delay = 0.78
      resetInput()
      field.classList.remove('playing')
      status.innerHTML = ''
      tell()
    }
    if (visit) visit.mirror.draw(dt, () => view.render(game, dt))
    else view.render(game, dt)
    game.events.length = 0
    frames++
  } else if (delay > 0) {
    if (visit) game.events.push(...visit.inbox.splice(0))
    for (const e of game.events) sound.play(e.type, e.kind === 'blue')
    view.render(game, dt)
    game.events.length = 0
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
// Closing the page tells the others at once.
window.addEventListener('pagehide', () => {
  closeRoom()
  visit?.link?.send({ k: 'bye' })
})
// An invite link goes straight in.
const invited = new URLSearchParams(location.search).get('join')?.toUpperCase()
if (invited) {
  typed = invited.slice(0, 4)
  history.replaceState(null, '', location.pathname)
  panel = 'join'
  refresh()
  void enter(typed)
}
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
        crew: game.crew,
        coop: game.coop,
        battle: game.battle,
        seats: seats.map((t) => ({ id: t.id, away: t.away, online: t.online, rtt: t.link?.rtt })),
        room: room?.code,
        visit: visit && { you: visit.you, lead: visit.mirror.lead, rtt: visit.link?.rtt },
        panel,
        count,
        tick: game.tick,
        walls: game.walls,
        wheels: game.wheels,
        fired: game.stats.shots,
        shots: game.shots,
        mines: game.mines,
        freight: game.freight ? { branch: game.freight.branch, choice: game.freight.routeChoice, pos: game.freight.pos, cars: game.freight.cars } : null,
        ready,
        delay,
      }),
      weather: (lag: number, loss: number) => Object.assign(weather, { lag, loss }),
      cut: () => (visit?.link ?? guests()[0]?.link)?.close(),
      project: (x: number, y: number) => {
        const b = field.getBoundingClientRect(),
          v = view.screen({ x, y })
        return {
          x: b.left + (v.x * b.width) / view.fxWidth,
          y: b.top + (v.y * b.width) / view.fxWidth,
        }
      },
      stage: (stage: number, coop = false) => {
        if (!levels[stage]) return
        delay = 0
        panel = 'main'
        if (coop) game.startCoop()
        else game.start('classic')
        game.stage = stage
        game.load()
        refresh()
      },
      end: (won: boolean) => {
        if (!playing()) return
        for (const t of game.tanks) if (t.alive && (won ? t.kind !== 'blue' : t.kind === 'blue')) game.kill(t)
        // Test outcomes enter the same update and transition code as real impacts.
      },
    },
  })
}
