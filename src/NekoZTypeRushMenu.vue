<template>
  <div class="tr-app">
    <canvas ref="bgCanvas" class="tr-bg-canvas"></canvas>

    <!-- ── MAIN SCREEN ── -->
    <div class="tr-screen">

      <div class="tr-logo-block">
        <div class="tr-logo-pre">// SPEED.SYSTEM: v1.0 //</div>
        <div class="tr-logo-wrap">
          <span class="tr-logo-neko">NEKO</span><span class="tr-logo-z">Z</span>
        </div>
        <div class="tr-logo-sub">
          <span class="tr-logo-type">TYPE</span><span class="tr-logo-rush">RUSH</span>
        </div>
        <div class="tr-logo-tag">▶▶ FRAPPE VITE · FRAPPE JUSTE ▶▶</div>
      </div>

      <!-- LIVE WPM PREVIEW -->
      <div class="tr-wpm-bar">
        <span class="tr-wpm-label">MEILLEUR WPM</span>
        <span class="tr-wpm-val">{{ bestWpm || '---' }}</span>
        <span class="tr-wpm-label">MOT/MIN</span>
      </div>

      <div class="tr-menu-list">

        <button class="tr-menu-item" @click="currentView = 'solo'">
          <span class="tr-item-icon">▶</span>
          <div class="tr-item-body">
            <span class="tr-item-title">SOLO RUSH</span>
            <span class="tr-item-desc">Contre le chrono · 3 niveaux de vitesse · Score WPM</span>
          </div>
          <span class="tr-item-arrow">▶</span>
        </button>

        <button class="tr-menu-item" @click="currentView = 'duel'">
          <span class="tr-item-icon">⚡</span>
          <div class="tr-item-body">
            <span class="tr-item-title">DUEL 1v1</span>
            <span class="tr-item-desc">Même texte · Premier à finir · Lobby privé</span>
          </div>
          <span class="tr-item-arrow">▶</span>
        </button>

        <button class="tr-menu-item" @click="currentView = 'options'">
          <span class="tr-item-icon">⚙</span>
          <div class="tr-item-body">
            <span class="tr-item-title">OPTIONS</span>
            <span class="tr-item-desc">Durée · Thème · Son</span>
          </div>
          <span class="tr-item-arrow">▶</span>
        </button>

      </div>

      <div class="tr-footer">▶▶ NEKOZ TYPERUSH — v1.0 ▶▶ · GAMING VOCAB EDITION</div>
    </div>

    <!-- ── SOLO PANEL ── -->
    <Transition name="tr-slide">
      <div v-if="currentView === 'solo'" class="tr-side-panel">
        <div class="tr-panel-header">
          <span class="tr-panel-title">// SOLO RUSH</span>
          <button class="tr-panel-close" @click="currentView = 'menu'">✕</button>
        </div>
        <div class="tr-panel-body">
          <div class="tr-section-label">DURÉE DE LA PARTIE</div>
          <div class="tr-option-group">
            <button
              v-for="d in [15, 30, 60]" :key="d"
              class="tr-option-btn"
              :class="{ active: soloDuration === d }"
              @click="soloDuration = d"
            >{{ d }}s</button>
          </div>

          <div class="tr-section-label" style="margin-top:20px">DIFFICULTÉ DES MOTS</div>
          <div class="tr-option-group">
            <button
              v-for="diff in ['facile','normal','difficile']" :key="diff"
              class="tr-option-btn"
              :class="{ active: soloDiff === diff }"
              @click="soloDiff = diff"
            >{{ diff.toUpperCase() }}</button>
          </div>

          <div class="tr-section-label" style="margin-top:20px">MODE</div>
          <div class="tr-option-group">
            <button class="tr-option-btn" :class="{ active: soloMode === 'normal' }" @click="soloMode = 'normal'">NORMAL</button>
            <button class="tr-option-btn" :class="{ active: soloMode === 'marathon' }" @click="soloMode = 'marathon'">MARATHON ♥</button>
            <button class="tr-option-btn" :class="{ active: soloMode === 'ghost' }" @click="soloMode = 'ghost'">GHOST 👻</button>
          </div>

          <button class="tr-btn-primary" style="margin-top:28px"
            @click="emit('start-solo', { duration: soloDuration, difficulty: soloDiff, submode: soloMode })">
            ▶ LANCER
          </button>
        </div>
      </div>
    </Transition>

    <!-- ── DUEL PANEL ── -->
    <Transition name="tr-slide">
      <div v-if="currentView === 'duel'" class="tr-side-panel">
        <div class="tr-panel-header">
          <span class="tr-panel-title">// DUEL 1v1</span>
          <button class="tr-panel-close" @click="currentView = 'menu'">✕</button>
        </div>
        <div class="tr-panel-body">
          <div class="tr-section-label">CRÉER UN LOBBY</div>
          <button class="tr-btn-primary"
            @click="emit('start-duel', { mode: 'create', duration: soloDuration, difficulty: soloDiff })">
            ⊕ CRÉER MA SALLE
          </button>

          <div class="tr-divider">— OU —</div>

          <div class="tr-section-label">REJOINDRE AVEC UN CODE</div>
          <div class="tr-code-row">
            <input
              v-model="joinCode"
              class="tr-code-input"
              placeholder="CODE..."
              maxlength="6"
              @input="joinCode = joinCode.toUpperCase()"
            />
            <button class="tr-btn-join"
              :disabled="joinCode.length < 4"
              @click="emit('start-duel', { mode: 'join', code: joinCode, duration: soloDuration, difficulty: soloDiff })">
              ▶ JOIN
            </button>
          </div>
        </div>
      </div>
    </Transition>

    <!-- ── OPTIONS PANEL ── -->
    <Transition name="tr-slide">
      <div v-if="currentView === 'options'" class="tr-side-panel">
        <div class="tr-panel-header">
          <span class="tr-panel-title">// OPTIONS</span>
          <button class="tr-panel-close" @click="currentView = 'menu'">✕</button>
        </div>
        <div class="tr-panel-body">
          <div class="tr-section-label">SON</div>
          <div class="tr-slider-row">
            <span>🔊 Effets</span>
            <input type="range" min="0" max="100" v-model="sfxVol" class="tr-slider" />
            <span>{{ sfxVol }}%</span>
          </div>
          <button class="tr-btn-primary" style="margin-top:24px" @click="currentView='menu'">
            ✓ SAUVEGARDER
          </button>
        </div>
      </div>
    </Transition>

    <Transition name="tr-fade">
      <div v-if="currentView !== 'menu'" class="tr-backdrop" @click="currentView = 'menu'"></div>
    </Transition>

  </div>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { userStore } from './userStore.js'
