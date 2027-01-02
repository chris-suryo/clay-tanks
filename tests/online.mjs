// Online play between separate browser pages on this computer, over real WebRTC
// links. Lag and loss are simulated. It says nothing about home networks.
import { chromium } from 'playwright'
import { preview } from 'vite'
import assert from 'node:assert/strict'
const s = await preview({ preview: { port: 5617, host: '127.0.0.1' } })
const root = s.resolvedUrls.local[0]
const b = await chromium.launch({
  executablePath: process.env.CHROME_PATH || '/usr/bin/chromium',
  args: ['--enable-unsafe-swiftshader', '--disable-gpu'],
})
const shots = process.env.SHOTS
const errors = []
const step = (name) => process.env.SHOW && console.log('·', name)
async function open(search = '?qa=1', size = { width: 960, height: 540 }) {
  // A context each, so no saves or sessions are shared.
  const c = await b.newContext({ viewport: size, deviceScaleFactor: shots ? 2 : 1 })
  const p = await c.newPage()
  p.setDefaultTimeout(25000)
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('request', (r) => r.url().includes('/api/attempt') && errors.push('unexpected attempt'))
  await p.goto(root + search)
  await p.waitForSelector('#home, .card')
  return {
    p,
    c,
    q: (f, x) => p.evaluate(f, x),
    hit: (a) => p.locator('[data-action=' + a + ']').click(),
    text: () => p.locator('#ui').innerText(),
    see: (words) => p.waitForFunction((w) => document.querySelector('#field').innerText.includes(w), words),
    until: (f, x) => p.waitForFunction(f, x),
    players: () => p.evaluate(() => qa.state().tanks.filter((t) => t.kind === 'blue').map(({ x, y, aim, alive }) => ({ x, y, aim, alive }))),
    shot: async (name) => shots && (await p.screenshot({ path: shots + '/' + name + '.png' })),
  }
}
const saves = (g) => g.q(() => JSON.stringify(Object.entries(localStorage).sort()))
const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)
async function invite(h, mode) {
  await h.hit('lobby')
  if (mode) await h.hit('mode-' + mode)
  await h.hit('invite')
  await h.p.waitForSelector('[data-action=copy]')
  return h.q(() => qa.state().room)
}
async function join(g, code) {
  await g.hit('lobby')
  await g.hit('mode-join')
  await g.p.locator('#code').pressSequentially(code)
}
const both = async (list, f, x) => Promise.all(list.map((g) => g.until(f, x)))
const shoot = (g, at) => g.q(([x, y]) => qa.project(x, y), at).then((v) => g.p.mouse.move(v.x, v.y).then(() => g.p.mouse.down()).then(() => g.p.mouse.up()))
try {
  const host = await open(),
    guest = await open()
  step('wrong code')
  await join(guest, 'ZZZZ')
  await guest.see('No game has that code.')
  await guest.hit('back')
  step('co-op')
  const code = await invite(host)
  assert.match(code, /^[B-Z]{4}$/)
  await host.shot('online-code')
  await join(guest, code)
  await guest.see('Waiting for Player 1')
  await host.see('Online')
  await host.shot('online-lobby')
  await guest.shot('online-guest')
  const before = await saves(guest)
  step('a third player is turned away')
  const third = await open('?join=' + code)
  await third.see('That game is full.')
  await third.c.close()
  await host.hit('coop')
  await guest.see('Mission 01')
  await host.until(() => document.querySelector('[data-action=next]')?.disabled === false)
  await host.hit('next')
  await both([host, guest], () => qa.state().count > 0)
  await host.hit('skip')
  await both([host, guest], () => qa.state().phase === 'play')
  step('a guest drives and fires')
  const from = await guest.players()
  await guest.p.keyboard.down('KeyW')
  await guest.p.waitForTimeout(700)
  await guest.p.keyboard.up('KeyW')
  await host.p.waitForTimeout(500)
  const [there, here] = [await host.players(), await guest.players()]
  assert.ok(gap(from[1], there[1]) > 0.5, 'the host sees it drive')
  assert.ok(gap(there[1], here[1]) < 0.05 && gap(there[0], here[0]) < 0.05, 'both screens agree')
  assert.ok(gap(from[0], there[0]) < 0.01, 'nobody else moved')
  await guest.shot('online-play')
  // Straight up, where the other player is not.
  await shoot(guest, [here[1].x, here[1].y - 6])
  await host.until(() => qa.state().shots.some((s) => s.owner))
  step('a guest pauses for both')
  if (await guest.q(() => qa.state().phase === 'play')) {
    await guest.p.keyboard.press('Escape')
    await both([host, guest], () => qa.state().paused)
    await guest.shot('online-pause')
    assert.equal(await guest.p.locator('[data-action=again]').count(), 0)
    await guest.hit('pause')
    await both([host, guest], () => !qa.state().paused)
  }
  step('dropped line')
  await guest.q(() => qa.cut())
  await host.until(() => qa.state().paused && qa.state().seats[1].away)
  await guest.see('Connection lost')
  await host.see('can rejoin')
  await host.shot('online-dropped')
  await host.until(() => !qa.state().seats[1].away)
  await guest.until(() => qa.state().paused && !document.querySelector('#ui').innerText.includes('Connection lost'))
  await host.hit('pause')
  await both([host, guest], () => qa.state().phase === 'play' && !qa.state().paused)
  step('mission cleared, next')
  await host.q(() => qa.end(true))
  await both([host, guest], () => qa.state().phase === 'clear' && !qa.state().delay)
  await guest.shot('online-clear')
  await guest.hit('next')
  await both([host, guest], () => qa.state().stage === 1 && qa.state().phase === 'brief')
  step('the helicopter flies on both screens')
  await host.q(() => qa.stage(4, true))
  await guest.until(() => qa.state().stage === 4)
  await host.until(() => document.querySelector('[data-action=next]')?.disabled === false)
  await host.hit('next')
  await host.hit('skip')
  await both([host, guest], () => qa.state().phase === 'play')
  await host.q(() => qa.end(true))
  await both([host, guest], () => qa.state().phase === 'clear' && !qa.state().delay)
  await host.hit('next')
  await Promise.all([host, guest].map((g) => g.p.waitForSelector('.crossing')))
  await guest.p.waitForTimeout(1200)
  await guest.shot('online-flight')
  await both([host, guest], () => qa.state().stage === 5 && !document.querySelector('.crossing'))
  step('both fall, then the checkpoint')
  await host.until(() => qa.state().count > 0 || document.querySelector('[data-action=next]')?.disabled === false)
  if (!(await host.q(() => qa.state().count > 0 || qa.state().phase === 'play'))) await host.hit('next')
  if (await host.q(() => qa.state().count > 0)) await host.hit('skip').catch(() => {})
  await both([host, guest], () => qa.state().phase === 'play')
  await host.q(() => qa.end(false))
  await both([host, guest], () => qa.state().phase === 'over' && !qa.state().delay)
  await guest.shot('online-over')
  await guest.hit('checkpoint')
  await both([host, guest], () => qa.state().phase === 'brief')
  step('the guest leaves')
  assert.equal(await saves(guest), before, 'a guest’s own saves are untouched')
  await guest.q(() => qa.state().phase)
  await guest.hit('menu')
  await guest.p.waitForSelector('#home')
  await host.until(() => qa.state().seats[1].away)
  assert.equal(await guest.q(() => qa.state().visit), undefined)
  await host.c.close()
  await guest.c.close()

  step('four in a battle, on a slow line')
  const h = await open(),
    others = [await open(), await open(), await open()]
  const room = await invite(h, 'battle')
  for (const g of others) await g.q(() => qa.weather(90, 6))
  for (const [i, g] of others.entries()) {
    await join(g, room)
    await h.until((n) => qa.state().seats.length === n, i + 2)
  }
  await h.hit('teams')
  await others[2].see('2 v 2')
  await h.hit('teams')
  await h.shot('battle-full')
  await others[2].p.waitForTimeout(300)
  await others[2].shot('battle-guest')
  await h.hit('battle')
  await h.until(() => document.querySelector('[data-action=next]')?.disabled === false)
  await h.hit('next')
  await h.hit('skip')
  const all = [h, ...others]
  await both(all, () => qa.state().phase === 'play')
  const start = await h.players()
  await Promise.all(others.map((g, i) => g.p.keyboard.down(['KeyS', 'KeyW', 'KeyD'][i])))
  await h.p.waitForTimeout(700)
  await Promise.all(others.map((g, i) => g.p.keyboard.up(['KeyS', 'KeyW', 'KeyD'][i])))
  await h.p.waitForTimeout(1500)
  const now = await Promise.all(all.map((g) => g.players()))
  assert.ok(now[0].slice(1).filter((t, i) => gap(t, start[i + 1]) > 0.3).length >= 2, 'guests drive their own tanks')
  for (const view of now.slice(1)) view.forEach((t, i) => assert.ok(gap(t, now[0][i]) < 0.1, 'every screen agrees'))
  await others[1].shot('battle-play')
  const rtt = await others[0].q(() => qa.state().visit)
  step('round trip ' + Math.round(rtt.rtt) + ' ms, ' + rtt.lead + ' steps ahead')
  step('a round ends everywhere')
  await h.q(() => {
    // Leave only Player 2 standing.
    const s = qa.state()
    s.tanks.forEach((t, i) => i !== 1 && (t.alive = false))
  })
  await both(all, () => qa.state().phase === 'clear' && !qa.state().delay)
  for (const g of all) await g.see('Player 2')
  await others[0].shot('battle-round')
  step('the host leaves')
  await h.p.goto('about:blank')
  for (const g of others) await g.p.waitForSelector('#home', { timeout: 60000 })
  for (const g of others) await g.c.close()
  step('the host goes back to the menu, from the lobby and from a game')
  {
    const h = await open(),
      g = await open()
    const first = await invite(h)
    await join(g, first)
    await g.see('Waiting for Player 1')
    await h.hit('back')
    await g.p.waitForSelector('#home')
    await g.see('Player 1 ended the game.')
    const room = await invite(h)
    await join(g, room)
    await h.see('Online')
    await h.hit('coop')
    await h.until(() => document.querySelector('[data-action=next]')?.disabled === false)
    step('a line that drops in the briefing and in the count')
    const back = () => h.until(() => qa.state().seats[1]?.away === false)
    await g.q(() => qa.cut())
    await h.until(() => qa.state().seats[1].away)
    await back()
    await h.until(() => document.querySelector('[data-action=next]')?.disabled === false)
    await h.hit('next')
    await g.until(() => qa.state().count > 0)
    await g.q(() => qa.cut())
    await h.until(() => qa.state().seats[1].away && !qa.state().count)
    await back()
    await both([h, g], () => document.querySelector('[data-action=next]')?.disabled === false)
    step('a guest cannot start or resume while the host is away')
    const hide = (on) => h.q((on) => {
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => on })
      document.dispatchEvent(new Event('visibilitychange'))
    }, on)
    await hide(true)
    await g.hit('next')
    await g.see('Waiting for Player 1.')
    await hide(false)
    step('held keys carry into the mission')
    await g.p.keyboard.down('KeyW')
    await g.hit('next')
    await g.hit('skip')
    await both([h, g], () => qa.state().phase === 'play')
    const was = (await g.players())[1]
    await g.p.waitForTimeout(700)
    assert.ok(gap(was, (await g.players())[1]) > 0.5)
    await hide(true)
    await both([h, g], () => qa.state().paused)
    await g.hit('pause')
    await g.p.waitForTimeout(400)
    assert.ok(await h.q(() => qa.state().paused))
    await g.p.keyboard.up('KeyW')
    await hide(false)
    step('a guest in another tab pauses once, and the host can go on')
    await h.hit('pause')
    await both([h, g], () => !qa.state().paused)
    await g.q(() => {
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => true })
      document.dispatchEvent(new Event('visibilitychange'))
    })
    await h.until(() => qa.state().paused)
    await h.p.waitForTimeout(500)
    await h.hit('pause')
    await h.p.waitForTimeout(600)
    assert.ok(await h.q(() => !qa.state().paused))
    await h.hit('pause')
    await h.hit('leave')
    // A screen that just appeared ignores clicks for a moment.
    await h.p.waitForTimeout(500)
    await h.hit('menu')
    await h.p.waitForSelector('#home')
    await g.p.waitForSelector('#home')
    await h.c.close()
    await g.c.close()
  }
  step('two dropped players get their own places back')
  {
    const h = await open(),
      a = await open(),
      c = await open()
    const room = await invite(h, 'battle')
    await join(a, room)
    await h.until(() => qa.state().seats.length === 2)
    await join(c, room)
    await h.until(() => qa.state().seats.length === 3)
    await h.hit('battle')
    await h.until(() => document.querySelector('[data-action=next]')?.disabled === false)
    await h.hit('next')
    await h.hit('skip')
    await both([h, a, c], () => qa.state().phase === 'play')
    await c.q(() => qa.cut())
    await a.q(() => qa.cut())
    await both([a, c], () => qa.state().panel !== 'lost')
    await h.until(() => qa.state().seats.every((s) => !s.away))
    assert.deepEqual([await a.q(() => qa.state().visit.you), await c.q(() => qa.state().visit.you)], [1, 2])
    step('nobody absent is taken back to the lobby')
    await a.c.close()
    await h.until(() => qa.state().seats[1].away)
    if (await h.q(() => qa.state().paused)) await h.hit('pause')
    await h.q(() => qa.state().tanks.forEach((t, i) => i && (t.alive = false)))
    for (let n = 0; n < 3; n++) {
      await h.until(() => /clear|victory/.test(qa.state().phase) && !qa.state().delay)
      if (await h.q(() => qa.state().phase === 'victory')) break
      await h.hit('next')
      await h.until(() => qa.state().phase === 'play' || document.querySelector('[data-action=skip]') || document.querySelector('[data-action=next]')?.disabled === false)
      if (await h.p.locator('[data-action=next]').count()) await h.hit('next').catch(() => {})
      await h.hit('skip').catch(() => {})
      await h.until(() => qa.state().phase === 'play')
      await h.q(() => qa.state().tanks.forEach((t, i) => i && (t.alive = false)))
    }
    await h.hit('players')
    await h.until(() => qa.state().panel === 'lobby')
    assert.equal(await h.q(() => qa.state().seats.length), 2)
    await h.c.close()
    await c.c.close()
  }
  step('a controller on the join screen')
  {
    const g = await open()
    await g.q(() => {
      const pad = { index: 0, id: 'pad', mapping: 'standard', connected: true, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) }
      navigator.getGamepads = () => [pad]
      window.tap = async (i) => {
        const two = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r))))
        pad.buttons[i] = { pressed: true, value: 1 }
        await two()
        pad.buttons[i] = { pressed: false, value: 0 }
        await two()
      }
    })
    await g.hit('lobby')
    await g.hit('mode-join')
    for (const i of [14, 14, 15, 14, 12, 13, 14, 15]) await g.q((i) => tap(i), i)
    await g.p.locator('[data-letter=D]').focus()
    for (const i of [0, 15, 0, 13, 13, 12]) await g.q((i) => tap(i), i)
    assert.equal(await g.p.locator('#code').inputValue(), 'DF')
    assert.equal(await g.q(() => document.activeElement.dataset.letter), 'Z')
    await g.shot('join-pad')
    const n = await g.q(() => qa.state().frames)
    await g.until((n) => document.querySelector('.letters') && qa.state().panel === 'join', n)
    await g.c.close()
  }
  assert.deepEqual(errors, [])
  console.log('PASS online')
} catch (e) {
  for (const c of b.contexts()) for (const p of c.pages()) console.log(await p.evaluate(() => JSON.stringify({ ...qa.state(), tanks: 0, save: 0, walls: 0, wheels: 0, freight: 0 }) + document.querySelector('#field').innerText).catch((e) => e.message))
  console.log(errors)
  throw e
} finally {
  await b.close()
  await s.close()
}
