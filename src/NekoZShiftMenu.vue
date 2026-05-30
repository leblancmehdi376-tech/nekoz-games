<template>
  <div class="sk-app">
    <canvas ref="bgCanvas" class="sk-bg-canvas"></canvas>
    <!-- Sakura petals overlay -->
    <div class="sk-petals-wrap" aria-hidden="true">
      <div v-for="p in petals" :key="p.id" class="sk-petal" :style="p.style">🌸</div>
    </div>

    <!-- Main screen -->
    <div class="sk-screen">

      <!-- LOGO -->
      <div class="sk-logo-block">
        <div class="sk-logo-pre">// SHIFT.SYSTEM: v1.0 //</div>
        <div class="sk-logo-wrap">
          <span class="sk-logo-neko">NEKO</span><span class="sk-logo-z">Z</span>
        </div>
        <div class="sk-logo-sub">
          <span class="sk-logo-shift">SHIFT</span>
        </div>
        <div class="sk-logo-jp">ネコズ・シフト</div>
        <div class="sk-logo-tag">🌸 PLUS GRAND · PLUS PETIT · DÉCIDE 🌸</div>
      </div>

      <!-- MENU -->
      <div class="sk-menu-list">

        <button class="sk-menu-item" @click="emit('start-solo', { mode: 'solo', rounds: 10, categories: selectedCats })">
          <span class="sk-item-icon">⛩</span>
          <div class="sk-item-body">
            <span class="sk-item-title">SOLO</span>
            <span class="sk-item-desc">10 questions · Score de vitesse · Streak</span>
          </div>
          <span class="sk-item-arrow">▶</span>
        </button>

        <button class="sk-menu-item" @click="currentView = 'options'">
          <span class="sk-item-icon">🌸</span>
          <div class="sk-item-body">
            <span class="sk-item-title">CATÉGORIES</span>
            <span class="sk-item-desc">Jeux · Anime · Scores · Ventes</span>
          </div>
          <span class="sk-item-arrow">▶</span>
        </button>

      </div>

      <!-- Category pills preview -->
      <div class="sk-cat-preview">
        <span
          v-for="cat in activeCatLabels"
          :key="cat"
          class="sk-cat-pill"
        >{{ cat }}</span>
      </div>

      <div class="sk-footer">🌸 NEKOZ SHIFT · v1.0 🌸</div>
    </div>

    <!-- OPTIONS PANEL -->
    <Transition name="sk-slide">
      <div v-if="currentView === 'options'" class="sk-side-panel">
        <div class="sk-panel-header">
          <span class="sk-panel-title">// CATÉGORIES</span>
          <button class="sk-panel-close" @click="currentView = 'menu'">✕</button>
        </div>
        <div class="sk-panel-body">
          <div class="sk-section-label">THÈMES DE COMPARAISON</div>
          <label v-for="cat in allCats" :key="cat.id" class="sk-cat-toggle">
            <input type="checkbox" v-model="selectedCats" :value="cat.id" />
            <span class="sk-cat-check" :class="{ checked: selectedCats.includes(cat.id) }">
              {{ selectedCats.includes(cat.id) ? '✓' : '' }}
            </span>
            <div class="sk-cat-info">
              <span class="sk-cat-name">{{ cat.icon }} {{ cat.label }}</span>
              <span class="sk-cat-sub">{{ cat.desc }}</span>
            </div>
          </label>

          <button class="sk-btn-primary" style="margin-top:24px" @click="currentView = 'menu'">
            ✓ VALIDER
          </button>
        </div>
      </div>
    </Transition>

    <Transition name="sk-fade">
      <div v-if="currentView !== 'menu'" class="sk-backdrop" @click="currentView = 'menu'"></div>
    </Transition>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'

const emit = defineEmits(['switch-game', 'show-profile', 'show-friends', 'start-solo'])

const bgCanvas    = ref(null)
const currentView = ref('menu')
const petals      = ref([])

const selectedCats = ref(['metacritic', 'episodes', 'mal_score', 'sales_M'])

const allCats = [
  { id: 'metacritic', icon: '🎮', label: 'Notes Metacritic',  desc: 'Comparez les scores de jeux vidéo' },
  { id: 'episodes',   icon: '📺', label: "Nombre d'épisodes", desc: 'Qui a le plus d\'épisodes ?' },
  { id: 'mal_score',  icon: '⭐', label: 'Notes MyAnimeList', desc: 'Les meilleures notes anime' },
  { id: 'sales_M',    icon: '💰', label: 'Ventes / Joueurs',   desc: 'Millions de copies vendues' },
]

const activeCatLabels = computed(() =>
  allCats.filter(c => selectedCats.value.includes(c.id)).map(c => `${c.icon} ${c.label}`)
)

let animFrame = null