import { startTypeRushMusic, stopTypeRushMusic } from './typeRushAudio.js'

const emit = defineEmits(['switch-game','show-profile','show-friends','start-solo','start-duel'])

const bgCanvas = ref(null)
const currentView = ref('menu')
const showGameSelector = ref(false)
const soloDuration = ref(30)
const soloMode = ref('normal')
const soloDiff = ref('normal')
const joinCode = ref('')
const sfxVol = ref(70)
const bestWpm = ref(userStore.profile?.bestWpm || null)

const isLoggedIn = computed(() => !!userStore.user)
const accountName = computed(() => userStore.profile?.pseudo || 'COMPTE')

let animFrame = null

function initBg() {
  const canvas = bgCanvas.value
  if (!canvas) return
  const ctx = canvas.getContext('2d')
  canvas.width = window.innerWidth
  canvas.height = window.innerHeight

  // Matrix-style but with green/yellow cyber feel for TypeRush
  const cols = Math.floor(canvas.width / 18)
  const drops = Array(cols).fill(0).map(() => Math.random() * canvas.height / 18)
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789><[]{}#@!'.split('')

  function draw() {
    ctx.fillStyle = 'rgba(0,8,0,0.04)'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.font = '13px monospace'
    drops.forEach((y, i) => {
      const ch = chars[Math.floor(Math.random() * chars.length)]
      const bright = Math.random() > 0.95
      ctx.fillStyle = bright ? '#aaff44' : '#22aa22'
      ctx.fillText(ch, i * 18, y * 18)
      if (y * 18 > canvas.height && Math.random() > 0.975) drops[i] = 0
      drops[i] += 0.4
    })
    animFrame = requestAnimationFrame(draw)
  }
  draw()
}

