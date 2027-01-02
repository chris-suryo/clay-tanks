// Players connect straight to each other. The site only passes the first offer
// and answer along, under a room code.
const wire = 1
declare const __VERSION__: string
// Both sides must run the same rules.
export const edition = __VERSION__ + '/' + wire
const ice: RTCIceServer[] = [
  { urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] },
]
const token = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), (n) => n.toString(16).padStart(2, '0')).join('')
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))
export class RoomError extends Error {
  constructor(readonly why: 'missing' | 'full' | 'failed' | 'offline' | 'quiet') {
    super(why)
  }
}
async function ask(query: string, body?: object) {
  const r = await fetch('./api/room' + query, {
    method: body ? 'POST' : 'GET',
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body && JSON.stringify(body),
    // Lets a goodbye finish after the page has closed.
    keepalive: !!body && JSON.stringify(body).length < 9000,
    cache: 'no-store',
  }).catch(() => undefined)
  if (r?.status === 404) throw new RoomError('missing')
  if (!r?.ok) throw new RoomError('offline')
  return r.status === 204 ? undefined : r.json().catch(() => Promise.reject(new RoomError('offline')))
}
// Slows and drops messages, for tests on one computer only.
export const weather = { lag: 0, loss: 0 }
export class Link {
  // Ordered and certain, for what happens. Quick and disposable, for where things are.
  private sure: RTCDataChannel
  private quick: RTCDataChannel
  private heard = performance.now()
  private beat = 0
  private done = false
  open = false
  rtt = 0
  onopen = () => {}
  onmessage = (_: any) => {}
  onclose = () => {}
  constructor(private pc = new RTCPeerConnection({ iceServers: ice })) {
    this.sure = pc.createDataChannel('sure', { negotiated: true, id: 0 })
    this.quick = pc.createDataChannel('quick', { negotiated: true, id: 1, ordered: false, maxRetransmits: 0 })
    this.sure.onopen = () => {
      this.open = true
      this.heard = performance.now()
      // Timers keep going in a hidden tab, drawing does not.
      this.beat = window.setInterval(() => {
        if (performance.now() - this.heard > 7000) this.close()
        else this.send({ k: 'ping', at: performance.now() })
      }, 1000)
      this.onopen()
    }
    const take = (e: MessageEvent) => {
      this.heard = performance.now()
      let m: any
      try {
        m = JSON.parse(e.data)
      } catch {
        return
      }
      if (!m || typeof m !== 'object') return
      if (m.k === 'ping') this.send({ k: 'pong', at: m.at })
      else if (m.k === 'pong') this.rtt = performance.now() - m.at
      else this.onmessage(m)
    }
    this.sure.onmessage = this.quick.onmessage = (e) => {
      if (!weather.lag && !weather.loss) take(e)
      else if (e.target === this.sure || Math.random() * 100 >= weather.loss) setTimeout(take, weather.lag + (e.target === this.sure ? 0 : Math.random() * weather.lag * 0.3), e)
    }
    this.sure.onclose = () => this.close()
    pc.onconnectionstatechange = () => {
      if (/failed|closed/.test(pc.connectionState)) this.close()
    }
  }
  private put(channel: RTCDataChannel, m: object) {
    if (channel.readyState !== 'open') return
    try {
      channel.send(JSON.stringify(m))
    } catch {
      // The channel closed between the check and the call. onclose follows.
    }
  }
  send(m: object) {
    this.put(this.sure, m)
  }
  fling(m: object) {
    // Skip what a slow connection could not use in time.
    if (this.quick.bufferedAmount < 16000) this.put(this.quick, m)
  }
  close() {
    if (this.done) return
    this.done = true
    clearInterval(this.beat)
    const was = this.open
    this.open = false
    // Let a last message leave before the door shuts.
    setTimeout(() => this.pc.close(), 200)
    if (was) this.onclose()
  }
  get closed() {
    return this.done
  }
  // One complete description instead of a stream of candidates.
  private async settled() {
    if (this.pc.iceGatheringState !== 'complete')
      await Promise.race([
        new Promise<void>((r) => this.pc.addEventListener('icegatheringstatechange', () => this.pc.iceGatheringState === 'complete' && r())),
        sleep(2500),
      ])
    return this.pc.localDescription!.sdp
  }
  async offer() {
    await this.pc.setLocalDescription(await this.pc.createOffer())
    return this.settled()
  }
  async answer(sdp: string) {
    await this.pc.setRemoteDescription({ type: 'offer', sdp })
    await this.pc.setLocalDescription(await this.pc.createAnswer())
    return this.settled()
  }
  async accept(sdp: string) {
    await this.pc.setRemoteDescription({ type: 'answer', sdp })
  }
}
// The host's side of a room: opens it, and answers the people who knock.
export class Room {
  code = ''
  private key = ''
  private seen = new Map<string, string>()
  private closed = false
  private polls = 0
  // Whether there is a place for whoever knocks.
  welcome: (id: string) => boolean = () => true
  onguest: (id: string, link: Link) => void = () => {}
  // With no place free it looks less often, to tell people so.
  waiting = () => true
  async open() {
    Object.assign(this, await ask('', { op: 'open' }))
    void this.watch()
    return this.code
  }
  private async watch() {
    while (!this.closed) {
      await sleep(1400)
      if (this.closed) return
      const keep = this.polls++ % 40 === 0
      if (!this.waiting() && this.polls % 4 && !keep) continue
      try {
        const { knocks } = await ask('?code=' + this.code + '&key=' + this.key + (keep ? '&keep=1' : ''))
        for (const k of Array.isArray(knocks) ? knocks : []) if (this.seen.get(k.id) !== k.offer) void this.meet(k)
      } catch {
        // A missed look is not worth a message. The next one may work.
      }
    }
  }
  private async meet({ id, offer }: { id: string; offer: string }) {
    this.seen.set(id, offer)
    let link: Link | undefined
    const reply = (body: object) => ask('', { op: 'answer', code: this.code, key: this.key, id, ...body })
    try {
      if (!this.welcome(id)) {
        await reply({ full: true })
        return
      }
      const made = (link = new Link())
      made.onopen = () => (this.closed ? made.close() : this.onguest(id, made))
      const answer = await made.answer(offer)
      setTimeout(() => made.open || made.close(), 20000)
      await reply({ answer })
    } catch (e) {
      link?.close()
      // Try again only if the answer got lost. A bad offer stays bad.
      if (e instanceof RoomError) this.seen.delete(id)
    }
  }
  close() {
    if (this.closed) return
    this.closed = true
    if (this.key) void ask('', { op: 'close', code: this.code, key: this.key }).catch(() => {})
  }
}
// The guest's side. The same id gets the same place back after a dropped line.
export const visitor = token()
export async function knock(code: string, stopped = () => false): Promise<Link> {
  const link = new Link()
  let opened = false
  link.onopen = () => (opened = true)
  const offer = await link.offer()
  const give = (why: RoomError['why']) => {
    link.close()
    return new RoomError(why)
  }
  // The host may be in another app, sending the code. Give them a while.
  let answered = false,
    until = performance.now() + 60000
  for (let i = 0; performance.now() < until && !opened; i++) {
    if (stopped()) throw give('failed')
    try {
      // Two guests can knock at once and one gets lost, so knock again.
      if (!answered && i % 7 === 0) await ask('', { op: 'knock', code, id: visitor, offer })
      if (!answered) {
        const r = await ask('?code=' + code + '&id=' + visitor)
        if (r?.full) throw new RoomError('full')
        if (typeof r?.answer === 'string') {
          answered = true
          until = performance.now() + 15000
          await link.accept(r.answer)
        }
      }
    } catch (e) {
      throw give(e instanceof RoomError ? e.why : 'failed')
    }
    await Promise.race([sleep(900), new Promise<void>((r) => (link.onopen = () => ((opened = true), r())))])
  }
  if (!opened) throw give(answered ? 'failed' : 'quiet')
  return link
}
