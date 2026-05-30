<template>
  <div class="wm-app">
    <canvas ref="bgCanvas" class="wm-bg-canvas"></canvas>

    <!-- ── MAIN MENU ── -->
    <div class="wm-screen">

      <!-- LOGO -->
      <div class="wm-logo-block">
        <div class="wm-logo-pre">// MIND.SYSTEM: v1.0 //</div>
        <div class="wm-logo-wrap">
          <span class="wm-logo-neko">NEKO</span><span class="wm-logo-z">Z</span>
        </div>
        <div class="wm-logo-sub">
          <span class="wm-logo-word">WORD</span><span class="wm-logo-mind">MIND</span>
        </div>
        <div class="wm-logo-tag">◈ FAIS DEVINER · TROUVE LE MOT ◈</div>
      </div>

      <!-- MENU ITEMS -->
      <div class="wm-menu-list">

        <!-- QUICK PLAY -->
        <button class="wm-menu-item" @click="startQuickPlay">
          <span class="wm-item-icon">⚡</span>
          <div class="wm-item-body">
            <span class="wm-item-title">QUICK PLAY</span>
            <span class="wm-item-desc">Rejoindre une partie · Matchmaking · 1v1</span>
          </div>
          <span class="wm-item-arrow">▶</span>
        </button>

        <!-- LOBBY PRIVÉ -->
        <button class="wm-menu-item" @click="currentView = 'lobby'">
          <span class="wm-item-icon">🔒</span>
          <div class="wm-item-body">
            <span class="wm-item-title">LOBBY PRIVÉ</span>
            <span class="wm-item-desc">Créer ou rejoindre · Code ami · 5 rounds</span>
          </div>
          <span class="wm-item-arrow">▶</span>
        </button>

        <!-- OPTIONS -->
        <button class="wm-menu-item" @click="currentView = 'options'">
          <span class="wm-item-icon">⚙</span>
          <div class="wm-item-body">
            <span class="wm-item-title">OPTIONS</span>
            <span class="wm-item-desc">Catégories · Son · Langue</span>
          </div>
          <span class="wm-item-arrow">▶</span>
        </button>

      </div>

      <!-- FOOTER -->
      <div class="wm-footer">
        ◈ NEKOZ WORDMIND — v1.0 ◈ &nbsp;·&nbsp; 1v1 MULTIPLAYER
      </div>
    </div>

    <!-- ── LOBBY PANEL ── -->
    <Transition name="wm-slide-left">
      <div v-if="currentView === 'lobby'" class="wm-side-panel">
        <div class="wm-panel-header">
          <span class="wm-panel-title">// LOBBY PRIVÉ</span>
          <button class="wm-panel-close" @click="currentView = 'menu'">✕</button>
        </div>

        <div class="wm-panel-body">
          <div class="wm-section-label">CRÉER UN LOBBY</div>
          <button class="wm-btn-primary" @click="createPrivateLobby">
            ⊕ CRÉER MA SALLE
          </button>

          <div class="wm-divider">— OU —</div>

          <div class="wm-section-label">REJOINDRE AVEC UN CODE</div>
          <div class="wm-code-input-wrap">
            <input
              v-model="joinCode"
              class="wm-code-input"
              placeholder="CODE LOBBY"
              maxlength="6"
              @input="joinCode = joinCode.toUpperCase()"
            />
            <button class="wm-btn-join" @click="joinPrivateLobby" :disabled="joinCode.length < 4">
              ▶ JOIN
            </button>
          </div>

          <div v-if="lobbyError" class="wm-error">{{ lobbyError }}</div>
        </div>
      </div>
    </Transition>

    <!-- ── OPTIONS PANEL ── -->
    <Transition name="wm-slide-left">
      <div v-if="currentView === 'options'" class="wm-side-panel">
        <div class="wm-panel-header">
          <span class="wm-panel-title">// OPTIONS</span>
          <button class="wm-panel-close" @click="currentView = 'menu'">✕</button>
        </div>
        <div class="wm-panel-body">
          <div class="wm-section-label">CATÉGORIES DE MOTS</div>
          <div class="wm-cats">
            <label v-for="cat in allCategories" :key="cat.id" class="wm-cat-toggle">
              <input type="checkbox" v-model="selectedCats" :value="cat.id" />
              <span class="wm-cat-label">{{ cat.label }}</span>
            </label>
          </div>

          <div class="wm-section-label" style="margin-top:20px">SON</div>
          <div class="wm-slider-row">
            <span>🔊 Effets</span>
            <input type="range" min="0" max="100" v-model="sfxVol" class="wm-slider" />
            <span>{{ sfxVol }}%</span>
          </div>
          <div class="wm-slider-row">
            <span>🎵 Musique</span>
            <input type="range" min="0" max="100" v-model="musicVol" class="wm-slider" />
            <span>{{ musicVol }}%</span>
          </div>

          <button class="wm-btn-primary" style="margin-top:24px" @click="saveOptions">
            ✓ SAUVEGARDER
          </button>
        </div>
      </div>
    </Transition>

    <!-- Backdrop for panels -->
    <Transition name="wm-fade">
      <div v-if="currentView !== 'menu'" class="wm-backdrop" @click="currentView = 'menu'"></div>
    </Transition>

  </div>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { startWarmMusic, stopWarmMusic, setWarmMusicVolume } from './warmAudioEngine.js'