onMounted(() => { initBg(); startTypeRushMusic() })
onBeforeUnmount(() => { if (animFrame) cancelAnimationFrame(animFrame); stopTypeRushMusic() })
</script>

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=Share+Tech+Mono&display=swap');

.tr-app {
  position: relative; width: 100vw; min-height: 100vh;
  background: #000800; font-family: 'Share Tech Mono', monospace;
  overflow: hidden; color: #aaff44;
}
.tr-bg-canvas { position: fixed; inset: 0; pointer-events: none; z-index: 0; }

/* ── GAME SELECTOR ── */
.tr-gs-btn {
  position: fixed; top: 18px; left: 20px; z-index: 60;
  display: flex; align-items: center; gap: 8px;
  background: rgba(100,255,0,0.07); border: 1px solid #44ff0044;
  color: #aaff44; font-family: 'Share Tech Mono', monospace;
  font-size: 0.75rem; padding: 6px 12px; cursor: pointer;
  clip-path: polygon(8px 0%,100% 0%,calc(100% - 8px) 100%,0% 100%);
  transition: all 0.2s;
}
.tr-gs-btn:hover, .tr-gs-btn.active { background: rgba(100,255,0,0.15); border-color: #aaff4499; }
.tr-gs-arrow { display: inline-block; transition: transform 0.3s; font-size: 0.6rem; }
.tr-gs-arrow.open { transform: rotate(90deg); }

.tr-gs-panel {
  position: fixed; top: 54px; left: 14px; z-index: 59;
  width: 260px; background: #000d00; border: 1px solid #44ff0033;
  box-shadow: 0 0 30px #44ff0010;
}
.tr-gs-header { font-size: 0.65rem; color: #44ff0066; letter-spacing: 3px; padding: 10px 14px 8px; border-bottom: 1px solid #44ff0022; }
.tr-gs-item {
  width: 100%; display: flex; align-items: center; gap: 10px;
  padding: 12px 14px; background: transparent; border: none;
  border-bottom: 1px solid #44ff0011; cursor: pointer; transition: background 0.2s; text-align: left;
}
.tr-gs-item:hover { background: rgba(100,255,0,0.06); }
.tr-gs-active { background: rgba(100,255,0,0.04) !important; }
.tr-gs-icon { font-size: 1rem; color: #aaff44; flex-shrink: 0; }
.tr-gs-info { flex: 1; display: flex; flex-direction: column; gap: 2px; }
.tr-gs-name { font-size: 0.75rem; color: #aaff44; letter-spacing: 1px; }
.tr-gs-desc { font-size: 0.6rem; color: #44ff0055; }
.tr-gs-badge { font-size: 0.55rem; padding: 2px 6px; border: 1px solid #aaff4444; color: #aaff4488; letter-spacing: 1px; }

/* ── PROFILE ── */
.tr-profile-btn {
  position: fixed; top: 18px; right: 20px; z-index: 60;
  display: flex; align-items: center; gap: 8px;
  background: rgba(100,255,0,0.07); border: 1px solid #44ff0044;
  color: #aaff44; font-family: 'Share Tech Mono', monospace;
  font-size: 0.75rem; padding: 6px 12px; cursor: pointer;
  clip-path: polygon(8px 0%,100% 0%,calc(100% - 8px) 100%,0% 100%);
  transition: all 0.2s;
}
.tr-profile-btn:hover { background: rgba(100,255,0,0.15); }
.tr-profile-dot { width: 6px; height: 6px; border-radius: 50%; background: #44ff0033; }
.tr-profile-dot.online { background: #44ff88; box-shadow: 0 0 6px #44ff88; }

/* ── SCREEN ── */
.tr-screen {
  position: relative; z-index: 10;
  display: flex; flex-direction: column;
  align-items: center; justify-content: center;
  min-height: 100vh; padding: 80px 24px 40px; gap: 0;
}

/* ── LOGO ── */
.tr-logo-block { text-align: center; margin-bottom: 32px; }
.tr-logo-pre { font-size: 0.7rem; color: #44ff0055; letter-spacing: 4px; margin-bottom: 8px; }
.tr-logo-wrap { font-size: clamp(3.5rem,10vw,6rem); font-weight: 900; letter-spacing: 6px; line-height: 1; }
.tr-logo-neko { color: #aaff44; text-shadow: 0 0 20px #aaff44aa, 0 0 60px #aaff4433; }
.tr-logo-z { color: #44ff00; text-shadow: 0 0 20px #44ff00aa, 0 0 60px #44ff0033; }
.tr-logo-sub { font-size: clamp(1.2rem,4vw,2rem); letter-spacing: 10px; margin-top: 4px; }
.tr-logo-type { color: #88ff44; text-shadow: 0 0 10px #88ff4488; }
.tr-logo-rush { color: #44ff00; text-shadow: 0 0 10px #44ff0088; margin-left: 6px; }
.tr-logo-tag { font-size: 0.65rem; color: #44ff0044; letter-spacing: 3px; margin-top: 10px; }

/* ── WPM BAR ── */
.tr-wpm-bar {
  display: flex; align-items: center; gap: 12px;
  background: rgba(100,255,0,0.04); border: 1px solid #44ff0022;
  padding: 10px 24px; margin-bottom: 32px;
}
.tr-wpm-label { font-size: 0.65rem; color: #44ff0055; letter-spacing: 2px; }
.tr-wpm-val { font-size: 1.6rem; color: #aaff44; text-shadow: 0 0 15px #aaff4466; letter-spacing: 4px; }

/* ── MENU ITEMS ── */
.tr-menu-list { display: flex; flex-direction: column; gap: 12px; width: 100%; max-width: 480px; }
.tr-menu-item {
  display: flex; align-items: center; gap: 16px;
  background: rgba(100,255,0,0.04); border: 1px solid #44ff0033;
  padding: 18px 22px; cursor: pointer; width: 100%;
  transition: all 0.2s; position: relative; overflow: hidden;
  clip-path: polygon(12px 0%,100% 0%,calc(100% - 12px) 100%,0% 100%);
}
.tr-menu-item:hover { background: rgba(100,255,0,0.1); border-color: #aaff4477; box-shadow: 0 0 20px #44ff0022; }
.tr-item-icon { font-size: 1.2rem; color: #aaff44; flex-shrink: 0; width: 28px; text-align: center; }
.tr-item-body { flex: 1; display: flex; flex-direction: column; gap: 4px; text-align: left; }
.tr-item-title { font-size: 1rem; color: #88ff44; letter-spacing: 2px; }
.tr-item-desc { font-size: 0.68rem; color: #44ff0066; }
.tr-item-arrow { color: #44ff0044; font-size: 0.8rem; }

.tr-footer { margin-top: 36px; font-size: 0.6rem; color: #44ff0033; letter-spacing: 3px; }

/* ── SIDE PANEL ── */
.tr-side-panel {
  position: fixed; top: 0; left: 0; bottom: 0;
  width: min(340px,92vw); background: #000d00;
  border-right: 1px solid #44ff0033; box-shadow: 4px 0 40px #44ff0010;
  z-index: 200; overflow-y: auto;
}
.tr-panel-header {
  display: flex; align-items: center; justify-content: space-between;
  padding: 20px 20px 16px; border-bottom: 1px solid #44ff0022;
}
.tr-panel-title { font-size: 0.85rem; color: #aaff44; letter-spacing: 3px; }
.tr-panel-close {
  background: none; border: 1px solid #44ff0033; color: #44ff0077;
  width: 28px; height: 28px; cursor: pointer; font-size: 0.8rem; transition: all 0.2s;
}
.tr-panel-close:hover { border-color: #aaff44; color: #aaff44; }
.tr-panel-body { padding: 20px; }
.tr-section-label { font-size: 0.65rem; color: #44ff0066; letter-spacing: 3px; margin-bottom: 12px; }

.tr-option-group { display: flex; gap: 8px; flex-wrap: wrap; }
.tr-option-btn {
  padding: 8px 16px; background: rgba(100,255,0,0.05);
  border: 1px solid #44ff0033; color: #aaff4477;
  font-family: 'Share Tech Mono', monospace; font-size: 0.8rem;
  cursor: pointer; transition: all 0.2s; letter-spacing: 1px;
}
.tr-option-btn:hover, .tr-option-btn.active {
  background: rgba(100,255,0,0.15); border-color: #aaff44; color: #aaff44;
}

.tr-btn-primary {
  width: 100%; padding: 14px;
  background: rgba(100,255,0,0.1); border: 1px solid #aaff4466;
  color: #aaff44; font-family: 'Share Tech Mono', monospace;
  font-size: 0.85rem; letter-spacing: 2px; cursor: pointer; transition: all 0.2s;
  clip-path: polygon(8px 0%,100% 0%,calc(100% - 8px) 100%,0% 100%);
}
.tr-btn-primary:hover { background: rgba(100,255,0,0.22); box-shadow: 0 0 20px #aaff4422; }

.tr-divider { text-align: center; color: #44ff0033; font-size: 0.75rem; margin: 20px 0; letter-spacing: 2px; }
.tr-code-row { display: flex; gap: 8px; }
.tr-code-input {
  flex: 1; background: #000800; border: 1px solid #44ff0044;
  color: #aaff44; font-family: 'Share Tech Mono', monospace;
  font-size: 1rem; letter-spacing: 4px; padding: 10px 14px; text-transform: uppercase;
}
.tr-code-input::placeholder { color: #44ff0033; }
.tr-btn-join {
  background: rgba(100,255,0,0.1); border: 1px solid #44ff0055;
  color: #aaff44; font-family: 'Share Tech Mono', monospace;
  font-size: 0.8rem; padding: 10px 14px; cursor: pointer; transition: all 0.2s;
}
.tr-btn-join:hover:not(:disabled) { background: rgba(100,255,0,0.25); }
.tr-btn-join:disabled { opacity: 0.3; cursor: not-allowed; }

.tr-slider-row { display: flex; align-items: center; gap: 10px; font-size: 0.78rem; color: #aaff4499; margin-bottom: 10px; }
.tr-slider { flex: 1; accent-color: #aaff44; }

/* ── BACKDROP ── */
.tr-backdrop { position: fixed; inset: 0; z-index: 190; background: rgba(0,0,0,0.5); backdrop-filter: blur(4px); }

/* ── TRANSITIONS ── */
.tr-slide-enter-active, .tr-slide-leave-active { transition: transform 0.3s ease; }
.tr-slide-enter-from, .tr-slide-leave-to { transform: translateX(-100%); }
.tr-drop-enter-active, .tr-drop-leave-active { transition: opacity 0.2s, transform 0.2s; }
.tr-drop-enter-from, .tr-drop-leave-to { opacity: 0; transform: translateY(-8px); }
.tr-fade-enter-active, .tr-fade-leave-active { transition: opacity 0.3s; }
.tr-fade-enter-from, .tr-fade-leave-to { opacity: 0; }

.tr-top-right {
  position: fixed; top: 14px; right: 14px; z-index: 60;
  display: flex; align-items: center; gap: 8px;
}
.tr-icon-btn {
  width: 34px; height: 34px;
  background: rgba(100,255,0,0.07); border: 1px solid #44ff0033;
  cursor: pointer; font-size: 1rem; display: flex; align-items: center; justify-content: center;
  transition: all 0.2s;
}
.tr-icon-btn:hover { background: rgba(100,255,0,0.18); border-color: #aaff4466; }

/* ── AESTHETIC ── */
.tr-app::after {
  content: '';
  position: fixed; inset: 0;
  background: radial-gradient(ellipse at center, transparent 30%, rgba(0,0,0,0.7) 100%);
  pointer-events: none; z-index: 1;
}
.tr-logo-z {
  animation: tr-logo-pulse 2.5s ease-in-out infinite;
}
@keyframes tr-logo-pulse {
  0%, 100% { text-shadow: 0 0 20px #44ff00aa, 0 0 60px #44ff0033; }
  50%       { text-shadow: 0 0 50px #44ff00ff, 0 0 120px #44ff0066; }
}
.tr-menu-item {
  border-left: 3px solid transparent;
}
.tr-menu-item:hover {
  border-left-color: #aaff44;
}
/* Speed lines background hint */
.tr-logo-block::before {
  content: '▶▶▶▶▶';
  display: block;
  font-size: 0.6rem; letter-spacing: 8px;
  color: #44ff0011; margin-bottom: 8px;
}
/* WPM bar glow */
.tr-wpm-val {
  animation: wpm-pulse 2s ease-in-out infinite;
}
@keyframes wpm-pulse {
  0%, 100% { text-shadow: 0 0 10px #aaff4444; }
  50%       { text-shadow: 0 0 20px #aaff4488; }
}
</style>
