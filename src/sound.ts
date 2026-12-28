import type { FX } from './game'
// Original synthesized foley and a short recorded brass cue.
export class Foley {
  cue?: AudioBuffer
  ctx?: AudioContext
  master?: GainNode
  noise?: AudioBuffer
  private unavailable = false
  wake(muted: boolean) {
    if (this.unavailable) return
    try {
      this.activate(muted)
    } catch {
      // Some embedded browsers expose AudioContext but reject construction.
      this.unavailable = true
      void this.ctx?.close().catch(() => {})
      this.ctx = undefined
      this.master = undefined
    }
  }
  private activate(muted: boolean) {
    if (!window.AudioContext) return
    if (!this.ctx) {
      const a = (this.ctx = new AudioContext())
      this.master = a.createGain()
      this.master.connect(a.destination)
      fetch('./clear.mp3')
        .then((r) => r.arrayBuffer())
        .then((data) => a.decodeAudioData(data))
        .then((buf) => (this.cue = buf))
        .catch(() => {})
      this.noise = a.createBuffer(1, a.sampleRate * 0.51, a.sampleRate)
      const f = this.noise.getChannelData(0)
      for (let i = 0; i < f.length; i++) f[i] = Math.random() * 2 - 1
    }
    if (this.ctx.state !== 'running' && this.ctx.state !== 'closed')
      void this.ctx.resume().catch(() => {})
    this.master!.gain.value = muted ? 0 : 0.34
  }
  play(event: FX['type'] | 'press' | 'win' | 'lost' | 'go', blue = false) {
    const a = this.ctx,
      out = this.master
    if (!a || !out || !out.gain.value) return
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
      case 'pickup':
        puff(380, 1740, 0.29, 0.48)
        puff(5400, 1200, 0.22, 0.13, true, 0, this.noise)
        break
      case 'fire':
        puff(120, 37, 0.24, 0.55)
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
        puff(522, 182, 0.096, 0.344)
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
