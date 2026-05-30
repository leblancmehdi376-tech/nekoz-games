<template>
  <div class="splash-app" :class="{ 'fade-out': fadingOut }">
    <canvas ref="bgCanvas" class="splash-canvas"></canvas>

    <div class="splash-content">
      <!-- Boot log -->
      <div class="boot-log">
        <div
          v-for="(line, i) in visibleLines"
          :key="i"
          class="boot-line"
          :class="line.type"
        >
          <span class="boot-prefix">{{ line.prefix }}</span>
          <span class="boot-text">{{ line.text }}</span>
          <span v-if="line.status" class="boot-status" :class="line.status">{{ line.statusText }}</span>
        </div>
        <span v-if="showCursor" class="boot-cursor">█</span>
      </div>

      <!-- Logo reveal -->
      <Transition name="logo-reveal">
        <div v-if="showLogo" class="splash-logo">
          <div class="splash-logo-pre">// SYSTEM_BOOT: v1.0.0 //</div>
          <div class="splash-logo-main">
            <span class="sl-neko">NEKO</span><span class="sl-z">Z</span>
          </div>
          <div class="splash-logo-sub">GAMING PLATFORM</div>
        <div class="splash-games-row">
          <span class="sg-item sg-cp">✦ CROSSPLAY</span>
          <span class="sg-sep">·</span>
          <span class="sg-item sg-wm">◈ WORDMIND</span>
          <span class="sg-sep">·</span>
          <span class="sg-item sg-tr">▶ TYPERUSH</span>
        </div>
          <div class="splash-progress-wrap">
            <div class="splash-progress-bar">
              <div class="splash-progress-fill" :style="{ width: loadProgress + '%' }"></div>
            </div>
            <span class="splash-progress-pct">{{ Math.round(loadProgress) }}%</span>
          </div>
        </div>
      </Transition>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue'

const emit = defineEmits(['done'])

const bgCanvas   = ref(null)
const visibleLines = ref([])
const showCursor   = ref(true)
const showLogo     = ref(false)
const fadingOut    = ref(false)
const loadProgress = ref(0)
let animFrame = null
let cursorInt = null

const BOOT_LINES = [
  { prefix: '[SYS]',  text: 'Initializing NEKOZ kernel...', type: 'sys',  status: 'ok',  statusText: 'OK',      delay: 0   },
  { prefix: '[NET]',  text: 'Connecting to Firebase...', type: 'net',     status: 'ok',  statusText: 'LINKED',  delay: 280 },
  { prefix: '[AUTH]', text: 'Loading auth module...', type: 'auth',       status: 'ok',  statusText: 'READY',   delay: 520 },
  { prefix: '[DB]',   text: 'Fetching word database...', type: 'db',      status: 'ok',  statusText: '564 MOTS',delay: 760 },
  { prefix: '[AUD]',  text: 'Loading audio engine...', type: 'aud',       status: 'ok',  statusText: 'OK',      delay: 940 },
  { prefix: '[SYS]',  text: 'Mounting game modules...', type: 'sys',      status: null,  statusText: '',        delay: 1100},
  { prefix: '[MOD]',  text: '  > NekoZ CrossPlay', type: 'mod',           status: 'ok',  statusText: 'LOADED',  delay: 1200},
  { prefix: '[MOD]',  text: '  > NekoZ WordMind', type: 'mod',            status: 'ok',  statusText: 'LOADED',  delay: 1350},
  { prefix: '[MOD]',  text: '  > NekoZ TypeRush', type: 'mod',            status: 'ok',  statusText: 'LOADED',  delay: 1500},
  { prefix: '[SYS]',  text: 'All systems nominal.', type: 'sys',          status: 'ok',  statusText: '✓',       delay: 1700},
]

onMounted(() => {
  initBg()
  cursorInt = setInterval(() => { showCursor.value = !showCursor.value }, 500)
  schedulelines()
})

onBeforeUnmount(() => {
  if (animFrame) cancelAnimationFrame(animFrame)
  clearInterval(cursorInt)
})

function schedulelines() {
  BOOT_LINES.forEach((line, i) => {
    setTimeout(() => {
      visibleLines.value.push(line)
      if (i === BOOT_LINES.length - 1) {
        // All lines shown — show logo
        setTimeout(() => {
          showLogo.value = true
          animateProgress()
        }, 300)
      }
    }, line.delay)
  })
}

function animateProgress() {
  const start = Date.now()
  const duration = 900
  function step() {
    const elapsed = Date.now() - start
    loadProgress.value = Math.min(100, (elapsed / duration) * 100)
    if (loadProgress.value < 100) {
      animFrame = requestAnimationFrame(step)
    } else {
      loadProgress.value = 100
      setTimeout(() => {
        fadingOut.value = true
        setTimeout(() => emit('done'), 500)
      }, 400)
    }
  }
  requestAnimationFrame(step)
}

