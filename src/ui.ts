import { ranking, checkpointFree } from './records'
import { guide } from './guide'
import { hatPiece, devMode } from './save'
import { table, sharing, privateLab, hosted } from './lab'
import { type Game } from './game'
import { available, milestones } from './save'
import { levels } from './levels'
declare const __VERSION__: string
declare const __BUILD_ID__: string
export const num = (n: number) => String(n).padStart(2, '0')
export type Panel =
  'records' | 'guide' | 'lab' | 'fresh' | 'garage' | 'main' | 'choose' | 'settings' | 'reset' | 'restart' | 'leave'
const heart =
  '<svg class="heart" viewBox="0 0 32 30" aria-hidden="true"><defs><radialGradient id="red" cx="36%" cy="23%" r="72%"><stop stop-color="#ff9671"/><stop offset=".51" stop-color="#fa5131"/><stop offset="1" stop-color="#c83315"/></radialGradient></defs><path fill="url(#red)" d="M16 6C11 -2 1 1 1 10C1 16 10 24 14 27Q16 29 18 27C24 22 31 16 31 10C31 1 21 -2 16 6"/><path fill="none" stroke="#ffc8a1" stroke-linecap="round" stroke-width="2" d="M5 10Q5 7 8 6"/></svg>'
const lock =
  '<svg viewBox="0 0 24 24"><path d="M7 11V8a5 5 0 1 1 10 0v3" stroke="#ffe4be" stroke-width="3" fill="none"/><rect x="3" y="10" width="18" height="12" rx="3" fill="#ffe4be"/><circle cx="12" cy="16" r="2.4" fill="#573122"/></svg>'
