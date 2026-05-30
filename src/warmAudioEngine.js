// ── NEKOZ WORDMIND AUDIO ENGINE ──────────────────────────────────────────
// Warm lo-fi chill — orange/red vibes, major chords, slow 65bpm

let _ctx = null
let _masterGain = null
let _musicGain = null
let _sfxGain = null
let _musicRunning = false
let _musicNodes = []
let _scheduleTimer = null

function getCtx() {
  if (!_ctx) {
    _ctx = new (window.AudioContext || window.webkitAudioContext)()
    _masterGain = _ctx.createGain()
    _masterGain.gain.value = 0.7
    _masterGain.connect(_ctx.destination)

    _musicGain = _ctx.createGain()
    _musicGain.gain.value = 0.45
    _musicGain.connect(_masterGain)

    _sfxGain = _ctx.createGain()
    _sfxGain.gain.value = 0.8
    _sfxGain.connect(_masterGain)
  }
  if (_ctx.state === 'suspended') _ctx.resume()
  return _ctx
}

export function setWarmVolume(v)      { getCtx(); _sfxGain.gain.value = v / 100 }
export function setWarmMusicVolume(v) { getCtx(); _musicGain.gain.value = (v / 100) * 0.45 }

// ── WARM CHORDS (major, pentatonic) ────────────────────────────────────────
const WARM_CHORDS = [
  // F major → C major → Am → G (warm pop progression)
  [174.61, 220.00, 261.63, 349.23],  // F major
  [261.63, 329.63, 392.00, 523.25],  // C major
  [220.00, 261.63, 329.63, 440.00],  // Am
  [196.00, 246.94, 293.66, 392.00],  // G major
]

function makeWarmPad(ctx, freqs, startTime, duration, gain = 0.06) {
  const mg = _musicGain
  freqs.forEach(freq => {
    const osc = ctx.createOscillator()
    const g = ctx.createGain()
    // Soft sine + slight detune for warmth
    osc.type = 'sine'
    osc.frequency.value = freq
    osc.detune.value = (Math.random() - 0.5) * 6

    g.gain.setValueAtTime(0, startTime)
    g.gain.linearRampToValueAtTime(gain, startTime + 0.4)
    g.gain.setValueAtTime(gain, startTime + duration - 0.4)
    g.gain.linearRampToValueAtTime(0, startTime + duration)

    osc.connect(g)
    g.connect(mg)
    osc.start(startTime)
    osc.stop(startTime + duration)
    _musicNodes.push(osc)
  })
}

function makeWarmBass(ctx, freq, startTime, duration) {
  const osc = ctx.createOscillator()
  const g = ctx.createGain()
  osc.type = 'triangle'
  osc.frequency.value = freq / 2  // octave down
  g.gain.setValueAtTime(0, startTime)
  g.gain.linearRampToValueAtTime(0.08, startTime + 0.1)
  g.gain.setValueAtTime(0.06, startTime + duration - 0.2)
  g.gain.linearRampToValueAtTime(0, startTime + duration)
  osc.connect(g)
  g.connect(_musicGain)
  osc.start(startTime)
  osc.stop(startTime + duration)
  _musicNodes.push(osc)
}

function makeWarmClick(ctx, startTime) {
  const buf = ctx.createBuffer(1, ctx.sampleRate * 0.04, ctx.sampleRate)
  const d = buf.getChannelData(0)
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) * 0.15
  const src = ctx.createBufferSource()
  const g = ctx.createGain()
  src.buffer = buf
  g.gain.value = 0.4
  src.connect(g)
  g.connect(_musicGain)
  src.start(startTime)
  _musicNodes.push(src)
}

let _chordIdx = 0
function scheduleWarmLoop(ctx) {
  if (!_musicRunning) return
  const mg = _musicGain
  const bpm = 65
  const beat = 60 / bpm
  const bar = beat * 4
  const lookahead = bar * 2
  const now = ctx.currentTime

  const chord = WARM_CHORDS[_chordIdx % WARM_CHORDS.length]
  _chordIdx++

  // Pad chord
  makeWarmPad(ctx, chord, now, bar * 2, 0.05)
  // Bass note (root)
  makeWarmBass(ctx, chord[0], now, bar)
  makeWarmBass(ctx, chord[0], now + bar, bar)

  // Lo-fi clicks on beats 2 and 4
  makeWarmClick(ctx, now + beat)
  makeWarmClick(ctx, now + beat * 3)
  makeWarmClick(ctx, now + beat * 5)
  makeWarmClick(ctx, now + beat * 7)

  _scheduleTimer = setTimeout(() => scheduleWarmLoop(ctx), (bar * 2 - 0.1) * 1000)
}

export function startWarmMusic() {
  if (_musicRunning) return
  const ctx = getCtx()
  _musicRunning = true
  _chordIdx = 0
  scheduleWarmLoop(ctx)
}

export function stopWarmMusic() {
  _musicRunning = false
  clearTimeout(_scheduleTimer)
  _musicNodes.forEach(n => { try { n.stop() } catch(e) {} })
  _musicNodes = []
}

export function playWarmSfx(type, enabled = true) {
  if (!enabled) return
  const ctx = getCtx()
  const now = ctx.currentTime

  if (type === 'hint') {
    // Soft warm ping
    const osc = ctx.createOscillator()
    const g = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(660, now)
    osc.frequency.exponentialRampToValueAtTime(440, now + 0.15)
    g.gain.setValueAtTime(0.3, now)
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.3)
    osc.connect(g); g.connect(_sfxGain)
    osc.start(now); osc.stop(now + 0.3)
  } else if (type === 'correct') {
    // Warm ascending ding
    [523, 659, 784].forEach((f, i) => {
      const osc = ctx.createOscillator()
      const g = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.value = f
      g.gain.setValueAtTime(0.25, now + i * 0.1)
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.1 + 0.35)
      osc.connect(g); g.connect(_sfxGain)
      osc.start(now + i * 0.1); osc.stop(now + i * 0.1 + 0.35)
    })
  } else if (type === 'wrong') {
    const osc = ctx.createOscillator()
    const g = ctx.createGain()
    osc.type = 'sawtooth'
    osc.frequency.value = 180
    g.gain.setValueAtTime(0.15, now)
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.2)
    osc.connect(g); g.connect(_sfxGain)
    osc.start(now); osc.stop(now + 0.2)
  } else if (type === 'victory') {
    [523, 659, 784, 1047].forEach((f, i) => {
      const osc = ctx.createOscillator()
      const g = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.value = f
      g.gain.setValueAtTime(0.2, now + i * 0.12)
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.12 + 0.5)
      osc.connect(g); g.connect(_sfxGain)
      osc.start(now + i * 0.12); osc.stop(now + i * 0.12 + 0.5)
    })
  }
}
