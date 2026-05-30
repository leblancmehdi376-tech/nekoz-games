// ── NEKOZ SHIFT AUDIO ENGINE ─────────────────────────────────────────────────
// Sakura lo-fi — pink/soft, pentatonic koto-inspired, 72bpm

let _ctx = null
let _masterGain = null
let _musicGain = null
let _sfxGain = null
let _musicRunning = false
let _musicNodes = []
let _scheduleTimer = null
let _chordIdx = 0

function getCtx() {
  if (!_ctx) {
    _ctx = new (window.AudioContext || window.webkitAudioContext)()
    _masterGain = _ctx.createGain(); _masterGain.gain.value = 0.7
    _masterGain.connect(_ctx.destination)
    _musicGain = _ctx.createGain(); _musicGain.gain.value = 0.38
    _musicGain.connect(_masterGain)
    _sfxGain = _ctx.createGain(); _sfxGain.gain.value = 0.8
    _sfxGain.connect(_masterGain)
  }
  if (_ctx.state === 'suspended') _ctx.resume()
  return _ctx
}

export function setShiftVolume(v)      { getCtx(); _sfxGain.gain.value = v / 100 }
export function setShiftMusicVolume(v) { getCtx(); _musicGain.gain.value = (v / 100) * 0.38 }

// Pentatonic scale — C D E G A (warm sakura feel)
const PENTA = [261.63, 293.66, 329.63, 392.00, 440.00, 523.25, 587.33, 659.25]
const CHORDS = [
  [261.63, 329.63, 392.00, 523.25],   // C maj
  [293.66, 369.99, 440.00, 587.33],   // D min
  [329.63, 415.30, 493.88, 659.25],   // E min
  [261.63, 329.63, 440.00, 523.25],   // C add9
]

function pluck(ctx, freq, t, dur = 0.5, vol = 0.06) {
  const o = ctx.createOscillator()
  const g = ctx.createGain()
  // Triangle wave simulates a softer plucked sound
  o.type = 'triangle'
  o.frequency.value = freq
  o.detune.value = (Math.random() - 0.5) * 5
  g.gain.setValueAtTime(vol, t)
  g.gain.exponentialRampToValueAtTime(0.001, t + dur)
  o.connect(g); g.connect(_musicGain)
  o.start(t); o.stop(t + dur)
  _musicNodes.push(o)
}

function softPad(ctx, freqs, t, dur, vol = 0.025) {
  freqs.forEach(f => {
    const o = ctx.createOscillator()
    const g = ctx.createGain()
    o.type = 'sine'
    o.frequency.value = f / 2  // octave down for pad
    o.detune.value = (Math.random() - 0.5) * 8
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(vol, t + 0.3)
    g.gain.setValueAtTime(vol * 0.7, t + dur - 0.3)
    g.gain.linearRampToValueAtTime(0, t + dur)
    o.connect(g); g.connect(_musicGain)
    o.start(t); o.stop(t + dur)
    _musicNodes.push(o)
  })
}

function softKick(ctx, t) {
  const o = ctx.createOscillator()
  const g = ctx.createGain()
  o.type = 'sine'
  o.frequency.setValueAtTime(80, t)
  o.frequency.exponentialRampToValueAtTime(40, t + 0.1)
  g.gain.setValueAtTime(0.18, t)
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.15)
  o.connect(g); g.connect(_musicGain)
  o.start(t); o.stop(t + 0.2)
  _musicNodes.push(o)
}

function softHat(ctx, t, vol = 0.05) {
  const buf = ctx.createBuffer(1, ctx.sampleRate * 0.05, ctx.sampleRate)
  const d = buf.getChannelData(0)
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) * vol
  const src = ctx.createBufferSource()
  const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 7000
  src.buffer = buf; src.connect(hp); hp.connect(_musicGain)
  src.start(t); _musicNodes.push(src)
}