// Sakura petals
function spawnPetals() {
  petals.value = Array.from({ length: 18 }, (_, i) => ({
    id: i,
    style: {
      left: Math.random() * 100 + 'vw',
      animationDuration: (4 + Math.random() * 6) + 's',
      animationDelay: -(Math.random() * 10) + 's',
      fontSize: (0.7 + Math.random() * 0.8) + 'rem',
      opacity: 0.3 + Math.random() * 0.5,
    }
  }))
}

function initBg() {
  const canvas = bgCanvas.value
  if (!canvas) return
  const ctx = canvas.getContext('2d')
  canvas.width = window.innerWidth
  canvas.height = window.innerHeight

  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    // Soft radial gradient — deep rose to black
    const g = ctx.createRadialGradient(canvas.width / 2, canvas.height * 0.35, 0, canvas.width / 2, canvas.height * 0.35, canvas.width * 0.7)
    g.addColorStop(0, 'rgba(80,10,40,0.4)')
    g.addColorStop(0.5, 'rgba(40,5,20,0.2)')
    g.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    animFrame = requestAnimationFrame(draw)
  }
  draw()
}

onMounted(() => { initBg(); spawnPetals() })
onBeforeUnmount(() => { if (animFrame) cancelAnimationFrame(animFrame) })
</script>

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=Share+Tech+Mono&display=swap');

.sk-app {
  position: relative; width: 100vw; min-height: 100vh;
  background: #0d0008;
  font-family: 'Share Tech Mono', monospace;
  overflow: hidden; color: #ffb7d5;
}
.sk-bg-canvas { position: fixed; inset: 0; pointer-events: none; z-index: 0; }

/* ── PETALS ── */
.sk-petals-wrap { position: fixed; inset: 0; pointer-events: none; z-index: 1; overflow: hidden; }
.sk-petal {
  position: absolute; top: -2rem;
  animation: petal-fall linear infinite;
  will-change: transform;
}
@keyframes petal-fall {
  0%   { transform: translateY(-2rem) rotate(0deg) translateX(0); opacity: 0; }
  10%  { opacity: 1; }
  90%  { opacity: 0.6; }
  100% { transform: translateY(105vh) rotate(360deg) translateX(40px); opacity: 0; }
}

/* ── SCREEN ── */
.sk-screen {
  position: relative; z-index: 10;
  display: flex; flex-direction: column;
  align-items: center; justify-content: center;
  min-height: 100vh; padding: 80px 24px 40px; gap: 0;
}

