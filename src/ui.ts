import { ranking, checkpointFree } from './records'
import { guide } from './guide'
import { hatPiece, devMode, finish } from './save'
import { arenas, goal } from './battle'
import { coats } from './models'
import { foe } from './tactics'
import { table, sharing, privateLab, hosted } from './lab'
import { type Game } from './game'
import { available, milestones } from './save'
import { levels } from './levels'
declare const __VERSION__: string
declare const __BUILD_ID__: string
export const num = (n: number) => String(n).padStart(2, '0')
export type Panel =
  'lobby' | 'join' | 'joining' | 'lost' | 'coop-fresh' | 'records' | 'guide' | 'lab' | 'fresh' | 'garage' | 'main' | 'choose' | 'settings' | 'reset' | 'restart' | 'leave' | 'wipe'
const heart =
  '<svg class="heart" viewBox="0 0 32 30" aria-hidden="true"><defs><radialGradient id="red" cx="36%" cy="23%" r="72%"><stop stop-color="#ff9671"/><stop offset=".51" stop-color="#fa5131"/><stop offset="1" stop-color="#c83315"/></radialGradient></defs><path fill="url(#red)" d="M16 6C11 -2 1 1 1 10C1 16 10 24 14 27Q16 29 18 27C24 22 31 16 31 10C31 1 21 -2 16 6"/><path fill="none" stroke="#ffc8a1" stroke-linecap="round" stroke-width="2" d="M5 10Q5 7 8 6"/></svg>'
const lock =
  '<svg viewBox="0 0 24 24"><path d="M7 11V8a5 5 0 1 1 10 0v3" stroke="#ffe4be" stroke-width="3" fill="none"/><rect x="3" y="10" width="18" height="12" rx="3" fill="#ffe4be"/><circle cx="12" cy="16" r="2.4" fill="#573122"/></svg>'
export type Device = 'keys' | 'pad' | 'touch' | 'online'
const kbd = (s: string) => '<kbd>' + s + '</kbd>'
export const controls = (twin: boolean, device: Device, pause = true) => {
  const rows =
    device === 'pad'
      ? [
          ['Drive', 'Left stick'],
          ['Aim', 'Right stick'],
          ['Fire', 'RT'],
          ['Mine', 'LB drops · RB pops'],
          ['Pause', 'Menu'],
        ]
      : device === 'touch'
        ? [
            ['Drive', 'Drag the left stick'],
            ['Fire', twin ? 'Drag and hold the right stick' : 'Tap the target'],
            twin ? ['Stop', 'Let go or center it'] : ['Aim', 'Hold and drag'],
            ['Mine', 'Mine drops · Pop sets it off'],
          ]
        : [
            ['Drive', kbd('WASD') + ' or ' + kbd('Arrows')],
            ['Aim', 'Mouse'],
            ['Fire', 'Click or ' + kbd('F')],
            ['Mine', kbd('Space') + ' drops · ' + kbd('E') + ' pops'],
            ['Pause', kbd('Esc')],
          ]
  return (
    '<div class="controls">' + rows.filter(([name]) => pause || name !== 'Pause').flat().map((text) => '<span>' + text + '</span>').join('') + '</div>'
  )
}
export const hats = [
  'None',
  'Top hat',
  'Cap',
  'Daisy',
  'Cowboy',
  'Viking',
  'Propeller',
  'Party',
  'Duck',
  'Crown',
  'Engineer',
  'Glazed crown',
]
export const finishes = ['Cobalt', 'Rose', 'Lagoon', 'Lilac', 'Gold']
// Painted art carries the finish in its name: bluebody, bluebody1 and so on.
export const art = (name: string, paint: number) => './plates/' + name + (paint || '') + '.webp'
const btn = (action: string, text: string, cls = '', label = '') =>
  '<button class="' + cls + '"' + (label && ' aria-label="' + label + '"') + ' data-action="' + action + '">' + text + '</button>'