export type Device = 'keys' | 'pad' | 'touch'
const kbd = (s: string) => '<kbd>' + s + '</kbd>'
export const controls = (twin: boolean, device: Device) => {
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
            ['Fire', twin ? 'Drag and hold to aim & fire' : 'Tap the target'],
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
    '<div class="controls">' + rows.flat().map((text) => '<span>' + text + '</span>').join('') + '</div>'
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
export const filters = ['none', 'hue-rotate(115deg)', 'hue-rotate(-48deg)', 'hue-rotate(49deg)', 'hue-rotate(190deg) saturate(.85) brightness(1.15)']
const btn = (action: string, text: string, cls = '') =>
  '<button class="' + cls + '" data-action="' + action + '">' + text + '</button>'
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
export function overlay(g: Game, panel: Panel, selected = 0, tab = 'audio', device: Device = 'keys') {
  const classic = g.mode === 'classic',
    save = g.save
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
    '<b>Run total &nbsp;' +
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
      '<p>Ranked by missions cleared, then fewest deaths.</p><div class="record-list">' +
      (runs.length ? runs.slice(0,10).map((r,i) => '<div><b>' + (i+1) + ' · ' + r.name + '</b><span>' + r.progress + '/25 · ' + count(r.deaths, 'death') + ' · ' + count(r.checkpoints, 'checkpoint') + ' · ' + clock(r.ticks) + ' · ' + ({ongoing:'ongoing',gameover:'game over',abandoned:'ended',complete:'complete'}[r.outcome]) + '</span></div>').join('') : '<p>No runs yet. Play Classic to set one.</p>') +
      '</div><p>Fastest clear · ' + (fastest ? fastest.name + ' · ' + clock(fastest.ticks) : '—') + '</p>' +
      '<p>Perfect · ' + (complete.some(r=>r.deaths===0) ? 'Earned' : '—') + ' &nbsp; · &nbsp; Checkpoint-free · ' + (complete.some(r=>r.checkpoints===0) ? 'Earned' : '—') + '</p>' +
      (save.run && !save.run.stats?.history ? '<p>Your current run won’t be ranked. It was left mid-mission or started on an older version.</p>' : '') +
      (save.records.some(r => !r.history) ? '<p>Runs left mid-mission and some older ones aren’t ranked.</p>' : '') +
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
        '<div class="sample" style="--filter:' +
        filters[save.paint] +
        '"><i></i><b>' +
        (save.hat ? '<img src="./plates/piece' + hatPiece(save.hat) + '.webp" alt="">' : '') +
        '</b></div>' +
        btn('paint', 'Paint · ' + finishes[save.paint]) +
        btn('hat', 'Topper · ' + hats[save.hat]) +
        (nextHat >= 0 ? note('Clear mission ' + num(milestones[nextHat]) + ' to unlock: ' + hats[nextHat]) : '') +
        hot('back', 'Done'),
    )
  if (panel === 'lab')
    return card(
      title('Playtest') +
        '<div class="log">' +
        table() +
        '</div>' +
        note(
          hosted
            ? sharing
              ? '<span id="pair">Pairing…</span>'
              : 'Sync future gameplay stats to private storage after device approval.'
            : privateLab
              ? 'Sync sends future attempt stats to this local host until you stop it.'
              : 'Last 200 results are stored on this device.',
        ) +
        row(
          privateLab ? btn('share', sharing ? 'Stop sync' : 'Enable sync') : '',
          btn('export', 'Export'),
          btn('erase', 'Clear log'),
        ) +
        row(btn('music', 'Music · local file'), hot('settings', 'Back')),
    )
  if (panel === 'settings') {
    const toggle = (action: string, on: boolean, label: string) =>
      `<button role="switch" aria-label="${label}" aria-checked="${on}" data-action="${action}">${on ? 'On' : 'Off'}</button>`
    const volume = (name: string, id: string, level: number, action: string, on: boolean) =>
      `<div class="option">${name}<input type="range" id="${id}" aria-label="${name} volume" value="${level}">${toggle(action, on, name)}</div>`
    const section =
      tab === 'audio'
        ? volume('Effects', 'sfx', save.sfx, 'mute', !save.muted) +
          volume('Music', 'musicVolume', save.musicVolume, 'band', !save.musicOff) +
          '<div class="option">Soundtrack' +
          btn('track', save.track === 'march' ? 'Tin Parade ↔' : 'Night Shift ↔') +
          '</div>'
        : tab === 'controls'
          ? (matchMedia('(pointer:coarse)').matches
              ? '<div class="option">Touch' +
                btn('touch-mode', save.twin ? 'Twin stick' : 'Tap to fire') +
                '</div>'
              : '') + controls(save.twin, device)
          : tab === 'display'
            ? '<div class="option"><span>Graphics<small>' +
              (save.quality === 'fine' ? 'More visual detail' : 'Smoother frame rate') +
              '</small></span>' +
              btn('quality', save.quality === 'fine' ? 'Quality' : 'Performance') +
              '</div>' +
              `<label class="option"><span>Shake <output id="amount">${save.shake ? save.shake + '%' : 'Off'}</output></span><input aria-label="Screen shake" type="range" id="shake" value="${save.shake}"></label>` +
              (document.fullscreenEnabled
                ? '<div class="option">Fullscreen' +
                  btn('screen', document.fullscreenElement ? 'Leave' : 'Enter') +
                  '</div>'
                : '')
            : (g.phase === 'menu'
                ? '<div class="option"><span>Records<small>Classic runs on this device</small></span>' +
                  btn('records', 'View') +
                  '</div><div class="option"><span>Developer mode<small>All missions · separate save</small></span>' +
                  toggle('developer', devMode, 'Developer mode') +
                  '</div>'
                : '') +
              '<div class="option">Run history' +
              btn('lab', 'Playtest') +
              '</div>' +
              (g.phase === 'menu'
                ? '<div class="option">' +
                  (devMode ? 'Developer save' : 'Local progress') +
                  btn('reset', 'Reset data') +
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
        note('Your run, unlocked missions, toppers, Field Guide,<br>records and settings will be cleared.') +
        row(hot('settings', 'Cancel'), btn('confirmReset', 'Clear data')),
    )
  if (panel === 'fresh')
    return card(
      title('Start a new run?') +
        note('This replaces your saved run. Toppers and unlocked missions stay.') +
        row(hot('back', 'Back'), btn('fresh', 'Start over')),
    )
  if (panel === 'leave' || panel === 'restart')
    return card(
      title(panel === 'leave' ? 'Leave Classic?' : 'Restart from mission 01?') +
        note(
          panel === 'leave'
            ? 'You’ll come back to the start of this mission.' +
                (g.runStats?.history ? '<br>Leaving mid-mission drops this run from Records.' : '')
            : 'Your current checkpoint will be lost.',
        ) +
        (panel === 'leave'
          ? row(back, hot('menu', 'Leave'))
          : row(hot('back', 'Back'), btn('again', 'Restart'))),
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
            `<button data-action="chapter-${n}" aria-pressed="${n === chapter}" aria-label="${label}">${num(n * 5 + 1)}–${num(n * 5 + 5)}</button>`,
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
      '"><i></i><div style="filter:' +
      (kind === 'blue' ? filters[save.paint] : 'none') +
      '"><img src="./plates/' +
      kind +
      'body.webp" alt=""><img src="./plates/' +
      kind +
      'head.webp" alt=""></div>' +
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
      btn('settings', 'Settings') +
      btn('guide', 'Field Guide') +
      '</nav>' +
      btn('garage', 'Customize', 'garage') +
      '</div>'
    )
  }
  if (g.paused)
    return card(
      stage +
        title('Paused') +
        '<div class="stack">' +
        hot('pause', 'Resume') +
        btn('settings', 'Settings') +
        btn(classic ? 'restart' : 'again', classic ? 'Restart Classic' : 'Retry mission') +
        btn(classic ? 'leave' : 'choose', classic ? 'Main menu' : 'Missions') +
        '</div>',
    )
  if (g.phase === 'brief')
    return card(
      stage +
        title(g.level.name) +
        note(
          g.active.length -
            1 +
            g.tanks.length -
            1 -
            g.waveEnd +
            ' ' +
            (g.active.length === 2 && g.waveEnd === g.tanks.length - 1 ? 'enemy' : 'enemies') +
            (classic ? ' · ' + (g.lives === 1 ? 'last life' : g.lives + ' lives') : ''),
        ) +
        (g.stage === 0 && !(g.save.learned & 1)
          ? tip('Squash every tank. Shots bounce once. Mines go off on their own, so drive clear.') +
            '<hr>' +
            controls(save.twin, device)
          : '') +
        (g.stage === 2 && !(save.learned & 4) ? tip('Mines break cracked clay.') : '') +
        (g.stage === 18 && !(save.learned & (1 << 18)) ? tip(g.level.hint) : '') +
        row(btn(classic ? 'menu' : 'choose', classic ? 'Main menu' : 'Missions'), hot('next', 'Start')),
    )
  const hearts = note(g.lives === 1 ? 'One life left' : g.lives + ' lives left')
  if (g.phase === 'hit')
    return card(
      stage +
        title('Squashed!') +
        (classic ? hearts : '') +
        row(btn(classic ? 'menu' : 'choose', classic ? 'Main menu' : 'Missions'), hot('next', 'Retry')),
    )
  if (g.phase === 'clear')
    return card(
      stage +
        title('Mission clear!') +
        (g.discovered.length ? '<p class="discovery" role="status">New Field Guide entries · ' + g.discovered.length + '</p>' : '') +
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
          btn('classic', 'New run'),
          hot('continue', 'Checkpoint · ' + num(Math.floor(g.stage / 5) * 5 + 1)),
        ),
    )
  if (g.phase === 'victory')
    return card(
      title('All clear!') +
        (g.discovered.length ? '<p class="discovery" role="status">New Field Guide entries · ' + g.discovered.length + '</p>' : '') +
        totals +
        note('You cleared all 25 missions!') +
        (g.runStats?.history && g.runStats.complete && g.runStats.checkpoints === 0 ? note('Checkpoint-free · Gold paint unlocked!') : '') +
        row(btn('menu', 'Main menu'), hot('next', 'Play again')),
    )
  return ''
}
export function hud(g: Game) {
  const classic = g.mode === 'classic'
  const lives = classic
    ? '<span class="clay" role="img" aria-label="' +
      (g.lives === 1 ? '1 life' : g.lives + ' lives') +
      '">' +
      Array.from({ length: g.lives }, (_, i) => heart.replaceAll('red', 'heart' + i)).join('') +
      '</span>'
    : ''
  return (
    '<div class="left"><span class="clay">' +
    (classic ? 'Mission ' : 'Practice ') +
    num(g.stage + 1) +
    '</span>' +
    lives +
    '</div><div class="right"><span class="clay ammo" role="img" aria-label="Shots and mines left" title="Shots and mines left"><i></i><i></i><i></i><i></i><i></i><b></b><i class="mine"></i><i class="mine"></i></span><button aria-label="Pause" data-action="pause"><svg viewBox="0 0 24 24"><path d="M8 5v14m8-14v14" stroke="#55280c" stroke-width="5" stroke-linecap="round"/></svg></button></div>' +
    '<span id="power"></span>' +
    '<button id="drop" data-action="mine">Mine</button><button hidden id="remote" data-action="detonate">Pop</button>'
  )
}