import { userStore } from './userStore.js'

const emit = defineEmits(['switch-game', 'start-quickplay', 'start-private', 'join-private', 'show-profile', 'show-friends'])

const bgCanvas = ref(null)
const currentView = ref('menu')
const showGameSelector = ref(false)
const isLoggedIn = computed(() => !!userStore.user)
const accountName = computed(() => userStore.profile?.pseudo || 'COMPTE')
const joinCode = ref('')
const lobbyError = ref('')
const sfxVol = ref(70)
const musicVol = ref(50)

const selectedCats = ref(['gaming', 'geek', 'games', 'pokemon'])
const allCategories = [
  { id: 'gaming',  label: '🎮 Gaming' },
  { id: 'geek',   label: '🖥 Geek' },
  { id: 'games',  label: '🕹 Jeux' },
  { id: 'pokemon',label: '⚡ Pokémon' },
  { id: 'console',label: '📺 Console' },
]

function startQuickPlay() {
  emit('start-quickplay', { categories: selectedCats.value, rounds: 5, mode: 'quickplay' })
}

function createPrivateLobby() {
  emit('start-private', { categories: selectedCats.value, rounds: 5 })
}

function joinPrivateLobby() {
  if (joinCode.value.length < 4) { lobbyError.value = 'Code trop court'; return }
  lobbyError.value = ''
  emit('join-private', { code: joinCode.value, categories: selectedCats.value, rounds: 5 })
}

function saveOptions() {
  currentView.value = 'menu'
}

// ── WARM PARTICLE BACKGROUND ─────────────────────────────────────────────────
let animFrame = null

function initBg() {
  const canvas = bgCanvas.value
  if (!canvas) return
  const ctx = canvas.getContext('2d')
  canvas.width = window.innerWidth
  canvas.height = window.innerHeight

  // Embers / particles
  const particles = Array.from({ length: 60 }, () => ({
    x: Math.random() * canvas.width,
    y: Math.random() * canvas.height,
    vx: (Math.random() - 0.5) * 0.4,
    vy: -Math.random() * 0.6 - 0.2,
    size: Math.random() * 2.5 + 0.5,
    alpha: Math.random() * 0.6 + 0.1,
    color: Math.random() > 0.5 ? '#ff6b00' : '#ff2200',
  }))

  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height)

    // Warm radial bg glow
    const grad = ctx.createRadialGradient(canvas.width / 2, canvas.height * 0.6, 0, canvas.width / 2, canvas.height * 0.6, canvas.width * 0.7)
    grad.addColorStop(0, 'rgba(80,20,0,0.35)')
    grad.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, canvas.width, canvas.height)

    // Draw embers
    for (const p of particles) {
      ctx.save()
      ctx.globalAlpha = p.alpha
      ctx.beginPath()
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2)
      ctx.fillStyle = p.color
      ctx.shadowBlur = 6
      ctx.shadowColor = p.color
      ctx.fill()
      ctx.restore()

      p.x += p.vx
      p.y += p.vy
      p.alpha -= 0.0015

      if (p.y < -10 || p.alpha <= 0) {
        p.x = Math.random() * canvas.width
        p.y = canvas.height + 10
        p.alpha = Math.random() * 0.5 + 0.2
        p.vy = -Math.random() * 0.6 - 0.2
      }
    }

    animFrame = requestAnimationFrame(draw)
  }
  draw()
}

