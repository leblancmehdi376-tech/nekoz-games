// ── NEKOZ AUDIO ENGINE v0.9 ────────────────────────────────────
// Shared WebAudio singleton: SFX + ambient music + volume control

let _ctx = null
let _masterGain = null
let _musicGain = null
let _sfxGain = null
let _musicNodes = []
let _musicRunning = false
let _musicScheduler = null

// Volume stored in localStorage
const VOL_KEY = 'nekoz-volume'
const MUS_KEY = 'nekoz-music-vol'

export function getVolume() {
  return parseFloat(localStorage.getItem(VOL_KEY) ?? '0.7')
}
export function getMusicVolume() {
  return parseFloat(localStorage.getItem(MUS_KEY) ?? '0.3')
}

function getCtx() {
  if (!_ctx) {
    _ctx = new (window.AudioContext || window.webkitAudioContext)()
    _masterGain = _ctx.createGain()
    _masterGain.gain.value = getVolume()
    _masterGain.connect(_ctx.destination)

    _sfxGain = _ctx.createGain()
    _sfxGain.gain.value = 1.0
    _sfxGain.connect(_masterGain)

    _musicGain = _ctx.createGain()
    _musicGain.gain.value = getMusicVolume()
    _musicGain.connect(_masterGain)
  }
  if (_ctx.state === 'suspended') _ctx.resume()
  return _ctx
}

// ── VOLUME CONTROL ─────────────────────────────────────────────
export function setVolume(v) {
  localStorage.setItem(VOL_KEY, String(v))
  if (_masterGain) _masterGain.gain.linearRampToValueAtTime(v, getCtx().currentTime + 0.05)
}
export function setMusicVolume(v) {
  localStorage.setItem(MUS_KEY, String(v))
  if (_musicGain) _musicGain.gain.linearRampToValueAtTime(v, getCtx().currentTime + 0.05)
}

// ── SFX ────────────────────────────────────────────────────────
export function playSfx(type, enabled = true) {
  if (!enabled) return
  try {
    const ctx = getCtx()
    const out = _sfxGain || _masterGain
    const now = ctx.currentTime

    const osc = (freq, type_ = 'sine') => {
      const o = ctx.createOscillator(); o.type = type_; o.frequency.value = freq; return o
    }
    const env = (peak, dur) => {
      const g = ctx.createGain()
      g.gain.setValueAtTime(peak, now)
      g.gain.exponentialRampToValueAtTime(0.001, now + dur)
      g.connect(out); return g
    }
    const play = (o, g, dur) => { o.connect(g); o.start(now); o.stop(now + dur) }

    if (type === 'key') {
      const o = osc(880); const g = env(0.07, 0.08)
      o.frequency.exponentialRampToValueAtTime(440, now + 0.08)
      play(o, g, 0.08)
    } else if (type === 'word') {
      ;[523, 659, 784].forEach((f, i) => {
        const o = osc(f, 'triangle'); const g = ctx.createGain()
        g.gain.setValueAtTime(0.13, now + i * 0.06)
        g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.06 + 0.2)
        g.connect(out); play(o, g, i * 0.06 + 0.2)
      })
    } else if (type === 'victory') {
      ;[523, 659, 784, 1047].forEach((f, i) => {
        const o = osc(f, 'square'); const g = ctx.createGain()
        g.gain.setValueAtTime(0.1, now + i * 0.1)
        g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.1 + 0.3)
        g.connect(out); play(o, g, i * 0.1 + 0.35)
      })
    } else if (type === 'finish') {
      ;[523, 659, 784, 1047, 1319].forEach((f, i) => {
        const o = osc(f, 'square'); const g = ctx.createGain()
        g.gain.setValueAtTime(0.11, now + i * 0.12)
        g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.12 + 0.3)
        g.connect(out); play(o, g, i * 0.12 + 0.32)
      })
    } else if (type === 'gameover') {
      const o = osc(220, 'sawtooth'); const g = env(0.14, 0.6)
      o.frequency.exponentialRampToValueAtTime(55, now + 0.6)
      play(o, g, 0.62)
    } else if (type === 'error') {
      const o = osc(180, 'sawtooth'); const g = env(0.09, 0.2)
      o.frequency.setValueAtTime(120, now + 0.1)
      play(o, g, 0.22)
    } else if (type === 'join') {
      const o = osc(440, 'sine'); const g = env(0.08, 0.15)
      o.frequency.exponentialRampToValueAtTime(880, now + 0.15)
      play(o, g, 0.17)
    } else if (type === 'ready') {
      ;[440, 660].forEach((f, i) => {
        const o = osc(f, 'triangle'); const g = ctx.createGain()
        g.gain.setValueAtTime(0.08, now + i * 0.1)
        g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.1 + 0.15)
        g.connect(out); play(o, g, i * 0.1 + 0.17)
      })
    } else if (type === 'start') {
      ;[330, 440, 550, 660].forEach((f, i) => {
        const o = osc(f, 'square'); const g = ctx.createGain()
        g.gain.setValueAtTime(0.09, now + i * 0.08)
        g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 0.2)
        g.connect(out); play(o, g, i * 0.08 + 0.22)
      })
    }
  } catch (e) { console.warn('SFX error', e) }
}

// ── AMBIENT MUSIC — cyberpunk procedural ───────────────────────
// Pentatonic minor scale drone + arpeggio + kick pattern
const SCALE = [55, 65.4, 73.4, 82.4, 98, 110, 130.8] // A pentatonic minor

export function startMusic(enabled = true) {
  if (!enabled || _musicRunning) return
  _musicRunning = true
  const ctx = getCtx()
  scheduleMusicLoop(ctx)
}

