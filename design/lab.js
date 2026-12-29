import { levels } from '../src/levels'
const concepts = {
  A: [
    'Clay Workshop',
    'Lilita One 400',
    'DM Sans 500 / 700',
    'The sculpted sign keeps the workshop front and center. Chunky labels leave less room for long names.',
  ],
  B: [
    'Miniature Arcade',
    'Bungee 400',
    'Outfit 600 / 800',
    'Bold shadows and short labels give the menu a quick arcade rhythm. The wide capitals take up space.',
  ],
  C: [
    'Premium Toybox',
    'Outfit 800',
    'Outfit 600',
    'A dark shelf puts the sculpture in focus. The bottom controls sit within thumb reach, with less room for scenery.',
  ],
  D: [
    'Tactical Field Guide',
    'Barlow Condensed 700',
    'DM Sans 500 / 700',
    'Narrow headings fit more mission detail. Printed maps and muted colors give the game a quieter feel.',
  ],
}
const icons = {
  play: 'M7 4L20 12L7 20Z',
  grid: 'M3 3H10V10H3ZM14 3H21V10H14ZM3 14H10V21H3ZM14 14H21V21H14Z',
  settings: 'M3 6H7M11 6H21M3 17H13M17 17H21M7 3V9H11V3ZM13 14V20H17V14Z',
  arrow: 'M4 12H20M13 5L20 12L13 19',
  back: 'M20 12H4M11 5L4 12L11 19',
  pause: 'M8 5V19M16 5V19',
  heart: 'M12 21L3.5 12C-1 5 7 0 12 6C17 0 25 5 20.5 12Z',
  tank: 'M3 13H21V20H3ZM7 13V7H15V13M15 9H22',
  close: 'M6 6L18 18M6 18L18 6',
  check: 'M4 12L10 18L20 6',
}
const svg = (k) => '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="' + icons[k] + '"/></svg>'
const el = (id) => document.getElementById(id)
const labels = ['Home', 'Missions', 'Settings', 'HUD', 'Type']
let [letter, screen, number] = location.hash.slice(1).split('/')
let key = Object.hasOwn(concepts, letter) ? letter : 'A',
  page = labels.includes(screen) ? screen : 'Home',
  stage = levels[number - 1] ? number - 1 : 5,
  paused = false
const prefs = { Music: 48, Effects: 75, Shake: 70, Graphics: 'Fine', Soundtrack: 'Tin Parade' }
const button = (act, html, cls = '', title = '') =>
  '<button aria-pressed="' +
  (cls === 'selected' || cls === 'chosen') +
  '" class="' +
  cls +
  '" data-act="' +
  act +
  '" ' +
  (title ? 'aria-label="' + title + '"' : '') +
  '>' +
  html +
  '</button>'
const nav = (act, html, on, title) => button(act, html, on ? 'selected' : '', title)
const num = (i) => String(i + 1).padStart(2, '0')
const tank = (kind = 'blue') => '<img class="model" alt="" src="' + kind + '.webp">'
const tag = (x) => '<div class="eyebrow">' + x + '</div>'
const badge = () => '<span class="stamp">' + svg('tank') + ' CT &nbsp; / &nbsp; 10</span>'
const title = (name) =>
  '<div class="heading">' +
  button('Home', svg('back'), 'icon', 'Back to home') +
  '<h1>' +
  name +
  '</h1>' +
  tag('Clay Tanks') +
  '</div>'
