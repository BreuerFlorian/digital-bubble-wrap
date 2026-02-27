// Synthesises randomised bubble-wrap pop sounds using the Web Audio API.
// Every pop is unique but always short, snappy and satisfying.

export class AudioEngine {
  constructor() {
    this.ctx = null
    this.masterGain = null
    this.muted = false
    this.noiseBuffer = null
  }

  start() {
    this.ctx = new (window.AudioContext || window.webkitAudioContext)()
    this.masterGain = this.ctx.createGain()
    this.masterGain.gain.value = 0.6
    this.masterGain.connect(this.ctx.destination)

    // Pre-generate a reusable white-noise buffer (100 ms)
    const len = this.ctx.sampleRate * 0.1
    this.noiseBuffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate)
    const data = this.noiseBuffer.getChannelData(0)
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1
  }

  playPop() {
    if (!this.ctx || this.muted) return
    const now = this.ctx.currentTime

    // --- randomise each pop ---
    const noiseCutoff = 1800 + Math.random() * 3200   // 1800-5000 Hz
    const noiseQ      = 0.6 + Math.random() * 1.8
    const popLen      = 0.03 + Math.random() * 0.04   // 30-70 ms
    const clickPitch  = 700 + Math.random() * 1300     // 700-2000 Hz
    const thumpPitch  = 120 + Math.random() * 80       // 120-200 Hz
    const vol         = 0.18 + Math.random() * 0.14    // 0.18-0.32

    // 1. Filtered noise burst — the main "snap"
    const noise = this.ctx.createBufferSource()
    noise.buffer = this.noiseBuffer

    const bp = this.ctx.createBiquadFilter()
    bp.type = 'bandpass'
    bp.frequency.value = noiseCutoff
    bp.Q.value = noiseQ

    const nEnv = this.ctx.createGain()
    nEnv.gain.setValueAtTime(vol, now)
    nEnv.gain.exponentialRampToValueAtTime(0.001, now + popLen)

    noise.connect(bp)
    bp.connect(nEnv)
    nEnv.connect(this.masterGain)
    noise.start(now)
    noise.stop(now + popLen + 0.01)

    // 2. Sine click — sharp transient
    const click = this.ctx.createOscillator()
    click.type = 'sine'
    click.frequency.setValueAtTime(clickPitch, now)
    click.frequency.exponentialRampToValueAtTime(clickPitch * 0.3, now + 0.025)

    const cEnv = this.ctx.createGain()
    cEnv.gain.setValueAtTime(vol * 0.5, now)
    cEnv.gain.exponentialRampToValueAtTime(0.001, now + 0.02)

    click.connect(cEnv)
    cEnv.connect(this.masterGain)
    click.start(now)
    click.stop(now + 0.03)

    // 3. Low thump — subtle body
    const thump = this.ctx.createOscillator()
    thump.type = 'sine'
    thump.frequency.setValueAtTime(thumpPitch, now)
    thump.frequency.exponentialRampToValueAtTime(50, now + 0.05)

    const tEnv = this.ctx.createGain()
    tEnv.gain.setValueAtTime(vol * 0.25, now)
    tEnv.gain.exponentialRampToValueAtTime(0.001, now + 0.045)

    thump.connect(tEnv)
    tEnv.connect(this.masterGain)
    thump.start(now)
    thump.stop(now + 0.06)
  }

  mute() {
    this.muted = true
    if (this.masterGain) {
      this.masterGain.gain.linearRampToValueAtTime(0, this.ctx.currentTime + 0.1)
    }
  }

  unmute() {
    this.muted = false
    if (this.masterGain) {
      this.masterGain.gain.linearRampToValueAtTime(0.6, this.ctx.currentTime + 0.1)
    }
  }

  toggleMute() {
    if (this.muted) this.unmute()
    else this.mute()
    return this.muted
  }

  stop() {
    if (this.ctx) {
      this.ctx.close()
      this.ctx = null
    }
  }
}
