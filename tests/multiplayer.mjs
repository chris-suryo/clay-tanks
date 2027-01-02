// Co-op and battles on one device with scripted controllers. Simulated pads, not real ones.
import { chromium } from 'playwright'
import { preview } from 'vite'
import assert from 'node:assert/strict'
const s = await preview({ preview: { port: 5611, host: '127.0.0.1' } })
const b = await chromium.launch({
  executablePath: process.env.CHROME_PATH || '/usr/bin/chromium',
  args: ['--enable-unsafe-swiftshader', '--disable-gpu'],
})
const shots = process.env.SHOTS
const errors = []
const A = 0, B = 1, LB = 4, RB = 5, RT = 7, MENU = 9
async function open(pads, size = { width: 1280, height: 720 }) {
  const p = await b.newPage({ viewport: size })
  p.setDefaultTimeout(15000)
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('request', (r) => r.url().includes('/api/attempt') && errors.push('unexpected attempt'))
  await p.addInitScript((n) => {
    const make = (index) => ({ index, id: 'pad ' + index, mapping: 'standard', connected: true, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) })
    window.pads = Array.from({ length: n }, (_, i) => make(i))
    window.makePad = make
    navigator.getGamepads = () => window.pads
  }, pads)
  await p.goto(s.resolvedUrls.local[0] + '?qa=1')
  await p.waitForSelector('#home')
  const two = () => p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r)))))
  return {
    p,
    two,
    q: (f, x) => p.evaluate(f, x),
    hit: (a) => p.locator('[data-action=' + a + ']').click(),
    set: (i, button, on) => p.evaluate(([i, button, on]) => (window.pads[i].buttons[button] = { pressed: on, value: Number(on) }), [i, button, on]),
    async tap(i, button) {
      await this.set(i, button, true)
      await two()
      await this.set(i, button, false)
      await two()
    },
    axes: (i, v) => p.evaluate(([i, v]) => (window.pads[i].axes = v), [i, v]),
    players: () => p.evaluate(() => qa.state().tanks.filter((t) => t.kind === 'blue').map(({ x, y, aim, alive, id }) => ({ x, y, aim, alive, id }))),
    shot: async (name) => shots && (await p.screenshot({ path: shots + '/' + name + '.png' })),
  }
}
try {
  // Keyboard and mouse with one controller.
  const g = await open(1)
  // Enemies met here join the Field Guide, as in Practice. Nothing else may move.
  const solo = () => g.q(() => {
    const { encountered, ...rest } = qa.state().save
    return JSON.stringify(rest)
  })
  await g.hit('lobby')
  assert.equal(await g.p.locator('[data-action=coop]').isDisabled(), true)
  await g.shot('lobby-waiting')
  await g.tap(0, A)
  assert.equal(await g.p.locator('.seat .controls').count(), 2)
  assert.equal(await g.p.locator('[data-action=coop]').isEnabled(), true)
  await g.tap(0, B)
  assert.equal(await g.p.locator('.seat .controls').count(), 1)
  await g.tap(0, A)
  await g.shot('lobby-full')
  const before = await solo()
  await g.hit('coop')
  await g.p.waitForFunction(() => qa.state().ready)
  assert.doesNotMatch(await g.p.locator('.card').innerText(), /li(fe|ves)/i)
  await g.shot('brief')
  await g.hit('next')
  await g.hit('skip')
  await g.p.waitForFunction(() => qa.state().phase === 'play')
  let was = await g.players()
  assert.equal(was.length, 2)
  await g.p.keyboard.down('KeyD')
  await g.axes(0, [0, -1, 1, 0])
  await g.p.waitForTimeout(500)
  await g.p.keyboard.up('KeyD')
  await g.axes(0, [0, 0, 0, 0])
  let now = await g.players()
  assert.ok(now[0].x > was[0].x + 0.4 && Math.abs(now[0].y - was[0].y) < 0.1, 'keys drive player one only')
  assert.ok(now[1].y < was[1].y - 0.4 && Math.abs(now[1].x - was[1].x) < 0.1, 'the pad drives player two only')
  assert.ok(Math.abs(now[1].aim) < 0.05, 'the right stick aims')
  const count = (id) => g.q((id) => qa.state().shots.filter((s) => s.owner === id).length, id)
  await g.tap(0, RT)
  assert.equal(await count(0), 0)
  assert.equal(await count(now[1].id), 1)
  await g.p.mouse.move(900, 200)
  await g.p.mouse.down()
  await g.p.mouse.up()
  await g.p.waitForFunction(() => qa.state().shots.some((s) => s.owner === 0))
  await g.tap(0, LB)
  await g.p.waitForFunction(() => qa.state().mines.length === 1)
  await g.shot('play-fast')
  assert.equal(await g.p.locator('.ammo').count(), 2)
  await g.tap(0, MENU)
  await g.p.waitForFunction(() => qa.state().paused)
  await g.tap(0, MENU)
  await g.p.waitForFunction(() => !qa.state().paused)
  // Unplugged in play: the game waits, and the seat follows the controller back.
  await g.q(() => (window.pads = []))
  await g.p.waitForFunction(() => qa.state().paused)
  assert.match(await g.p.locator('#notice').innerText(), /Player 2/)
  await g.q(() => (window.pads = [null, null, makePad(2)]))
  await g.two()
  await g.tap(2, A)
  assert.deepEqual(await g.q(() => [qa.state().seats[1].id, qa.state().seats[1].away]), [2, false])
  if (await g.q(() => qa.state().paused)) await g.hit('pause')
  await g.q(() => qa.end(true))
  await g.p.waitForFunction(() => qa.state().phase === 'clear' && !qa.state().delay)
  await g.shot('clear')
  assert.equal(await g.q(() => qa.state().coop.stage), 1)
  await g.hit('next')
  await g.p.waitForFunction(() => qa.state().stage === 1 && qa.state().ready)
  assert.deepEqual((await g.players()).map((t) => t.alive), [true, true])
  await g.hit('menu')
  assert.equal(await solo(), before, 'the solo save is untouched')
  assert.match(await g.p.locator('#home .hot').innerText(), /classic/i)
  await g.hit('lobby')
  await g.tap(2, A)
  assert.match(await g.p.locator('[data-action=coop]').innerText(), /mission 02/i)
  await g.hit('coop-fresh')
  await g.p.waitForTimeout(450)
  await g.hit('lobby-back')
  assert.equal(await g.p.locator('.seat .controls').count(), 2, 'both players keep their seats')
  await g.hit('back')
  await g.p.reload()
  await g.p.waitForSelector('#home')
  assert.equal(await g.q(() => qa.state().coop.stage), 1, 'progress survives a reload')
  await g.p.close()

  // Two controllers from the menu to game over, without touching the keyboard.
  const t = await open(2)
  await t.tap(0, 13)
  for (let i = 0; i < 9 && (await t.q(() => document.activeElement?.dataset.action)) !== 'lobby'; i++) await t.tap(0, 13)
  await t.tap(0, A)
  assert.deepEqual(await t.q(() => qa.state().seats.map((s) => s.id)), [0])
  await t.tap(1, A)
  assert.deepEqual(await t.q(() => qa.state().seats.map((s) => s.id)), [0, 1])
  await t.tap(0, MENU)
  await t.p.waitForFunction(() => qa.state().phase === 'brief' && qa.state().ready)
  await t.tap(1, MENU)
  await t.p.waitForSelector('[data-action=skip]')
  await t.tap(1, MENU)
  await t.p.waitForFunction(() => qa.state().phase === 'play')
  was = await t.players()
  await t.axes(0, [1, 0, 0, 1])
  await t.axes(1, [0, -1, -1, 0])
  await t.p.waitForTimeout(450)
  await t.axes(0, [0, 0, 0, 1])
  await t.axes(1, [0, 0, -1, 0])
  now = await t.players()
  assert.ok(now[0].x > was[0].x + 0.3 && now[1].y < was[1].y - 0.3, 'each pad has its own tank')
  await t.q(() => { qa.state().tanks[0].alive = false })
  await t.p.waitForTimeout(150)
  assert.equal(await t.q(() => qa.state().phase), 'play')
  assert.equal(await t.p.locator('.ammo.down').count(), 1)
  await t.shot('one-down')
  await t.q(() => qa.end(false))
  await t.p.waitForFunction(() => qa.state().phase === 'over' && !qa.state().delay)
  await t.shot('over')
  await t.tap(1, MENU)
  await t.p.waitForFunction(() => qa.state().phase === 'brief')
  assert.deepEqual((await t.players()).map((q) => q.alive), [true, true])
  for (const [stage, name] of [[16, 'rail'], [23, 'kiln']]) {
    await t.q((n) => qa.stage(n, true), stage)
    await t.p.waitForFunction(() => qa.state().ready)
    await t.shot(name)
  }
  await t.p.close()

  // Four controllers: a free for all, then 2 v 2 to the end of a match.
  const f = await open(4)
  await f.hit('lobby')
  await f.hit('mode-battle')
  for (let i = 0; i < 3; i++) await f.tap(i, A)
  await f.shot('battle-lobby-4')
  await f.hit('teams')
  await f.hit('arena')
  await f.shot('battle-lobby-teams')
  assert.equal(await f.p.locator('.seat .controls').count(), 4)
  await f.hit('battle')
  await f.p.waitForFunction(() => qa.state().ready)
  await f.shot('battle-brief')
  const fell = async (ids) => {
    await f.p.waitForFunction(() => qa.state().phase === 'play')
    await f.q((ids) => { for (const t of qa.state().tanks) if (ids.includes(t.id)) t.alive = false }, ids)
    await f.p.waitForFunction(() => /clear|victory/.test(qa.state().phase) && !qa.state().delay)
  }
  await f.hit('next')
  await f.hit('skip')
  await f.p.waitForTimeout(300)
  await f.shot('battle-play')
  was = await f.players()
  await f.axes(0, [0, -1, 0, 0])
  await f.axes(2, [0, 1, 0, 0])
  await f.p.waitForTimeout(350)
  await f.axes(0, [0, 0, 0, 0])
  await f.axes(2, [0, 0, 0, 0])
  now = await f.players()
  assert.deepEqual(now.map((t, i) => Math.abs(t.y - was[i].y) + Math.abs(t.x - was[i].x) > 0.1), [false, true, false, true], 'pads 1 and 3 drive players 2 and 4')
  await fell([2, 3])
  assert.match(await f.p.locator('.card h1').innerText(), /team scores/i)
  await f.shot('battle-round')
  for (let i = 0; i < 2; i++) {
    await f.hit('next')
    await f.p.waitForFunction(() => qa.state().phase === 'brief' && qa.state().ready)
    await f.hit('next')
    await f.hit('skip')
    await fell([2, 3])
  }
  assert.equal(await f.q(() => qa.state().phase), 'victory')
  await f.shot('battle-won')
  await f.hit('players')
  assert.equal(await f.p.locator('.seat .controls').count(), 4, 'everyone keeps their seat')
  await f.hit('mode-coop')
  assert.equal(await f.p.locator('.seat .controls').count(), 2)
  await f.hit('back')
  assert.equal(await f.q(() => qa.state().save.run), null)
  await f.p.close()
  assert.deepEqual(errors, [])
  console.log('multiplayer browser PASS (simulated controllers)')
} finally {
  await b.close()
  await s.close()
}