export function stopMusic() {
  _musicRunning = false
  clearTimeout(_musicScheduler)
  _musicNodes.forEach(n => { try { n.stop() } catch {} })
  _musicNodes = []
}

function scheduleMusicLoop(ctx) {
  if (!_musicRunning) return
  const mg = _musicGain

  const bpm = 72  // Slow, chill
  const beat = 60 / bpm
  const bar = beat * 4
  const lookahead = bar * 2  // Schedule 2 bars ahead
  const now = ctx.currentTime

  // ── Chord progression: Am7 → F maj7 → C maj7 → G7 (lo-fi classic) ──
  const chords = [
    [220, 261.6, 329.6, 392],   // Am7
    [174.6, 220, 261.6, 349.2], // Fmaj7
    [261.6, 329.6, 392, 493.9], // Cmaj7
    [196, 246.9, 293.7, 392],   // G7
  ]

  chords.forEach((freqs, ci) => {
    const chordTime = now + ci * bar

    // ── Rhodes-style piano chord (triangle + detune) ──
    freqs.forEach((f, fi) => {
      const osc = ctx.createOscillator()
      osc.type = 'triangle'
      osc.frequency.value = f
      osc.detune.value = (Math.random() - 0.5) * 8

      const env = ctx.createGain()
      env.gain.setValueAtTime(0, chordTime + fi * 0.04)
      env.gain.linearRampToValueAtTime(0.12, chordTime + fi * 0.04 + 0.02)
      env.gain.exponentialRampToValueAtTime(0.04, chordTime + fi * 0.04 + beat * 1.5)
      env.gain.exponentialRampToValueAtTime(0.001, chordTime + bar - 0.1)

      osc.connect(env)
      env.connect(mg)
      osc.start(chordTime + fi * 0.04)
      osc.stop(chordTime + bar)
      _musicNodes.push(osc)
    })

    // ── Vinyl crackle (filtered noise) ──
    const bufLen = ctx.sampleRate * 0.05
    const buf = ctx.createBuffer(1, bufLen, ctx.sampleRate)
    const data = buf.getChannelData(0)
    for (let i = 0; i < bufLen; i++) data[i] = (Math.random() * 2 - 1) * 0.015
    const crackle = ctx.createBufferSource()
    crackle.buffer = buf
    crackle.loop = true
    const crackleGain = ctx.createGain()
    crackleGain.gain.value = 0.018
    const crackleFilter = ctx.createBiquadFilter()
    crackleFilter.type = 'highpass'
    crackleFilter.frequency.value = 3000
    crackle.connect(crackleFilter)
    crackleFilter.connect(crackleGain)
    crackleGain.connect(mg)
    crackle.start(chordTime)
    crackle.stop(chordTime + bar)
    _musicNodes.push(crackle)

    // ── Bass note (root of each chord, one octave down) ──
    const bassFreq = freqs[0] / 2
    const bassOsc = ctx.createOscillator()
    bassOsc.type = 'sine'
    bassOsc.frequency.value = bassFreq
    const bassEnv = ctx.createGain()
    const bassFilter = ctx.createBiquadFilter()
    bassFilter.type = 'lowpass'
    bassFilter.frequency.value = 200
    bassEnv.gain.setValueAtTime(0, chordTime)
    bassEnv.gain.linearRampToValueAtTime(0.22, chordTime + 0.03)
    bassEnv.gain.exponentialRampToValueAtTime(0.08, chordTime + beat)
    bassEnv.gain.exponentialRampToValueAtTime(0.001, chordTime + bar - 0.05)
    bassOsc.connect(bassFilter)
    bassFilter.connect(bassEnv)
    bassEnv.connect(mg)
    bassOsc.start(chordTime)
    bassOsc.stop(chordTime + bar)
    _musicNodes.push(bassOsc)

    // ── Hi-hat shuffle (2 hits per bar, slightly swung) ──
    const hatTimes = [0, beat * 1.5, beat * 2, beat * 3.5]
    hatTimes.forEach(ht => {
      const bufH = ctx.createBuffer(1, ctx.sampleRate * 0.04, ctx.sampleRate)
      const dH = bufH.getChannelData(0)
      for (let i = 0; i < dH.length; i++) dH[i] = Math.random() * 2 - 1
      const src = ctx.createBufferSource()
      src.buffer = bufH
      const flt = ctx.createBiquadFilter()
      flt.type = 'highpass'
      flt.frequency.value = 8000
      const gH = ctx.createGain()
      gH.gain.setValueAtTime(0.04, chordTime + ht)
      gH.gain.exponentialRampToValueAtTime(0.001, chordTime + ht + 0.04)
      src.connect(flt); flt.connect(gH); gH.connect(mg)
      src.start(chordTime + ht)
      _musicNodes.push(src)
    })

    // ── Soft kick on beat 1 and 3 ──
    [0, beat * 2].forEach(kt => {
      const oK = ctx.createOscillator()
      oK.type = 'sine'
      oK.frequency.setValueAtTime(120, chordTime + kt)
      oK.frequency.exponentialRampToValueAtTime(40, chordTime + kt + 0.15)
      const gK = ctx.createGain()
      gK.gain.setValueAtTime(0.25, chordTime + kt)
      gK.gain.exponentialRampToValueAtTime(0.001, chordTime + kt + 0.2)
      oK.connect(gK); gK.connect(mg)
      oK.start(chordTime + kt)
      oK.stop(chordTime + kt + 0.25)
      _musicNodes.push(oK)
    })
  })

  // Schedule next loop
  _musicScheduler = setTimeout(() => scheduleMusicLoop(ctx), (lookahead - 0.2) * 1000)
}


