// ── NEKOZ TYPERUSH AUDIO ENGINE ─────────────────────────────────────────────
// Fast-paced cyber lo-fi — green vibes, punchy beats, 90bpm

let _ctx = null
let _masterGain = null
let _musicGain = null
let _sfxGain = null
let _musicRunning = false
let _musicNodes = []
let _scheduleTimer = null
let _beatIdx = 0
let _chordIdx = 0

function getCtx() {
  if (!_ctx) {
    _ctx = new (window.AudioContext || window.webkitAudioContext)()
    _masterGain = _ctx.createGain()
    _masterGain.gain.value = 0.7
    _masterGain.connect(_ctx.destination)
    _musicGain = _ctx.createGain()
    _musicGain.gain.value = 0.4
    _musicGain.connect(_masterGain)
    _sfxGain = _ctx.createGain()
    _sfxGain.gain.value = 0.85
    _sfxGain.connect(_masterGain)
  }
  if (_ctx.state === 'suspended') _ctx.resume()
  return _ctx
}

export function setTypeRushVolume(v)      { getCtx(); _sfxGain.gain.value = v / 100 }
export function setTypeRushMusicVolume(v) { getCtx(); _musicGain.gain.value = (v / 100) * 0.4 }

// ── CHORDS: Am pentatonic / minor cyber feel ─────────────────────────────────
const CHORDS = [
  [220.00, 261.63, 329.63],   // Am
  [196.00, 246.94, 293.66],   // G
  [174.61, 220.00, 261.63],   // F
  [220.00, 277.18, 329.63],   // A minor alt
]

function makePad(ctx, freqs, t, dur, vol = 0.04) {
  freqs.forEach(f => {
    const o = ctx.createOscillator()
    const g = ctx.createGain()
    o.type = 'square'
    o.frequency.value = f
    o.detune.value = (Math.random() - 0.5) * 8
    // Low-pass for soft square
    const lp = ctx.createBiquadFilter()
    lp.type = 'lowpass'
    lp.frequency.value = 600 + Math.random() * 200
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(vol, t + 0.05)
    g.gain.setValueAtTime(vol * 0.7, t + dur - 0.1)
    g.gain.linearRampToValueAtTime(0, t + dur)
    o.connect(lp); lp.connect(g); g.connect(_musicGain)
    o.start(t); o.stop(t + dur)
    _musicNodes.push(o)
  })
}

function makeBass(ctx, freq, t, dur) {
  const o = ctx.createOscillator()
  const g = ctx.createGain()
  o.type = 'sawtooth'
  o.frequency.value = freq / 2
  const lp = ctx.createBiquadFilter()
  lp.type = 'lowpass'; lp.frequency.value = 300
  g.gain.setValueAtTime(0.12, t)
  g.gain.exponentialRampToValueAtTime(0.04, t + dur * 0.7)
  g.gain.linearRampToValueAtTime(0, t + dur)
  o.connect(lp); lp.connect(g); g.connect(_musicGain)
  o.start(t); o.stop(t + dur)
  _musicNodes.push(o)
}

function makeKick(ctx, t) {
  const o = ctx.createOscillator()
  const g = ctx.createGain()
  o.type = 'sine'
  o.frequency.setValueAtTime(120, t)
  o.frequency.exponentialRampToValueAtTime(40, t + 0.08)
  g.gain.setValueAtTime(0.5, t)
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.15)
  o.connect(g); g.connect(_musicGain)
  o.start(t); o.stop(t + 0.2)
  _musicNodes.push(o)
}

function makeSnare(ctx, t) {
  const buf = ctx.createBuffer(1, ctx.sampleRate * 0.12, ctx.sampleRate)
  const d = buf.getChannelData(0)
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 2) * 0.4
  const src = ctx.createBufferSource()
  const g = ctx.createGain()
  src.buffer = buf; g.gain.value = 0.6
  src.connect(g); g.connect(_musicGain)
  src.start(t); _musicNodes.push(src)
}

function makeHihat(ctx, t, vol = 0.15) {
  const buf = ctx.createBuffer(1, ctx.sampleRate * 0.04, ctx.sampleRate)
  const d = buf.getChannelData(0)
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) * vol
  const src = ctx.createBufferSource()
  const hp = ctx.createBiquadFilter()
  hp.type = 'highpass'; hp.frequency.value = 8000
  const g = ctx.createGain(); g.gain.value = 1
  src.buffer = buf
  src.connect(hp); hp.connect(g); g.connect(_musicGain)
  src.start(t); _musicNodes.push(src)
}