/* ── LOGO ── */
.sk-logo-block { text-align: center; margin-bottom: 44px; }
.sk-logo-pre { font-size: 0.62rem; color: #ff80b044; letter-spacing: 4px; margin-bottom: 8px; }
.sk-logo-wrap {
  font-size: clamp(3.5rem,10vw,6rem); font-weight: 900; letter-spacing: 6px; line-height: 1;
}
.sk-logo-neko {
  color: #ff80b0;
  text-shadow: 0 0 20px #ff80b0aa, 0 0 60px #ff80b033;
}
.sk-logo-z {
  color: #ff3080;
  text-shadow: 0 0 20px #ff3080aa, 0 0 60px #ff308033;
  animation: sk-logo-pulse 3s ease-in-out infinite;
}
@keyframes sk-logo-pulse {
  0%,100% { text-shadow: 0 0 20px #ff3080aa, 0 0 60px #ff308033; }
  50%      { text-shadow: 0 0 40px #ff3080ff, 0 0 100px #ff308066; }
}
.sk-logo-sub { font-size: clamp(1.4rem,4vw,2.2rem); letter-spacing: 14px; margin-top: 4px; }
.sk-logo-shift {
  color: #ffb7d5; text-shadow: 0 0 15px #ffb7d588;
  font-family: 'Share Tech Mono', monospace; letter-spacing: 10px;
}
.sk-logo-jp { font-size: 0.9rem; color: #ff80b055; letter-spacing: 6px; margin-top: 6px; }
.sk-logo-tag { font-size: 0.62rem; color: #ffb7d533; letter-spacing: 2px; margin-top: 10px; }

/* Separator under logo */
.sk-logo-block::after {
  content: '— 🌸 —';
  display: block; font-size: 0.65rem; color: #ff80b033;
  margin-top: 12px; letter-spacing: 8px;
}

/* ── MENU ITEMS ── */
.sk-menu-list { display: flex; flex-direction: column; gap: 12px; width: 100%; max-width: 460px; }
.sk-menu-item {
  display: flex; align-items: center; gap: 16px;
  background: rgba(255,128,176,0.05);
  border: 1px solid #ff80b022; border-left: 3px solid transparent;
  padding: 18px 22px; cursor: pointer; width: 100%;
  transition: all 0.2s; position: relative; overflow: hidden;
  clip-path: polygon(12px 0%,100% 0%,calc(100% - 12px) 100%,0% 100%);
}
.sk-menu-item::before {
  content: '';
  position: absolute; inset: 0;
  background: linear-gradient(90deg, transparent, rgba(255,128,176,0.04), transparent);
  transform: translateX(-100%); transition: transform 0.4s;
}
.sk-menu-item:hover::before { transform: translateX(100%); }
.sk-menu-item:hover {
  background: rgba(255,128,176,0.1); border-color: #ff80b055;
  border-left-color: #ff80b0;
  box-shadow: 0 0 20px #ff80b015;
}
.sk-item-icon { font-size: 1.4rem; flex-shrink: 0; width: 28px; text-align: center; }
.sk-item-body { flex: 1; display: flex; flex-direction: column; gap: 4px; text-align: left; }
.sk-item-title { font-size: 1rem; color: #ffb7d5; letter-spacing: 2px; }
.sk-item-desc  { font-size: 0.65rem; color: #ff80b055; }
.sk-item-arrow { color: #ff80b033; }

/* Cat preview */
.sk-cat-preview { display: flex; flex-wrap: wrap; gap: 6px; justify-content: center; margin-top: 16px; max-width: 460px; }
.sk-cat-pill {
  font-size: 0.58rem; color: #ffb7d566; letter-spacing: 1px;
  border: 1px solid #ff80b022; padding: 3px 8px;
}

.sk-footer { margin-top: 36px; font-size: 0.6rem; color: #ff80b022; letter-spacing: 3px; }

/* ── SIDE PANEL ── */
.sk-side-panel {
  position: fixed; top: 0; left: 0; bottom: 0;
  width: min(340px,92vw); background: #130008;
  border-right: 1px solid #ff80b022; z-index: 200; overflow-y: auto;
  box-shadow: 4px 0 40px #ff80b010;
}
.sk-panel-header {
  display: flex; align-items: center; justify-content: space-between;
  padding: 20px 20px 16px; border-bottom: 1px solid #ff80b015;
}
.sk-panel-title { font-size: 0.82rem; color: #ffb7d5; letter-spacing: 3px; }
.sk-panel-close {
  background: none; border: 1px solid #ff80b022; color: #ff80b055;
  width: 28px; height: 28px; cursor: pointer; font-size: 0.8rem; transition: all 0.2s;
}
.sk-panel-close:hover { border-color: #ff80b0; color: #ff80b0; }
.sk-panel-body { padding: 20px; }
.sk-section-label { font-size: 0.62rem; color: #ff80b055; letter-spacing: 3px; margin-bottom: 16px; }

/* Category toggles */
.sk-cat-toggle {
  display: flex; align-items: flex-start; gap: 12px;
  cursor: pointer; margin-bottom: 14px;
}
.sk-cat-toggle input { display: none; }
.sk-cat-check {
  width: 18px; height: 18px; border: 1px solid #ff80b044; flex-shrink: 0;
  display: flex; align-items: center; justify-content: center;
  font-size: 0.65rem; color: #ff80b0; transition: all 0.2s; margin-top: 2px;
}
.sk-cat-check.checked { background: rgba(255,128,176,0.15); border-color: #ff80b0; }
.sk-cat-info { display: flex; flex-direction: column; gap: 2px; }
.sk-cat-name { font-size: 0.78rem; color: #ffb7d5; letter-spacing: 1px; }
.sk-cat-sub  { font-size: 0.6rem; color: #ff80b044; }

.sk-btn-primary {
  width: 100%; padding: 13px;
  background: rgba(255,128,176,0.1); border: 1px solid #ff80b055;
  color: #ffb7d5; font-family: 'Share Tech Mono', monospace;
  font-size: 0.82rem; letter-spacing: 2px; cursor: pointer; transition: all 0.2s;
  clip-path: polygon(8px 0%,100% 0%,calc(100% - 8px) 100%,0% 100%);
}
.sk-btn-primary:hover { background: rgba(255,128,176,0.2); box-shadow: 0 0 20px #ff80b022; }

/* Backdrop */
.sk-backdrop { position: fixed; inset: 0; z-index: 190; background: rgba(0,0,0,0.5); backdrop-filter: blur(4px); }

/* Vignette */
.sk-app::after {
  content: ''; position: fixed; inset: 0;
  background: radial-gradient(ellipse at center, transparent 30%, rgba(0,0,0,0.65) 100%);
  pointer-events: none; z-index: 2;
}

/* Transitions */
.sk-slide-enter-active, .sk-slide-leave-active { transition: transform 0.3s ease; }
.sk-slide-enter-from, .sk-slide-leave-to { transform: translateX(-100%); }
.sk-fade-enter-active, .sk-fade-leave-active { transition: opacity 0.3s; }
.sk-fade-enter-from, .sk-fade-leave-to { opacity: 0; }
</style>