const hot = (action: string, text: string) => btn(action, text, 'hot')
const card = (content: string) =>
  '<div class="shade"><section class="card">' + content + '</section></div>'
const row = (...content: string[]) => '<div class="row actions">' + content.join('') + '</div>'
const title = (s: string) => '<h1>' + s + '</h1>'
const note = (s: string) => '<p>' + s + '</p>'
// A briefing with a tip waits for the player instead of starting itself.
const tip = (s: string) => '<p class="tip">' + s + '</p>'
const count = (n: number, one: string) => n + ' ' + one + (n === 1 ? '' : 's')
const back = btn('back', 'Back')
const found = (g: Game) =>
  (g.discovered.length ? '<p class="discovery" role="status">New Field Guide entries · ' + g.discovered.length + '</p>' : '') +
  (g.toppers.length ? '<p class="discovery" role="status">New topper · ' + hats[g.toppers.at(-1)!] + '</p>' : '')
// The mission a saved co-op run goes on from.
const coopStage = (g: Game) =>
  !g.coop ? 0 : g.coop.over ? Math.floor(g.coop.stage / 5) * 5 : g.coop.stage
const badge = (seat: number, paint: number) =>
  '<em style="background:' + coats[paint] + '">' + (seat + 1) + '</em>'
// The join screen: who is in, and what they are about to play.
// Online, `code` is the room, `you` the place of a guest, `gone` who dropped out.
export type Lobby = { seats: Device[]; battle: boolean; teams: boolean; arena: number; code?: string; you?: number; gone?: number }
function score(g: Game) {
  const b = g.battle!
  return (
    '<div class="score">' +
    b.wins
      .map((n, side) =>
        '<span' + (side === b.winner && g.phase !== 'brief' ? ' class="won"' : '') + ' role="img" aria-label="' + sideName(g, side) + ': ' + n + ' of ' + goal + '">' +
        b.sides.map((s, seat) => (s === side ? badge(seat, g.paint(seat)) : '')).join('') +
        Array.from({ length: goal }, (_, i) => '<i' + (i < n ? ' class="full"' : '') + '></i>').join('') +
        '</span>',
      )
      .join('') +
    '</div>'
  )
}
const sideName = (g: Game, side: number) =>
  g.battle!.teams ? finishes[g.coat(side)] + ' team' : 'Player ' + (side + 1)
// Only worth saying when it was the player's own doing.
const blame = (g: Game) =>
  g.stats.cause === 'own-shot' ? note('Hit by your own shot') : g.stats.cause === 'own-mine' ? note('Caught by your own mine') : ''