function scheduleLoop(ctx) {
  if (!_musicRunning) return
  const bpm = 90
  const beat = 60 / bpm
  const bar = beat * 4
  const now = ctx.currentTime

  const chord = CHORDS[_chordIdx % CHORDS.length]
  _chordIdx++

  // Chord pad — 2 bars
  makePad(ctx, chord, now, bar * 2, 0.035)
  // Bass on root
  makeBass(ctx, chord[0], now, beat)
  makeBass(ctx, chord[0], now + beat * 2, beat * 0.5)
  makeBass(ctx, chord[0] * 1.5, now + beat * 3, beat)

  // Drum pattern over 2 bars
  for (let bar_i = 0; bar_i < 2; bar_i++) {
    const bo = now + bar_i * bar
    makeKick(ctx, bo)                   // beat 1
    makeKick(ctx, bo + beat * 2)        // beat 3
    makeSnare(ctx, bo + beat)           // beat 2
    makeSnare(ctx, bo + beat * 3)       // beat 4
    // 8th note hihat
    for (let i = 0; i < 8; i++) {
      makeHihat(ctx, bo + i * beat * 0.5, i % 2 === 0 ? 0.12 : 0.07)
    }
  }

  _scheduleTimer = setTimeout(() => scheduleLoop(ctx), (bar * 2 - 0.15) * 1000)
}

export function startTypeRushMusic() {
  if (_musicRunning) return
  const ctx = getCtx()
  _musicRunning = true
  _chordIdx = 0
  scheduleLoop(ctx)
}

export function stopTypeRushMusic() {
  _musicRunning = false
  clearTimeout(_scheduleTimer)
  _musicNodes.forEach(n => { try { n.stop() } catch(e) {} })
  _musicNodes = []
}

// ── SFX ──────────────────────────────────────────────────────────────────────
export function playTypeRushSfx(type) {
  const ctx = getCtx()
  const now = ctx.currentTime

  if (type === 'keystroke') {
    // Soft tick — very subtle
    const o = ctx.createOscillator()
    const g = ctx.createGain()
    o.type = 'square'
    o.frequency.value = 800 + Math.random() * 200
    g.gain.setValueAtTime(0.04, now)
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.04)
    o.connect(g); g.connect(_sfxGain)
    o.start(now); o.stop(now + 0.04)
  } else if (type === 'word_correct') {
    // Bright ding
    [880, 1100].forEach((f, i) => {
      const o = ctx.createOscillator()
      const g = ctx.createGain()
      o.type = 'sine'; o.frequency.value = f
      g.gain.setValueAtTime(0.25, now + i * 0.06)
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.06 + 0.25)
      o.connect(g); g.connect(_sfxGain)
      o.start(now + i * 0.06); o.stop(now + i * 0.06 + 0.25)
    })
  } else if (type === 'word_wrong') {
    const o = ctx.createOscillator()
    const g = ctx.createGain()
    o.type = 'sawtooth'; o.frequency.value = 220
    g.gain.setValueAtTime(0.12, now)
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.12)
    o.connect(g); g.connect(_sfxGain)
    o.start(now); o.stop(now + 0.12)
  } else if (type === 'life_lost') {
    // Descending dramatic thud — 3 quick low tones
    [180, 140, 100].forEach((freq, i) => {
      const o = ctx.createOscillator()
      const g = ctx.createGain()
      o.type = 'sawtooth'
      o.frequency.setValueAtTime(freq, now + i * 0.08)
      o.frequency.exponentialRampToValueAtTime(freq * 0.7, now + i * 0.08 + 0.1)
      g.gain.setValueAtTime(0.28, now + i * 0.08)
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 0.18)
      // Low-pass for a thud feel
      const lp = ctx.createBiquadFilter()
      lp.type = 'lowpass'; lp.frequency.value = 400
      o.connect(lp); lp.connect(g); g.connect(_sfxGain)
      o.start(now + i * 0.08); o.stop(now + i * 0.08 + 0.2)
    })
    // Add a short noise burst
    const buf = ctx.createBuffer(1, ctx.sampleRate * 0.08, ctx.sampleRate)
    const d = buf.getChannelData(0)
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) * 0.2
    const src = ctx.createBufferSource()
    const ng = ctx.createGain(); ng.gain.value = 0.5
    src.buffer = buf; src.connect(ng); ng.connect(_sfxGain)
    src.start(now)
  } else if (type === 'countdown') {
    const o = ctx.createOscillator()
    const g = ctx.createGain()
    o.type = 'sine'; o.frequency.value = 660
    g.gain.setValueAtTime(0.3, now)
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.15)
    o.connect(g); g.connect(_sfxGain)
    o.start(now); o.stop(now + 0.15)
  } else if (type === 'go') {
    [660, 880, 1100].forEach((f, i) => {
      const o = ctx.createOscillator()
      const g = ctx.createGain()
      o.type = 'sine'; o.frequency.value = f
      g.gain.setValueAtTime(0.3, now + i * 0.08)
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 0.3)
      o.connect(g); g.connect(_sfxGain)
      o.start(now + i * 0.08); o.stop(now + i * 0.08 + 0.3)
    })
  } else if (type === 'finish') {
    [523, 659, 784, 1047, 1319].forEach((f, i) => {
      const o = ctx.createOscillator()
      const g = ctx.createGain()
      o.type = 'sine'; o.frequency.value = f
      g.gain.setValueAtTime(0.22, now + i * 0.1)
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.1 + 0.4)
      o.connect(g); g.connect(_sfxGain)
      o.start(now + i * 0.1); o.stop(now + i * 0.1 + 0.4)
    })
  }
}
