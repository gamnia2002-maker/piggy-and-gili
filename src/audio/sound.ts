import type { Cue } from './cues'

const storageKey = 'piggy-gili-sound'
type Tone = { f: number; to?: number; at?: number; d: number; v?: number; type?: OscillatorType }
const tones: Partial<Record<Cue, Tone[]>> = {
  arrive: [
    { f: 784, d: 0.3, v: 0.07 },
    { f: 1047, at: 0.12, d: 0.4, v: 0.07 },
  ],
  accept: [{ f: 420, to: 720, d: 0.12, v: 0.13 }],
  ready: [
    { f: 1568, d: 0.7, v: 0.1 },
    { f: 3136, d: 0.4, v: 0.03 },
  ],
  coin: [
    { f: 988, d: 0.1, v: 0.06, type: 'square' },
    { f: 1319, at: 0.08, d: 0.35, v: 0.06, type: 'square' },
  ],
  buy: [
    { f: 660, d: 0.12, v: 0.1 },
    { f: 880, at: 0.09, d: 0.2, v: 0.1 },
  ],
  place: [{ f: 190, to: 90, d: 0.14, v: 0.25 }],
  unlock: [523, 659, 784].map((f, i) => ({ f, at: i * 0.09, d: 0.35, v: 0.1, type: 'triangle' as const })),
  error: [{ f: 230, to: 170, d: 0.2, v: 0.11, type: 'triangle' }],
  bark: [
    { f: 620, to: 1050, d: 0.07, v: 0.09, type: 'sawtooth' },
    { f: 700, to: 1150, at: 0.14, d: 0.08, v: 0.09, type: 'sawtooth' },
  ],
  shake: [0, 0.11, 0.3, 0.41].map((at) => ({ f: 300, to: 190, at, d: 0.07, v: 0.13, type: 'triangle' as const })),
  reveal: [659, 784, 1047].map((f, i) => ({ f, at: i * 0.07, d: 0.4, v: 0.1, type: 'triangle' as const })),
  fanfare: [523, 659, 784, 1047, 1319, 1568].map((f, i) => ({
    f,
    at: i * 0.09,
    d: 0.7,
    v: 0.1,
    type: 'triangle' as const,
  })),
}
function readMuted() {
  try {
    return localStorage.getItem(storageKey) === 'off'
  } catch {
    return false
  }
}
// 全部即時合成，不下載音檔；iOS 需在手勢內才能啟動聲音。
class Sound {
  muted = readMuted()
  private ctx?: AudioContext
  private out?: GainNode
  private noise?: AudioBuffer
  unlock = () => {
    if (this.muted || document.hidden) return
    try {
      this.ctx ??= this.create()
      if (this.ctx.state !== 'running') void this.ctx.resume().catch(() => {})
    } catch {
      this.ctx = undefined
    }
  }
  setMuted(muted: boolean) {
    this.muted = muted
    try {
      localStorage.setItem(storageKey, muted ? 'off' : 'on')
    } catch {
      // 無痕模式可能拒絕寫入，本次設定仍然有效。
    }
    if (muted) this.pause()
    else this.unlock()
  }
  pause() {
    if (this.ctx?.state === 'running') void this.ctx.suspend().catch(() => {})
  }
  play(cue: Cue) {
    const ctx = this.ctx
    if (this.muted || !ctx || ctx.state !== 'running') return
    if (cue === 'pour') this.hiss(2600, 0.5, 0.07)
    if (cue === 'sizzle') this.hiss(5200, 0.9, 0.06)
    for (const { f, to, at = 0, d, v = 0.1, type = 'sine' } of tones[cue] ?? []) {
      const start = ctx.currentTime + at,
        osc = ctx.createOscillator(),
        gain = ctx.createGain()
      osc.type = type
      osc.frequency.setValueAtTime(f, start)
      if (to) osc.frequency.exponentialRampToValueAtTime(to, start + d)
      gain.gain.setValueAtTime(0.0001, start)
      gain.gain.exponentialRampToValueAtTime(v, start + 0.012)
      gain.gain.exponentialRampToValueAtTime(0.0001, start + d)
      osc.connect(gain).connect(this.out!)
      osc.start(start)
      osc.stop(start + d + 0.02)
    }
  }
  private hiss(frequency: number, d: number, v: number) {
    const ctx = this.ctx!,
      source = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter(),
      gain = ctx.createGain(),
      now = ctx.currentTime
    source.buffer = this.noise!
    filter.type = 'bandpass'
    filter.frequency.value = frequency
    gain.gain.setValueAtTime(0.0001, now)
    gain.gain.exponentialRampToValueAtTime(v, now + 0.05)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + d)
    source.connect(filter).connect(gain).connect(this.out!)
    source.start(now, Math.random() * 2, d)
  }
  private create() {
    const ctx = new AudioContext()
    this.out = ctx.createGain()
    this.out.connect(ctx.destination)
    this.noise = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate)
    const data = this.noise.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    // 兩層週期不同的海浪，疊起來不會聽出重複。
    for (const [period, cutoff, volume] of [
      [9, 520, 0.05],
      [14, 900, 0.025],
    ]) {
      const waves = ctx.createBufferSource(),
        filter = ctx.createBiquadFilter(),
        gain = ctx.createGain(),
        swell = ctx.createOscillator(),
        depth = ctx.createGain()
      waves.buffer = this.noise
      waves.loop = true
      filter.type = 'lowpass'
      filter.frequency.value = cutoff
      gain.gain.value = volume
      swell.frequency.value = 1 / period
      depth.gain.value = volume * 0.8
      swell.connect(depth).connect(gain.gain)
      waves.connect(filter).connect(gain).connect(this.out)
      waves.start()
      swell.start()
    }
    return ctx
  }
}
export const sound = new Sound()