function scheduleShiftLoop(ctx) {
  if (!_musicRunning) return
  const bpm = 72
  const beat = 60 / bpm
  const bar = beat * 4
  const now = ctx.currentTime

  const chord = CHORDS[_chordIdx % CHORDS.length]
  _chordIdx++

  // Soft pad underneath
  softPad(ctx, chord, now, bar * 2, 0.02)

  // Koto-style melody plucks
  const melodyNotes = [PENTA[4], PENTA[2], PENTA[3], PENTA[1], PENTA[4], PENTA[5], PENTA[3], PENTA[2]]
  melodyNotes.forEach((note, i) => {
    pluck(ctx, note, now + i * beat * 0.5, 0.6, 0.055)
  })

  // Bass pluck on beat 1 and 3
  pluck(ctx, chord[0] / 2, now, 0.8, 0.08)
  pluck(ctx, chord[0] / 2, now + beat * 2, 0.8, 0.06)

  // Soft percussion
  softKick(ctx, now)
  softKick(ctx, now + beat * 2)
  for (let i = 0; i < 8; i++) softHat(ctx, now + i * beat * 0.5, i % 2 === 0 ? 0.04 : 0.025)

  _scheduleTimer = setTimeout(() => scheduleShiftLoop(ctx), (bar * 2 - 0.1) * 1000)
}

export function startShiftMusic() {
  if (_musicRunning) return
  const ctx = getCtx()
  _musicRunning = true
  _chordIdx = 0
  scheduleShiftLoop(ctx)
}

export function stopShiftMusic() {
  _musicRunning = false
  clearTimeout(_scheduleTimer)
  _musicNodes.forEach(n => { try { n.stop() } catch(e) {} })
  _musicNodes = []
}

export function playShiftSfx(type) {
  const ctx = getCtx()
  const now = ctx.currentTime

  if (type === 'correct') {
    // Rising chime — 2 bright notes
    [880, 1320].forEach((f, i) => {
      const o = ctx.createOscillator()
      const g = ctx.createGain()
      o.type = 'triangle'; o.frequency.value = f
      g.gain.setValueAtTime(0.28, now + i * 0.07)
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.07 + 0.35)
      o.connect(g); g.connect(_sfxGain)
      o.start(now + i * 0.07); o.stop(now + i * 0.07 + 0.35)
    })
  } else if (type === 'wrong') {
    // Soft descending — not harsh
    [440, 330].forEach((f, i) => {
      const o = ctx.createOscillator()
      const g = ctx.createGain()
      o.type = 'sine'; o.frequency.value = f
      g.gain.setValueAtTime(0.2, now + i * 0.08)
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 0.2)
      o.connect(g); g.connect(_sfxGain)
      o.start(now + i * 0.08); o.stop(now + i * 0.08 + 0.25)
    })
  } else if (type === 'timer_low') {
    const o = ctx.createOscillator()
    const g = ctx.createGain()
    o.type = 'sine'; o.frequency.value = 550
    g.gain.setValueAtTime(0.15, now)
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.12)
    o.connect(g); g.connect(_sfxGain)
    o.start(now); o.stop(now + 0.12)
  } else if (type === 'streak') {
    // Ascending arpeggio — 3 notes
    [523, 659, 784, 1047].forEach((f, i) => {
      const o = ctx.createOscillator()
      const g = ctx.createGain()
      o.type = 'triangle'; o.frequency.value = f
      g.gain.setValueAtTime(0.22, now + i * 0.08)
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 0.3)
      o.connect(g); g.connect(_sfxGain)
      o.start(now + i * 0.08); o.stop(now + i * 0.08 + 0.3)
    })
  } else if (type === 'finish') {
    [523, 659, 784, 880, 1047, 1319].forEach((f, i) => {
      const o = ctx.createOscillator()
      const g = ctx.createGain()
      o.type = 'triangle'; o.frequency.value = f
      g.gain.setValueAtTime(0.2, now + i * 0.1)
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.1 + 0.4)
      o.connect(g); g.connect(_sfxGain)
      o.start(now + i * 0.1); o.stop(now + i * 0.1 + 0.4)
    })
  }
}