export function overlay(g: Game, panel: Panel, selected = 0, tab = 'audio', device: Device = 'keys', lobby: Lobby = { seats: [], battle: false, teams: false, arena: -1 }) {
  const classic = g.mode !== 'practice',
    coop = g.mode === 'coop',
    save = g.save
  const guest = lobby.you !== undefined,
    // Anyone who dropped out can come back with the same code.
    gone = lobby.gone !== undefined && lobby.code ? note('Player ' + (lobby.gone + 1) + ' can rejoin · ' + lobby.code) : ''
  const stage =
    '<h2>' +
    (classic
      ? g.stage < 5
        ? 'Cutting mat'
        : g.stage < 10
          ? 'Ceramics bench'
          : g.stage < 15
            ? 'Drafting table'
            : g.stage < 20
              ? 'Model railway'
              : 'The Kiln'
      : 'Practice') +
    ' &nbsp;·&nbsp; Mission ' +
    num(g.stage + 1) +
    '</h2>'
  const tally = Object.entries(g.tally)
    .map(
      ([k, n]) =>
        '<span><i style="background-image:url(./plates/' +
        k +
        '.webp)"></i>' +
        (
          {
            brown: 'Brown',
            amber: 'Orange',
            red: 'Red',
            mint: 'Purple',
            plum: 'Green',
            gold: 'Yellow',
            ivory: 'Ivory',
            coal: 'Charcoal',
            viper: 'Viper',
            oracle: 'Oracle',
            warden: 'Warden',
            guard: 'Guard',
            king: 'Sovereign',
          } as Record<string, string>
        )[k] +
        '<strong>' +
        n +
        '</strong></span>',
    )
    .join('')
  const totals =
    '<div class="tally">' +
    tally +
    '<b>Total squashed &nbsp;' +
    Object.values(g.tally).reduce((x, y) => x + y, 0) +
    '</b></div>'
  const nextHat = hats.findIndex((_, i) => !available(save).includes(i))
  if (panel === 'records') {
    const runs = ranking(save.records)
    const complete = runs.filter((r) => r.complete)
    const fastest = [...complete].sort((a,b) => a.ticks-b.ticks)[0]
    const clock = (ticks: number) => Math.floor(ticks / 7200) + ':' + String(Math.floor(ticks / 120) % 60).padStart(2,'0')
    return card(title('Records') +
      '<div class="records"><label for="nickname">Initials or name</label><input id="nickname" maxlength="12" autocomplete="off" value="' + save.nickname + '">' +
      '<p>Ranked by missions cleared, deaths, then time.</p><div class="record-list">' +
      (runs.length ? runs.slice(0,10).map((r,i) => '<div><b>' + (i+1) + ' · ' + r.name + '</b><span>' + r.progress + '/25 · ' + count(r.deaths, 'death') + ' · ' + count(r.checkpoints, 'checkpoint') + ' used · ' + clock(r.ticks) + ' · ' + ({ongoing:'ongoing',gameover:'game over',abandoned:'ended',complete:'complete'}[r.outcome]) + '</span></div>').join('') : '<p>No ranked runs yet. Play Classic to start one.</p>') +
      '</div><p>Fastest finish · ' + (fastest ? fastest.name + ' · ' + clock(fastest.ticks) : '—') + '</p>' +
      '<p>Perfect · ' + (complete.some(r=>r.deaths===0) ? 'Earned' : '—') + ' &nbsp; · &nbsp; Checkpoint-free · ' + (complete.some(r=>r.checkpoints===0) ? 'Earned' : '—') + '</p>' +
      (save.run && !save.run.stats?.history ? '<p>Your run isn’t ranked. It was left mid-mission or began on an older version.</p>' : '') +
      (save.records.some(r => !r.history) ? '<p>Some older or interrupted runs aren’t ranked.</p>' : '') +
      '<p>The clock stops while you’re paused. Saved on this device only.</p></div>' + hot('settings','Back'))
  }
  if (panel === 'guide')
    return card(
      title('Field Guide') +
        '<div class="guide-list">' + guide.map((entry) =>
          save.encountered.includes(entry.id)
            ? '<article><span class="guide-tank" aria-hidden="true" style="--tank:url(/plates/' + entry.id + '.webp)"></span><div><strong>' + entry.name + '</strong> <span class="guide-role">' + entry.label + '</span>' + (entry.specialist ? ' <span class="guide-specialist">Specialist</span>' : '') + '<p>' + entry.role + '</p>' + (entry.mark ? '<p class="guide-mark">Look for: ' + entry.mark + '</p>' : '') + '</div></article>'
            : '<article class="locked"><span>?</span><div><strong>Unknown tank</strong><p>Meet one to fill this in</p></div></article>',
        ).join('') + '</div>' + hot('back', 'Back'),
    )
  if (panel === 'garage')
    return card(
      title('Customize') +
        '<div class="sample" style="--sample:url(/plates/sample' +
        save.paint +
        '.webp)"><i></i><b>' +
        (save.hat ? '<img src="./plates/piece' + hatPiece(save.hat) + '.webp" alt="">' : '') +
        '</b></div>' +
        btn('paint', 'Paint · ' + finishes[save.paint]) +
        btn('hat', 'Topper · ' + hats[save.hat]) +
        (nextHat >= 0 ? note(hats[nextHat] + ' · Clear mission ' + num(milestones[nextHat]) + ' in Classic') : '') +
        hot('back', 'Done'),
    )
  if (panel === 'lab')
    return card(
      title('Playtest log') +
        '<div class="log">' +
        table() +
        '</div>' +
        note(
          hosted
            ? sharing
              ? '<span id="pair">Pairing…</span>'
              : 'Sends later results to the developer once this device is approved.'
            : privateLab
              ? 'Sync sends later results to this computer until you stop it.'
              : 'Last 200 results are stored on this device.',
        ) +
        row(
          privateLab ? btn('share', sharing ? 'Stop sync' : 'Enable sync') : '',
          btn('export', 'Export'),
          btn('wipe', 'Erase log'),
        ) +
        row(btn('music', 'Play your own music'), hot('settings', 'Back')),
    )
  if (panel === 'wipe')
    return card(
      title('Erase the Playtest log?') +
        note('Export it first if you want to keep it.') +
        row(hot('lab', 'Back'), btn('erase', 'Erase log')),
    )
  if (panel === 'settings') {
    // The Kiln brings its own music unless the player has picked a track.
    const song =
      g.phase !== 'menu' && g.stage >= 20 && !save.trackOverride
        ? 'The Kiln'
        : save.track === 'march'
          ? 'Tin Parade'
          : 'Night Shift'
    const toggle = (action: string, on: boolean, label: string) =>
      `<button role="switch" aria-label="${label}" aria-checked="${on}" data-action="${action}">${on ? 'On' : 'Off'}</button>`
    const volume = (name: string, id: string, level: number, action: string, on: boolean) =>
      `<div class="option">${name}<input type="range" id="${id}" aria-label="${name} volume" value="${level}">${toggle(action, on, name)}</div>`
    const section =
      tab === 'audio'
        ? volume('Effects', 'sfx', save.sfx, 'mute', !save.muted) +
          volume('Music', 'musicVolume', save.musicVolume, 'band', !save.musicOff) +
          '<div class="option">Soundtrack' +
          btn('track', song + ' ↔', '', 'Soundtrack: ' + song) +
          '</div>'
        : tab === 'controls'
          ? (matchMedia('(pointer:coarse)').matches
              ? '<div class="option">Touch' +
                btn('touch-mode', save.twin ? 'Twin stick' : 'Tap to fire', '', 'Touch: ' + (save.twin ? 'Twin stick' : 'Tap to fire')) +
                '</div>'
              : '') + controls(save.twin, device)
          : tab === 'display'
            ? '<div class="option"><span>Graphics<small>' +
              (save.quality === 'fine' ? 'More visual detail' : 'Smoother frame rate') +
              '</small></span>' +
              btn(
                'quality',
                save.quality === 'fine' ? 'Quality' : 'Performance',
                '',
                'Graphics: ' + (save.quality === 'fine' ? 'Quality' : 'Performance'),
              ) +
              '</div>' +
              `<label class="option"><span>Shake <output id="amount">${save.shake ? save.shake + '%' : 'Off'}</output></span><input aria-label="Screen shake" type="range" id="shake" value="${save.shake}"></label>` +
              (document.fullscreenEnabled
                ? '<div class="option">Fullscreen' +
                  btn(
                    'screen',
                    document.fullscreenElement ? 'Leave' : 'Enter',
                    '',
                    document.fullscreenElement ? 'Leave fullscreen' : 'Enter fullscreen',
                  ) +
                  '</div>'
                : '')
            : (g.phase === 'menu'
                ? '<div class="option"><span>Records<small>Classic runs on this device</small></span>' +
                  btn('records', 'View', '', 'View Records') +
                  '</div><div class="option"><span>Developer mode<small>All missions · separate save</small></span>' +
                  toggle('developer', devMode, 'Developer mode') +
                  '</div>'
                : '') +
              '<div class="option"><span>Playtest log<small>Every try, Practice included</small></span>' +
              btn('lab', 'View', '', 'View Playtest log') +
              '</div>' +
              (g.phase === 'menu'
                ? '<div class="option">' +
                  (devMode ? 'Developer save' : 'Saved progress') +
                  btn('reset', 'Erase data') +
                  '</div>'
                : '')
    return card(
      '<div class="prefs"><header>' +
        title('Settings') +
        '<small>v' +
        __VERSION__ +
        ' (Alpha) · ' +
        __BUILD_ID__ +
        '</small>' +
        hot('back', 'Done') +
        '</header><nav>' +
        ['Audio', 'Controls', 'Display', 'Advanced']
          .map((label) =>
            btn('tab-' + label.toLowerCase(), label, tab === label.toLowerCase() ? 'active' : '').replace(
              '<button',
              '<button aria-pressed="' + (tab === label.toLowerCase()) + '"',
            ),
          )
          .join('') +
        '</nav><section>' +
        section +
        '</section></div>',
    )
  }
  if (panel === 'reset')
    return card(
      title('Erase everything?') +
        note(
          devMode
            ? 'This erases the developer save.<br>All missions stay open.'
            : 'This erases your run, unlocks, Field Guide,<br>Records, Playtest log and settings.',
        ) +
        row(hot('settings', 'Back'), btn('confirmReset', 'Erase data')),
    )
  const tabs = (on: string) =>
    '<nav class="modes">' +
    [['mode-coop', 'Co-op'], ['mode-battle', 'Battle'], ['mode-join', 'Join']]
      .map(([action, label]) => btn(action, label, on === action ? 'active' : '').replace('<button', '<button aria-pressed="' + (on === action) + '"'))
      .join('') +
    '</nav>'
  if (panel === 'join')
    return card(
      tabs('mode-join') +
        '<label class="code" for="code">Room code<input id="code" maxlength="4" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="····" value="' + (lobby.code ?? '') + '"></label>' +
        // For a controller, which cannot type.
        '<div class="letters">' + Array.from('BCDFGHJKMNPQRTVWXZ', (c) => '<button data-action="letter-' + c + '" data-letter="' + c + '">' + c + '</button>').join('') + '</div>' +
        row(btn('back', 'Back'), hot('enter', 'Join')),
    )
  if (panel === 'joining') return card(title('Joining ' + lobby.code) + '<p role="status">Connecting…</p>' + row(btn('mode-join', 'Cancel')))
  if (panel === 'lost') return card(title('Connection lost') + '<p role="status">Reconnecting…</p>' + row(btn('menu', 'Main menu')))
  if (panel === 'lobby') {
    const { seats, battle } = lobby,
      stage = battle ? 0 : coopStage(g),
      here = seats.some((s) => s === 'keys' || s === 'touch'),
      teams = battle && lobby.teams && seats.length === 4
    // One empty place at a time. Co-op has two, a battle up to four.
    const places = Array.from({ length: Math.min(battle ? 4 : 2, Math.max(2, seats.length + 1)) }, (_, i) => {
      const look = teams ? Number(i > 1) : i,
        paint = g.looks?.paints[look] ?? finish(save, look)
      const top =
        '<h2>' + badge(i, paint) + 'Player ' + (i + 1) + '</h2>' +
        '<div class="ride"><img src="' + art('bluebody', paint) + '" alt=""><img src="' + art('bluehead', paint) + '" alt=""></div>'
      if (i === lobby.you) return '<div class="seat">' + top + controls(save.twin, device, false) + '</div>'
      if (seats[i] === 'online') return '<div class="seat">' + top + '<p>Online</p></div>'
      if (seats[i]) return '<div class="seat">' + top + controls(save.twin, seats[i], false) + '</div>'
      if (guest) return '<div class="seat open">' + top + '<p>Open</p></div>'
      // The code sits in the next free place.
      const code = lobby.code && i === seats.length ? '<p class="key">Room code<strong>' + lobby.code + '</strong></p>' : ''
      return here
        ? '<div class="seat open">' + top + code + '<p>' + (code ? 'or press' : 'Press') + ' A on a controller</p></div>'
        : '<button class="seat open" data-action="join">' + top + code + '<p>' + (code ? 'or press' : 'Press') + ' A or click here</p></button>'
    })
    const arena = 'Arena · ' + (lobby.arena < 0 ? 'Mixed' : levels[arenas[lobby.arena].stage].name)
    if (guest)
      return card(
        '<h2>' + (battle ? 'Battle' + (teams ? ' &nbsp;·&nbsp; 2 v 2' : '') + ' &nbsp;·&nbsp; ' + arena : 'Co-op') + '</h2>' +
          '<div class="seats n' + places.length + '">' + places.join('') + '</div>' +
          note('Waiting for Player 1') +
          row(btn('menu', 'Leave')),
      )
    return card(
      tabs(battle ? 'mode-battle' : 'mode-coop') +
        '<div class="seats n' + places.length + '">' + places.join('') + '</div>' +
        row(
          btn('back', 'Back'),
          stage ? btn('coop-fresh', 'New run') : '',
          battle && seats.length === 4 ? btn('teams', teams ? '2 v 2' : 'Free for all') : '',
          battle ? btn('arena', arena) : '',
          lobby.code === undefined
            ? btn('invite', 'Invite online')
            : lobby.code
              ? seats.length < places.length
                ? btn('copy', 'Copy link')
                : ''
              : '<button disabled>Opening…</button>',
          hot(
            battle ? 'battle' : 'coop',
            stage ? (g.coop?.over ? 'Checkpoint · ' : 'Mission ') + num(stage + 1) : 'Start',
          ).replace('<button', seats.length < 2 ? '<button disabled' : '<button'),
        ),
    )
  }
  if (panel === 'coop-fresh')
    return card(
      title('Start a new run?') +
        note('This replaces your co-op run.') +
        row(hot('lobby-back', 'Back'), btn('coop-new', 'New run')),
    )
  if (panel === 'fresh')
    return card(
      title('Start a new run?') +
        note('This replaces your saved run. Toppers and unlocked missions stay.') +
        row(hot('back', 'Back'), btn('fresh', 'New run')),
    )
  if (panel === 'leave' || panel === 'restart')
    return card(
      title(panel === 'leave' ? (coop ? 'Leave co-op?' : 'Leave Classic?') : 'Start a new run?') +
        note(
          panel === 'leave'
            ? 'You’ll come back to the start of this mission.' +
                (g.runStats?.history ? '<br>If you continue it, this run won’t be ranked.' : '')
            : 'This ends your current run.',
        ) +
        (panel === 'leave'
          ? row(hot('back', 'Back'), btn('menu', 'Leave'))
          : row(hot('back', 'Back'), btn('again', 'New run'))),
    )
  if (panel === 'choose') {
    const i = selected,
      chapter = Math.floor(i / 5),
      l = levels[i]
    return (
      '<section id="missions"><header>' +
      back +
      (devMode ? '<h1>Dev · Missions</h1>' : '<h1>Missions</h1>') +
      (save.run ? btn('classic', 'New run') : '') +
      '</header><div class="index">' +
      '<nav class="chapters">' +
      ['Cutting mat', 'Ceramics bench', 'Drafting table', 'Model railway', 'The Kiln']
        .map(
          (label, n) =>
            `<button data-action="chapter-${n}" aria-pressed="${n === chapter}" aria-label="${num(n * 5 + 1)}–${num(n * 5 + 5)}, ${label}">${num(n * 5 + 1)}–${num(n * 5 + 5)}</button>`,
        )
        .join('') +
      '</nav><strong>' +
      ['Cutting mat', 'Ceramics bench', 'Drafting table', 'Model railway', 'The Kiln'][chapter] +
      '</strong>' +
      levels
        .flatMap((level, j) => (Math.floor(j / 5) === chapter ? [{ level, j }] : []))
        .map(
          ({ level, j }) =>
            '<button class="tile" data-action="pick-' +
            j +
            '" ' +
            (j >= g.practiceLimit ? 'disabled' : '') +
            ' aria-pressed="' +
            (j === i) +
            '">' +
            num(j + 1) +
            '　' +
            level.name +
            (j >= g.practiceLimit ? lock : '') +
            '</button>',
        )
        .join('') +
      '</div><div class="print"><img alt="' +
      l.name +
      '" src="./plates/spawn' +
      i +
      '.webp"><footer>' +
      (i < g.practiceLimit
        ? hot('stage-' + i, 'Practice ' + num(i + 1))
        : '<button disabled>Locked</button>') +
      '</footer></div></section>'
    )
  }
  if (g.phase === 'menu') {
    const toy = (kind: string) =>
      '<div class="toy ' +
      kind +
      '"><i></i><div><img src="' +
      art(kind + 'body', kind === 'blue' ? save.paint : 0) +
      '" alt=""><img src="' +
      art(kind + 'head', kind === 'blue' ? save.paint : 0) +
      '" alt=""></div>' +
      (kind === 'blue' && save.hat
        ? '<img class="topper" src="./plates/piece' + hatPiece(save.hat) + '.webp" alt="">'
        : '') +
      '</div>'
    return (
      '<div id="bench"><h1>Clay <span>Tanks</span></h1>' +
      toy('blue') +
      toy('amber') +
      '<nav id="home" class="stack">' +
      (save.run
        ? hot('continue', save.run.lives ? 'Continue' : 'Checkpoint · ' + num(Math.floor(save.run.stage / 5) * 5 + 1))
        : hot('classic', 'Classic')) +
      btn('choose', 'Missions') +
      btn('lobby', 'Multiplayer') +
      btn('settings', 'Settings') +
      btn('guide', 'Field Guide') +
      '</nav>' +
      btn('garage', 'Customize', 'garage') +
      '</div>'
    )
  }
  if (g.battle) {
    const b = g.battle,
      head = '<h2>Battle &nbsp;·&nbsp; ' + g.level.name + '</h2>',
      leave = btn('menu', 'Main menu')
    if (g.paused)
      return card(
        head +
          title('Paused') + gone +
          '<div class="stack">' + hot('pause', 'Resume') + btn('settings', 'Settings') + (guest ? '' : btn('again', 'New match')) + leave + '</div>',
      )
    if (g.phase === 'brief')
      return card(head + title('Round ' + (b.round + 1)) + (b.round ? '' : note('First to ' + goal + ' wins')) + score(g) + row(leave, hot('next', 'Start')))
    if (g.phase === 'clear')
      return card(head + title(b.winner < 0 ? 'Draw!' : sideName(g, b.winner) + ' scores!') + score(g) + row(leave, hot('next', 'Next round')))
    if (g.phase === 'victory')
      return card(head + title(sideName(g, b.winner) + ' wins!') + score(g) + row(leave, guest ? '' : btn('players', 'Players'), hot('next', 'Rematch')))
    return ''
  }
  if (g.paused)
    return card(
      stage +
        title('Paused') + gone +
        '<div class="stack">' +
        hot('pause', 'Resume') +
        btn('settings', 'Settings') +
        (guest ? '' : btn(classic ? 'restart' : 'again', classic ? 'New run' : 'Retry mission')) +
        btn(guest ? 'menu' : classic ? 'leave' : 'choose', classic ? 'Main menu' : 'Missions') +
        '</div>',
    )
  const enemies = g.active.filter(foe).length + g.tanks.length - g.crew - g.waveEnd
  if (g.phase === 'brief')
    return card(
      stage +
        title(g.level.name) +
        note(
          enemies +
            ' ' +
            (enemies === 1 ? 'enemy' : 'enemies') +
            (classic && !coop ? ' · ' + (g.lives === 1 ? 'last life' : g.lives + ' lives') : ''),
        ) +
        (g.stage === 0 && !coop && !(g.save.learned & 1)
          ? tip('Squash every tank. Your own shots can bounce back and hit you.') +
            '<hr>' +
            controls(save.twin, device)
          : '') +
        (g.stage === 2 && !(save.learned & 4) ? tip('Mines break cracked clay. Drop one and get clear.') : '') +
        (g.stage === 18 && !(save.learned & (1 << 18)) ? tip(g.level.hint) : '') +
        row(btn(classic ? 'menu' : 'choose', classic ? 'Main menu' : 'Missions'), hot('next', 'Start')),
    )
  const hearts = note(g.lives === 1 ? 'Last life' : g.lives + ' lives left')
  if (g.phase === 'hit')
    return card(
      stage +
        title('Squashed!') +
        blame(g) +
        (classic ? hearts : '') +
        row(btn(classic ? 'menu' : 'choose', classic ? 'Main menu' : 'Missions'), hot('next', 'Retry')),
    )
  if (g.phase === 'clear')
    return card(
      stage +
        title('Mission clear!') +
        found(g) +
        (classic ? totals : '') +
        (g.bonus
          ? '<div class="life-award" role="status">' +
            heart.replaceAll('red', 'bonusheart') +
            '<strong>+1 LIFE</strong></div>'
          : '') +
        row(
          btn(classic ? 'menu' : 'choose', classic ? 'Main menu' : 'Missions'),
          hot('next', classic ? 'Next mission' : 'Replay'),
        ),
    )
  if (g.phase === 'over')
    return card(
      stage +
        title('Game over') +
        totals +
        row(
          btn('menu', 'Main menu'),
          guest ? '' : btn(coop ? 'again' : 'classic', 'New run'),
          hot(coop ? 'checkpoint' : 'continue', 'Checkpoint · ' + num(Math.floor(g.stage / 5) * 5 + 1)),
        ),
    )
  if (g.phase === 'victory')
    return card(
      title('All clear!') +
        found(g) +
        totals +
        note('You cleared all 25 missions!') +
        (g.runStats?.history && g.runStats.complete && g.runStats.checkpoints === 0 ? note('Checkpoint-free · Gold paint earned!') : '') +
        row(btn('menu', 'Main menu'), hot('next', 'Play again')),
    )
  return ''
}
export function hud(g: Game) {
  const classic = g.mode !== 'practice',
    shared = g.crew > 1,
    seats = g.players.map((_, i) => i),
    half = Math.ceil(g.crew / 2)
  const ammo = (seat: number) =>
    '<span class="clay ammo" role="img" title="Shots and mines left">' +
    (seat < 0 ? '' : badge(seat, g.paint(seat))) +
    '<i></i><i></i><i></i><i></i><i></i><b></b><i class="mine"></i><i class="mine"></i></span>'
  const lives = classic && !shared
    ? '<span class="clay" role="img" aria-label="' +
      (g.lives === 1 ? '1 life' : g.lives + ' lives') +
      '">' +
      Array.from({ length: g.lives }, (_, i) => heart.replaceAll('red', 'heart' + i)).join('') +
      '</span>'
    : ''
  return (
    '<div class="left"><span class="clay where">' +
    (g.battle ? 'Round ' + (g.battle.round + 1) : (classic ? 'Mission ' : 'Practice ') + num(g.stage + 1)) +
    '</span>' +
    lives +
    (shared ? seats.slice(0, half).map(ammo).join('') : '') +
    '</div><div class="right">' +
    (shared ? seats.slice(half).map(ammo).join('') : ammo(-1)) +
    '<button aria-label="Pause" data-action="pause"><svg viewBox="0 0 24 24"><path d="M8 5v14m8-14v14" stroke="#55280c" stroke-width="5" stroke-linecap="round"/></svg></button></div>' +
    '<span id="power"></span>' +
    '<button id="drop" data-action="mine">Mine</button><button hidden id="remote" data-action="detonate">Pop</button>'
  )
}