onMounted(() => { initBg(); startWarmMusic() })
onBeforeUnmount(() => { if (animFrame) cancelAnimationFrame(animFrame); stopWarmMusic() })
</script>

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=Share+Tech+Mono&display=swap');

.wm-app {
  position: relative;
  width: 100vw; min-height: 100vh;
  background: #120500;
  font-family: 'Share Tech Mono', monospace;
  overflow: hidden;
  display: flex; align-items: center; justify-content: center;
}

.wm-bg-canvas {
  position: fixed; inset: 0;
  pointer-events: none; z-index: 0;
}

/* ── GAME SELECTOR ── */

.wm-gs-arrow.open { transform: rotate(90deg); }

.wm-gs-panel {
  position: fixed; top: 54px; left: 14px; z-index: 59;
  width: 260px;
  background: #1a0800; border: 1px solid #ff6b0033;
  box-shadow: 0 0 30px #ff6b0010;
}
.wm-gs-header {
  font-size: 0.65rem; color: #ff6b0066; letter-spacing: 3px;
  padding: 10px 14px 8px; border-bottom: 1px solid #ff6b0022;
}
.wm-gs-item {
  width: 100%; display: flex; align-items: center; gap: 10px;
  padding: 12px 14px; background: transparent; border: none;
  border-bottom: 1px solid #ff6b0011; cursor: pointer;
  transition: background 0.2s; text-align: left;
}
.wm-gs-item:hover { background: rgba(255,107,0,0.07); }
.wm-gs-active { background: rgba(255,107,0,0.05) !important; }
.wm-gs-icon { font-size: 1.1rem; color: #ff6b00; flex-shrink: 0; }
.wm-gs-info { flex: 1; display: flex; flex-direction: column; gap: 2px; }
.wm-gs-name { font-size: 0.78rem; color: #ff6b00; letter-spacing: 1px; }
.wm-gs-desc { font-size: 0.62rem; color: #ff6b0055; }
.wm-gs-badge {
  font-size: 0.55rem; padding: 2px 6px;
  border: 1px solid #ff6b0044; color: #ff6b0088; letter-spacing: 1px;
}

/* ── SCREEN ── */
.wm-screen {
  position: relative; z-index: 10;
  display: flex; flex-direction: column;
  align-items: center; justify-content: center;
  min-height: 100vh; padding: 80px 24px 40px;
  gap: 0;
}

/* ── LOGO ── */
.wm-logo-block {
  text-align: center; margin-bottom: 44px;
}
.wm-logo-pre {
  font-size: 0.7rem; color: #ff6b0055; letter-spacing: 4px; margin-bottom: 8px;
}
.wm-logo-wrap {
  font-size: clamp(3.5rem, 10vw, 6rem);
  font-weight: 900; letter-spacing: 6px; line-height: 1;
}
.wm-logo-neko {
  color: #ff6b00;
  text-shadow: 0 0 20px #ff6b00aa, 0 0 60px #ff6b0033;
}
.wm-logo-z {
  color: #ff2200;
  text-shadow: 0 0 20px #ff2200aa, 0 0 60px #ff220033;
}
.wm-logo-sub {
  font-size: clamp(1.2rem, 4vw, 2rem);
  letter-spacing: 10px; margin-top: 4px;
}
.wm-logo-word { color: #ff9944; text-shadow: 0 0 10px #ff994488; }
.wm-logo-mind { color: #ffcc44; text-shadow: 0 0 10px #ffcc4488; margin-left: 6px; }
.wm-logo-tag {
  font-size: 0.65rem; color: #ff6b0044; letter-spacing: 3px; margin-top: 10px;
}

/* ── MENU ITEMS ── */
.wm-menu-list {
  display: flex; flex-direction: column; gap: 12px;
  width: 100%; max-width: 480px;
}
.wm-menu-item {
  display: flex; align-items: center; gap: 16px;
  background: rgba(255,107,0,0.05);
  border: 1px solid #ff6b0033;
  padding: 18px 22px;
  cursor: pointer; width: 100%;
  transition: all 0.2s;
  clip-path: polygon(12px 0%, 100% 0%, calc(100% - 12px) 100%, 0% 100%);
  position: relative; overflow: hidden;
}
.wm-menu-item::before {
  content: '';
  position: absolute; inset: 0;
  background: linear-gradient(90deg, transparent, rgba(255,107,0,0.05), transparent);
  transform: translateX(-100%);
  transition: transform 0.4s;
}
.wm-menu-item:hover::before { transform: translateX(100%); }
.wm-menu-item:hover {
  background: rgba(255,107,0,0.12);
  border-color: #ff6b0077;
  box-shadow: 0 0 20px #ff6b0022;
}
.wm-item-icon { font-size: 1.4rem; color: #ff6b00; flex-shrink: 0; width: 28px; text-align: center; }
.wm-item-body { flex: 1; display: flex; flex-direction: column; gap: 4px; text-align: left; }
.wm-item-title { font-size: 1rem; color: #ff9944; letter-spacing: 2px; }
.wm-item-desc { font-size: 0.68rem; color: #ff6b0066; }
.wm-item-arrow { color: #ff6b0044; font-size: 0.8rem; }

/* ── FOOTER ── */
.wm-footer {
  margin-top: 36px; font-size: 0.6rem;
  color: #ff6b0033; letter-spacing: 3px;
}

/* ── SIDE PANEL ── */
.wm-side-panel {
  position: fixed; top: 0; left: 0; bottom: 0;
  width: min(340px, 92vw);
  background: #150800;
  border-right: 1px solid #ff6b0033;
  box-shadow: 4px 0 40px #ff6b0015;
  z-index: 200; overflow-y: auto;
}
.wm-panel-header {
  display: flex; align-items: center; justify-content: space-between;
  padding: 20px 20px 16px;
  border-bottom: 1px solid #ff6b0022;
}
.wm-panel-title { font-size: 0.85rem; color: #ff6b00; letter-spacing: 3px; }
.wm-panel-close {
  background: none; border: 1px solid #ff6b0033; color: #ff6b0077;
  width: 28px; height: 28px; cursor: pointer; font-size: 0.8rem;
  transition: all 0.2s;
}
.wm-panel-close:hover { border-color: #ff6b00; color: #ff6b00; }
.wm-panel-body { padding: 20px; }
.wm-section-label {
  font-size: 0.65rem; color: #ff6b0066; letter-spacing: 3px;
  margin-bottom: 12px;
}
.wm-btn-primary {
  width: 100%; padding: 14px;
  background: rgba(255,107,0,0.12);
  border: 1px solid #ff6b0066; color: #ff9944;
  font-family: 'Share Tech Mono', monospace;
  font-size: 0.85rem; letter-spacing: 2px;
  cursor: pointer; transition: all 0.2s;
  clip-path: polygon(8px 0%, 100% 0%, calc(100% - 8px) 100%, 0% 100%);
}
.wm-btn-primary:hover {
  background: rgba(255,107,0,0.22);
  border-color: #ff6b00; box-shadow: 0 0 20px #ff6b0033;
}
.wm-divider {
  text-align: center; color: #ff6b0033; font-size: 0.75rem;
  margin: 20px 0; letter-spacing: 2px;
}
.wm-code-input-wrap { display: flex; gap: 8px; }
.wm-code-input {
  flex: 1; background: #0d0400; border: 1px solid #ff6b0044;
  color: #ff9944; font-family: 'Share Tech Mono', monospace;
  font-size: 1rem; letter-spacing: 4px; padding: 10px 14px;
  text-align: center; text-transform: uppercase;
}
.wm-code-input::placeholder { color: #ff6b0033; letter-spacing: 2px; }
.wm-btn-join {
  background: rgba(255,107,0,0.15); border: 1px solid #ff6b0055;
  color: #ff6b00; font-family: 'Share Tech Mono', monospace;
  font-size: 0.8rem; padding: 10px 14px; cursor: pointer;
  transition: all 0.2s;
}
.wm-btn-join:hover:not(:disabled) { background: rgba(255,107,0,0.3); }
.wm-btn-join:disabled { opacity: 0.3; cursor: not-allowed; }
.wm-error { color: #ff2200; font-size: 0.75rem; margin-top: 10px; letter-spacing: 1px; }

/* ── CATEGORIES ── */
.wm-cats { display: flex; flex-direction: column; gap: 8px; }
.wm-cat-toggle { display: flex; align-items: center; gap: 10px; cursor: pointer; }
.wm-cat-toggle input { accent-color: #ff6b00; width: 16px; height: 16px; }
.wm-cat-label { font-size: 0.8rem; color: #ff9944cc; }

/* ── SLIDERS ── */
.wm-slider-row {
  display: flex; align-items: center; gap: 10px;
  font-size: 0.78rem; color: #ff9944aa; margin-bottom: 10px;
}
.wm-slider { flex: 1; accent-color: #ff6b00; }

/* ── BACKDROP ── */
.wm-backdrop {
  position: fixed; inset: 0; z-index: 190;
  background: rgba(0,0,0,0.5);
  backdrop-filter: blur(4px);
}

/* ── TRANSITIONS ── */
.wm-slide-left-enter-active, .wm-slide-left-leave-active { transition: transform 0.3s ease; }
.wm-slide-left-enter-from, .wm-slide-left-leave-to { transform: translateX(-100%); }

.wm-slide-sel-enter-active, .wm-slide-sel-leave-active { transition: opacity 0.2s, transform 0.2s; }
.wm-slide-sel-enter-from, .wm-slide-sel-leave-to { opacity: 0; transform: translateY(-8px); }

.wm-fade-enter-active, .wm-fade-leave-active { transition: opacity 0.3s; }
.wm-fade-enter-from, .wm-fade-leave-to { opacity: 0; }

/* ── PROFILE BUTTON ── */
.wm-profile-btn {
  position: fixed; top: 18px; right: 20px; z-index: 60;
  display: flex; align-items: center; gap: 8px;
  background: rgba(255,107,0,0.08); border: 1px solid #ff6b0044;
  color: #ff9944; font-family: 'Share Tech Mono', monospace;
  font-size: 0.75rem; padding: 6px 12px; cursor: pointer;
  clip-path: polygon(8px 0%, 100% 0%, calc(100% - 8px) 100%, 0% 100%);
  transition: all 0.2s;
}
.wm-profile-btn:hover { background: rgba(255,107,0,0.18); border-color: #ff6b0099; }
.wm-profile-icon { color: #ff6b00; }
.wm-profile-label { color: #ff9944; }
.wm-profile-dot {
  width: 6px; height: 6px; border-radius: 50%;
  background: #ff6b0033;
}
.wm-profile-dot.online { background: #44ff88; box-shadow: 0 0 6px #44ff88; }

.wm-top-right {
  position: fixed; top: 14px; right: 14px; z-index: 60;
  display: flex; align-items: center; gap: 8px;
}
.wm-icon-btn {
  width: 34px; height: 34px;
  background: rgba(255,107,0,0.08); border: 1px solid #ff6b0033;
  cursor: pointer; font-size: 1rem; display: flex; align-items: center; justify-content: center;
  transition: all 0.2s;
}
.wm-icon-btn:hover { background: rgba(255,107,0,0.2); border-color: #ff6b0077; }

/* ── AESTHETIC ── */
.wm-app::after {
  content: '';
  position: fixed; inset: 0;
  background: radial-gradient(ellipse at center, transparent 30%, rgba(0,0,0,0.65) 100%);
  pointer-events: none; z-index: 1;
}
.wm-logo-z {
  animation: wm-logo-pulse 3s ease-in-out infinite;
}
@keyframes wm-logo-pulse {
  0%, 100% { text-shadow: 0 0 20px #ff2200aa, 0 0 60px #ff220033; }
  50%       { text-shadow: 0 0 40px #ff2200ff, 0 0 100px #ff220066; }
}
.wm-menu-item {
  border-left: 3px solid transparent;
}
.wm-menu-item:hover {
  border-left-color: #ff6b00;
  box-shadow: 0 0 30px #ff6b000a, inset 0 0 20px #ff6b0005;
}
/* Ember glow under logo */
.wm-logo-block::after {
  content: '';
  display: block;
  width: 200px; height: 1px;
  background: linear-gradient(90deg, transparent, #ff6b0066, transparent);
  margin: 12px auto 0;
}
</style>
