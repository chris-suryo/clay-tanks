import type { Save } from './save'
import type { FX } from './game'
// Original synthesized foley and a short recorded brass cue.
export class Foley {
  constructor(
    private settings: Save,
    private notify: (s: string) => void,
  ) {}
  private band?: GainNode
  private source?: AudioBufferSourceNode
  private fade?: GainNode
  private stopTrack() {
    if (this.ctx && this.source && this.fade) {
      this.fade.gain.setTargetAtTime(0, this.ctx.currentTime, 0.015)
      this.source.stop(this.ctx.currentTime + 0.1)
    }
    this.source = undefined
    this.fade = undefined
  }
  private current = ''
  private local?: HTMLAudioElement
  private enabled = true
  private nextTread = 0
  private lastDistance = 0
  private serial = -1
  private quietUntil = 0
  private failed = ''
  private told = false
  private scoreCache = new Map<string, Promise<AudioBuffer>>()
  private read(name: string) {
    const ctx = this.ctx!
    return fetch('./' + name + '.mp3')
      .then((r) => {
        if (!r.ok) throw Error()
        return r.arrayBuffer()
      })
      .then((buf) => ctx.decodeAudioData(buf))
  }
  private theme = ''
  themeFor(stage: number, wave: number) {
    const theme = stage < 20 ? '' : wave === 2 ? 'king' : 'kiln'
    if (this.theme === theme) return
    this.theme = theme
    this.mix()
  }
  mix() {
    const ctx = this.ctx
    if (!ctx || !this.master || !this.band) return
    const s = this.settings,
      t = ctx.currentTime
    this.master.gain.setTargetAtTime(s.muted ? 0 : s.sfx * 0.0045, t, 0.012)
    const level = this.enabled && !s.musicOff ? s.musicVolume * 0.006 : 0
    const g = this.band.gain
    g.cancelScheduledValues(t)
    g.setTargetAtTime(t < this.quietUntil ? level * 0.25 : level, t, 0.04)
    if (t < this.quietUntil) g.setTargetAtTime(level, this.quietUntil, 0.2)
    const selected = s.trackOverride ? s.track : this.theme || s.track
    if (
      !this.enabled ||
      s.musicOff ||
      this.local ||
      !level ||
      this.current === selected ||
      this.failed === selected
    )
      return
    const name = (this.current = selected)
    if (!this.scoreCache.has(name)) this.scoreCache.set(name, this.read(name))
    this.scoreCache
      .get(name)!
      .then((buffer) => {
        if (this.current !== name || this.local) return
        const node = ctx.createBufferSource()
        node.loop = true
        node.buffer = buffer
        const fade = ctx.createGain()
        fade.gain.value = 0
        fade.gain.setTargetAtTime(1, ctx.currentTime, 0.04)
        node.connect(fade).connect(this.band!)
        this.stopTrack()
        this.fade = fade
        this.source = node
        node.start()
      })
      .catch(() => {
        this.scoreCache.delete(name)
        if (this.current === name) {
          this.current = ''
          this.failed = name
          // Each resume tries again, but one message is enough.
          if (!this.told) this.notify('Music unavailable. Try switching tracks.')
          this.told = true
        }
      })
  }
  interrupt() {
    this.enabled = false
    this.local?.pause()
    this.mix()
    if (this.ctx?.state === 'running') void this.ctx.suspend().catch(() => {})
  }
  resume() {
    this.enabled = true
    this.failed = ''
    this.wake()
    if (this.local?.paused && !this.settings.musicOff) void this.local.play().catch(() => {})
  }
  select() {
    this.failed = ''
    this.told = false
    if (this.local) {
      this.local.pause()
      URL.revokeObjectURL(this.local.src)
      this.local = undefined
    }
    this.mix()
  }
  choose() {
    if (this.local) {
      this.select()
      this.notify('Built-in music')
      return
    }
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = 'audio/*'
    input.onchange = () => {
      if (!input.files?.[0] || !this.ctx || !this.band) return
      const song = (this.local = new Audio(URL.createObjectURL(input.files[0])))
      song.loop = true
      this.current = ''
      this.stopTrack()
      this.ctx.createMediaElementSource(song).connect(this.band)
      this.resume()
      song
        .play()
        .then(() => this.notify('Playing your file'))
        .catch(() => {
          this.select()
          this.notify('Can’t play that file.')
        })
    }
    input.click()
  }
  tread(distance: number, serial: number) {
    if (serial !== this.serial) {
      this.serial = serial
      this.lastDistance = 0
    }
    if (!this.ctx || distance - this.lastDistance < 0.32 || this.ctx.currentTime < this.nextTread)
      return
    this.nextTread = this.ctx.currentTime + 0.088
    this.lastDistance = distance
    this.play('tread')
  }
  cue?: AudioBuffer
  ctx?: AudioContext
  master?: GainNode
  noise?: AudioBuffer
  private unavailable = false
  wake() {
    if (this.unavailable) return
    try {
      this.activate()
    } catch {
      // Some embedded browsers expose AudioContext but reject construction.
      this.unavailable = true
      void this.ctx?.close().catch(() => {})
      this.ctx = undefined
      this.master = undefined
    }
  }
  private activate() {
    if (!window.AudioContext) return
    if (!this.ctx) {
      const a = (this.ctx = new AudioContext())
      this.master = a.createGain()
      this.master.gain.value = 0
      this.band = a.createGain()
      this.band.gain.value = 0
      const limiter = a.createDynamicsCompressor()
      limiter.threshold.value = -10
      limiter.knee.value = 6
      limiter.ratio.value = 16
      limiter.attack.value = 0.002
      limiter.release.value = 0.14
      const trim = a.createGain()
      trim.gain.value = 0.82
      this.master.connect(limiter)
      this.band.connect(limiter)
      limiter.connect(trim).connect(a.destination)
      this.read('clear')
        .then((buf) => (this.cue = buf))
        .catch(() => {})
      this.noise = a.createBuffer(1, a.sampleRate * 0.51, a.sampleRate)
      const f = this.noise.getChannelData(0)
      for (let i = 0; i < f.length; i++) f[i] = Math.random() * 2 - 1
    }
    if (this.ctx.state !== 'running' && this.ctx.state !== 'closed')
      void this.ctx.resume().catch(() => {})
    this.mix()
  }
  // Helicopter: a low beat under soft noise until the returned stop is called.
  rotor() {
    const a = this.ctx,
      out = this.master
    if (!a || !out || !this.noise || a.state !== 'running' || this.settings.muted || !this.settings.sfx) return () => {}
    const t = a.currentTime,
      level = a.createGain(),
      beat = a.createGain(),
      chop = a.createOscillator(),
      depth = a.createGain(),
      air = a.createBufferSource(),
      tone = a.createBiquadFilter(),
      hum = a.createOscillator(),
      low = a.createGain()
    level.gain.setValueAtTime(0.0001, t)
    level.gain.linearRampToValueAtTime(0.34, t + 1)
    level.gain.setValueAtTime(0.34, t + 4.9)
    level.gain.linearRampToValueAtTime(0.0001, t + 5.8)
    beat.gain.value = 0.5
    chop.type = 'sawtooth'
    chop.frequency.value = 12.5
    depth.gain.value = -0.5
    air.buffer = this.noise
    air.loop = true
    tone.type = 'lowpass'
    tone.frequency.value = 520
    hum.type = 'triangle'
    hum.frequency.value = 62
    low.gain.value = 0.5
    chop.connect(depth).connect(beat.gain)
    air.connect(tone).connect(beat)
    hum.connect(low).connect(beat)
    beat.connect(level).connect(out)
    for (const n of [chop, air, hum]) {
      n.start(t)
      n.stop(t + 9)
    }
    return () => {
      const now = a.currentTime
      level.gain.cancelScheduledValues(now)
      level.gain.setTargetAtTime(0, now, 0.05)
      for (const n of [chop, air, hum]) n.stop(now + 0.3)
    }
  }
  play(event: FX['type'] | 'press' | 'win' | 'lost' | 'go' | 'tread', blue = false) {
    const a = this.ctx,
      out = this.master
    if (!a || !out || this.settings.muted || !this.settings.sfx) return
    // A call or a system prompt can stop the audio clock. Queued voices would
    // all sound at once later, so restart the clock and drop this one.
    if (a.state !== 'running' && a.currentTime > 0 && !/^(press|go|beep)$/.test(event)) {
      this.wake()
      return
    }
    const pitch = 0.97 + 0.06 * Math.random()
    function puff(
      from: number,
      to: number,
      len: number,
      vol: number,
      grit = false,
      lag = 0,
      buffer?: AudioBuffer,
    ) {
      const t = a!.currentTime + lag,
        g = a!.createGain()
      g.connect(out!)
      g.gain.setValueAtTime(0.0001, t)
      g.gain.linearRampToValueAtTime(vol, t + 0.006)
      g.gain.exponentialRampToValueAtTime(0.0001, t + len)
      if (grit) {
        const n = a!.createBufferSource(),
          f = a!.createBiquadFilter()
        n.buffer = buffer!
        f.type = 'lowpass'
        f.frequency.setValueAtTime(from, t)
        f.frequency.exponentialRampToValueAtTime(to, t + len)
        n.connect(f)
        f.connect(g)
        n.start(t)
        n.stop(t + len)
      } else {
        const osc = a!.createOscillator()
        osc.type = 'sine'
        osc.frequency.setValueAtTime(from * pitch, t)
        osc.frequency.exponentialRampToValueAtTime(to, t + len)
        osc.connect(g)
        osc.start(t)
        osc.stop(t + len)
      }
    }
    switch (event) {
      case 'tread':
        puff(153, 63, 0.09, 0.13)
        puff(940, 180, 0.105, 0.175, true, 0, this.noise)
        puff(255, 87, 0.052, 0.064, false, 0.041)
        break
      case 'pickup':
        puff(380, 1740, 0.29, 0.48)
        puff(5400, 1200, 0.22, 0.13, true, 0, this.noise)
        break
      case 'fire':
        puff(blue ? 176 : 120, 37, 0.24, 0.55)
        puff(1800, 320, 0.075, 0.38, true, 0.064, this.noise)
        puff(blue ? 364 : 232, 54, 0.184, 0.74)
        puff(3400, 260, 0.14, 0.58, true, 0, this.noise)
        break
      case 'bounce':
        puff(3250, 1200, 0.09, 0.17, true, 0, this.noise)
        puff(680, 1270, 0.122, 0.301)
        puff(230, 79, 0.081, 0.26)
        break
      case 'boom':
      case 'crack':
      case 'blast':
        puff(108, 25, 0.59, 0.75)
        puff(4600, 240, 0.094, 0.52, true, 0, this.noise)
        puff(176, 33, 0.34, 0.96)
        puff(event === 'crack' ? 5400 : 2340, 97, 0.453, 0.94, true, 0, this.noise)
        for (let i = 0; i < 4; i++)
          puff(218 + Math.random() * 253, 51, 0.117, 0.301, false, 0.065 + Math.random() * 0.186)
        break
      case 'pop':
        puff(1330, 250, 0.083, 0.36, true, 0, this.noise)
        puff(522, 99, 0.13, 0.38)
        break
      case 'place':
        puff(2600, 340, 0.12, 0.32, true, 0.04, this.noise)
        puff(207, 75, 0.19, 0.649)
        puff(860, 444, 0.09, 0.225)
        break
      case 'beep':
        puff(942, 796, 0.098, 0.236)
        break
      case 'press':
        puff(1200, 90, 0.088, 0.19, true, 0, this.noise)
        puff(396, 167, 0.126, 0.562)
        break
      case 'go':
        puff(171, 541, 0.24, 0.37)
        break
      case 'win':
        this.quietUntil = a.currentTime + 2
        this.mix()
        if (!this.cue) {
          puff(370, 550, 0.15, 0.52)
          puff(560, 780, 0.26, 0.4, false, 0.12)
        }
        if (this.cue) {
          const source = a.createBufferSource()
          source.buffer = this.cue
          source.connect(out)
          source.start()
        }
        break
      case 'lost':
        puff(282, 59, 0.42, 0.412)
    }
  }
}