function home() {
  const menu =
    '<nav>' +
    button(
      'HUD',
      svg('play') +
        '<span>Continue <small>' +
        num(stage) +
        ' · ' +
        levels[stage].name +
        '</small></span>' +
        svg('arrow'),
      'primary',
    ) +
    button('Missions', svg('grid') + 'Missions') +
    button('Settings', svg('settings') + 'Settings') +
    '</nav>'
  const logo = '<h1>Clay <span>Tanks</span></h1>'
  if (key === 'A') return '<img class="workshop" alt="Clay Tanks" src="menu.webp">' + menu
  if (key === 'B')
    return (
      '<div class="burst"></div><div class="sun"></div>' +
      tag('Player 01 &nbsp; // &nbsp; Classic') +
      logo +
      tank('amber') +
      menu
    )
  if (key === 'C')
    return (
      '<div class="halo"></div>' +
      tag('Classic &nbsp; / &nbsp; ' + num(stage) + ' of 10') +
      logo +
      tank() +
      menu
    )
  return (
    '<div class="cover">' +
    badge() +
    logo +
    tag('Field guide &nbsp; / &nbsp; Classic') +
    tank() +
    '</div><div class="sheet">' +
    tag('Campaign &nbsp; / &nbsp; ' + num(stage) + ' of 10') +
    menu +
    '<div class="rule"></div></div>'
  )
}
function missions() {
  const tile = (l, i) =>
    button(
      'stage' + i,
      '<img alt="" src="field' + i + '.png"><span><b>' + num(i) + '</b>' + l.name + '</span>',
      stage === i ? 'chosen' : '',
    )
  return (
    title('Missions') +
    '<div class="shelf">' +
    (key === 'D' ? '<img class="plate" alt="" src="field' + stage + '.png">' : '') +
    '<div class="tiles">' +
    levels.map(tile).join('') +
    '</div><footer>' +
    tag('Classic &nbsp; / &nbsp; ' + num(stage)) +
    '<strong>' +
    levels[stage].name +
    '</strong><span>' +
    levels[stage].foes.length +
    ' enemies</span>' +
    button('HUD', 'View HUD ' + svg('arrow'), 'primary') +
    '</footer></div>'
  )
}
function settings() {
  return (
    title('Settings') +
    '<div class="setup"><div class="knobs">' +
    Object.entries(prefs)
      .map(([name, v]) =>
        typeof v === 'number'
          ? '<label>' +
            name +
            '<input aria-label="' +
            name +
            '" type="range" min="0" max="100" value="' +
            v +
            '"><output>' +
            v +
            '%</output></label>'
          : '<div>' + name + button(name, v + svg('arrow')) + '</div>',
      )
      .join('') +
    '</div><aside>' +
    tank(key === 'B' ? 'amber' : 'blue') +
    tag('Preview only · No changes saved') +
    '</aside></div>'
  )
}
function hud() {
  return (
    '<img class="arena" src="field' +
    stage +
    '.png" alt="' +
    levels[stage].name +
    ' arena"><div class="left hud"><strong>' +
    num(stage) +
    '</strong><span class="lives">' +
    svg('heart').repeat(3) +
    '</span></div><div class="right hud"><span class="ammo" aria-label="3 shots ready, 2 mines"><i></i><i></i><i></i><i></i><em></em><em></em></span>' +
    button('pause', svg('pause'), 'icon', 'Pause') +
    '</div>' +
    (paused
      ? '<div class="veil"><section><h2>Paused</h2>' +
        button('pause', 'Resume', 'primary') +
        button('Home', 'Home') +
        '</section></div>'
      : '')
  )
}
function specimen() {
  const [name, display, body, note] = concepts[key]
  return (
    title('Typography') +
    '<div class="spec"><section>' +
    tag(display) +
    '<h2>Clay Tanks</h2><h3>0123456789</h3></section><aside>' +
    tag(body) +
    '<strong>' +
    name +
    '</strong><p>' +
    note +
    '</p>' +
    button('Missions', 'Missions ' + svg('arrow'), 'primary') +
    '</aside></div>'
  )
}
function render() {
  const name = concepts[key][0]
  document.body.dataset.style = key
  el('lab').innerHTML =
    '<strong>Design Lab</strong><div>' +
    Object.keys(concepts)
      .map((k) => nav(k, k, k === key, concepts[k][0]))
      .join('') +
    '</div><span>' +
    name +
    '</span><nav>' +
    labels.map((l) => nav(l, l, page === l)).join('') +
    '</nav>'
  el('scene').className = page
  el('scene').innerHTML = {
    Home: home,
    Missions: missions,
    Settings: settings,
    HUD: hud,
    Type: specimen,
  }[page]()
  history.replaceState(null, '', '#' + key + '/' + page + '/' + (stage + 1))
}
function act(a) {
  const prior = page
  if (Object.hasOwn(concepts, a)) key = a
  else if (labels.includes(a)) page = a
  else if (a.startsWith('stage')) stage = Number(a.slice(5))
  else if (a === 'pause') paused = !paused
  else if (a === 'Graphics') prefs.Graphics = prefs.Graphics === 'Fast' ? 'Fine' : 'Fast'
  else if (a === 'Soundtrack')
    prefs.Soundtrack = prefs.Soundtrack === 'Tin Parade' ? 'Night Shift' : 'Tin Parade'
  if (prior !== page) paused = false
  render()
}
document.addEventListener('input', (e) => {
  const n = e.target
  prefs[n.getAttribute('aria-label')] = n.valueAsNumber
  n.nextElementSibling.textContent = n.value + '%'
})
document.addEventListener('click', (e) => {
  const b = e.target.closest('button')
  if (b) {
    act(b.dataset.act)
    if (e.detail === 0) document.querySelector('[data-act="' + b.dataset.act + '"]')?.focus()
  }
})
document.addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return
  if (/^[abcd]$/i.test(e.key)) act(e.key.toUpperCase())
  if (e.key === 'Escape') act(paused ? 'pause' : 'Home')
})
render()