function initBg() {
  const canvas = bgCanvas.value
  if (!canvas) return
  const ctx = canvas.getContext('2d')
  canvas.width = window.innerWidth
  canvas.height = window.innerHeight

  const cols = Math.floor(canvas.width / 16)
  const drops = Array(cols).fill(0).map(() => Math.random() * -50)
  const chars = '01アイウエオカキクケコ'.split('')

  function draw() {
    ctx.fillStyle = 'rgba(0,5,0,0.06)'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.font = '11px monospace'
    drops.forEach((y, i) => {
      const ch = chars[Math.floor(Math.random() * chars.length)]
      ctx.fillStyle = Math.random() > 0.97 ? '#ffffff22' : '#00ff0015'
      ctx.fillText(ch, i * 16, y * 16)
      if (y * 16 > canvas.height && Math.random() > 0.97) drops[i] = 0
      drops[i] += 0.3
    })
    animFrame = requestAnimationFrame(draw)
  }
  draw()
}
</script>

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=Share+Tech+Mono&display=swap');

.splash-app {
  position: fixed; inset: 0; z-index: 9999;
  background: #000500; font-family: 'Share Tech Mono', monospace;
  display: flex; align-items: center; justify-content: center;
  transition: opacity 0.5s;
}
.splash-app.fade-out { opacity: 0; pointer-events: none; }
.splash-canvas { position: absolute; inset: 0; pointer-events: none; }

.splash-content {
  position: relative; z-index: 10;
  width: min(600px, 92vw);
  display: flex; flex-direction: column; gap: 32px;
}

/* Boot log */
.boot-log {
  background: rgba(0,20,0,0.6); border: 1px solid #00ff0022;
  padding: 16px 18px; font-size: 0.72rem; line-height: 1.9;
  min-height: 200px;
}
.boot-line { display: flex; align-items: center; gap: 8px; }
.boot-prefix { color: #00ff0055; width: 52px; flex-shrink: 0; }
.boot-text { flex: 1; color: #00ff0099; }
.boot-line.sys  .boot-text { color: #00ff00bb; }
.boot-line.net  .boot-text { color: #00ccffbb; }
.boot-line.auth .boot-text { color: #ffcc44bb; }
.boot-line.db   .boot-text { color: #aaff44bb; }
.boot-line.aud  .boot-text { color: #ff9944bb; }
.boot-line.mod  .boot-text { color: #00ff0077; font-size: 0.68rem; }
/* Highlight game names in boot log */
.boot-line.mod:nth-child(7) .boot-text { color: #00f2ffaa; }  /* CrossPlay */
.boot-line.mod:nth-child(8) .boot-text { color: #ff9944aa; }  /* WordMind */
.boot-line.mod:nth-child(9) .boot-text { color: #aaff44aa; }  /* TypeRush */
.boot-status { font-size: 0.65rem; letter-spacing: 1px; padding: 1px 5px; }
.boot-status.ok { color: #44ff88; border: 1px solid #44ff8833; }
.boot-cursor { color: #00ff00; animation: none; }

/* Logo */
.splash-logo { text-align: center; }
.splash-logo-pre { font-size: 0.65rem; color: #00ff0044; letter-spacing: 4px; margin-bottom: 10px; }
.splash-logo-main {
  font-size: clamp(3rem, 10vw, 5rem);
  font-weight: 900; letter-spacing: 8px; line-height: 1;
}
.sl-neko { color: #00f2ff; text-shadow: 0 0 30px #00f2ffaa, 0 0 80px #00f2ff33; }
.sl-z    { color: #ffcc44; text-shadow: 0 0 30px #ffcc44aa, 0 0 80px #ffcc4433; }
.splash-logo-sub { font-size: 0.75rem; color: #00f2ff44; letter-spacing: 6px; margin-top: 6px; margin-bottom: 20px; }

.splash-progress-wrap { display: flex; align-items: center; gap: 12px; justify-content: center; }
.splash-progress-bar { width: 300px; height: 3px; background: #00ff0011; }
.splash-progress-fill { height: 100%; background: linear-gradient(90deg, #00f2ff, #ffcc44); box-shadow: 0 0 10px #00f2ff88; transition: width 0.05s linear; }
.splash-progress-pct { font-size: 0.65rem; color: #00ff0055; width: 36px; }

/* Transitions */
.logo-reveal-enter-active { transition: opacity 0.6s, transform 0.6s; }
.logo-reveal-enter-from   { opacity: 0; transform: translateY(16px); }

.splash-games-row {
  display: flex; align-items: center; gap: 10px; justify-content: center;
  font-size: 0.6rem; letter-spacing: 2px; margin-bottom: 20px; margin-top: 4px;
}
.sg-item { opacity: 0.6; }
.sg-cp { color: #00f2ff; }
.sg-wm { color: #ff6b00; }
.sg-tr { color: #aaff44; }
.sg-sep { color: #ffffff22; }
</style>
