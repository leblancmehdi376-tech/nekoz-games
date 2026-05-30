<template>
  <div class="menu-app">
    <canvas ref="bgCanvas" class="bg-canvas"></canvas>
    <div class="scanlines"></div>

    <!-- ── SETTINGS BUTTON top-right ── -->
    <!-- ══════════════════════════════════════════
         MAIN MENU
    ══════════════════════════════════════════ -->
    <Transition name="page">
      <div v-if="currentView === 'menu'" class="menu-screen">

        <!-- LOGO -->
        <div class="logo-block">
          <div class="logo-pre">// SYSTEM_BOOT: v1.0.0 //</div>
          <div class="logo-wrap">
            <span class="logo-neko">NEKO</span><span class="logo-z">Z</span>
          </div>
          <div class="logo-sub">
            <span class="logo-cross">CROSS</span><span class="logo-play">PLAY</span>
          </div>
          <div class="logo-tagline">⬡ DECRYPT THE GRID · FIND THE SECRET ⬡</div>
        </div>

        <!-- MAIN BUTTONS -->
        <nav class="main-nav">

          <!-- SOLO -->
          <button class="menu-btn btn-solo" @click="startSolo">
            <span class="btn-icon">▶</span>
            <div class="btn-content">
              <span class="btn-title">SOLO</span>
              <span class="btn-sub">Langue · Mots croisés · Tabata Mode</span>
            </div>
            <span class="btn-arrow">→</span>
            <div class="btn-glow glow-solo"></div>
          </button>

          <!-- MULTIJOUEUR -->
          <button class="menu-btn btn-multi" @click="startMulti">
            <span class="btn-icon">⚡</span>
            <div class="btn-content">
              <span class="btn-title">MULTIJOUEUR</span>
              <span class="btn-sub">Lobbies en ligne · 2-4 joueurs · Temps réel</span>
            </div>
            <span class="btn-arrow">→</span>
            <div class="btn-glow glow-multi"></div>
          </button>

          <!-- OPTIONS -->
          <button class="menu-btn btn-options" @click="showSettings = true">
            <span class="btn-icon">⚙</span>
            <div class="btn-content">
              <span class="btn-title">OPTIONS</span>
              <span class="btn-sub">Langue · Thème · Difficulté · Son</span>
            </div>
            <span class="btn-arrow">→</span>
            <div class="btn-glow glow-options"></div>
          </button>

        </nav>

      </div>
    </Transition>

    <!-- ══════════════════════════════════════════
         ACCOUNT PANEL
    ══════════════════════════════════════════ -->
    <Transition name="slide-left">
      <div v-if="showAccount" class="side-panel account-panel">
        <div class="panel-header">
          <span class="panel-title">// ACCOUNT</span>
          <button class="panel-close" @click="showAccount = false">✕</button>
        </div>

        <div v-if="!isLoggedIn" class="panel-body">
          <NekoZAuth :show="true" @success="showAccount = false" @close="showAccount = false" />
        </div>

        <div v-else class="panel-body">
          <!-- Avatar + pseudo -->
          <div class="account-identity">
            <div class="acc-avatar" v-html="currentAvatarSvg" @click="showAvatarPicker = true"></div>
            <div class="acc-info">
              <div class="acc-pseudo">{{ userStore.profile?.pseudo }}</div>
              <div class="acc-email">{{ userStore.user?.email }}</div>
              <div class="acc-rank">
                <span>{{ rankInfo?.icon }}</span>
                <span>{{ rankInfo?.id?.toUpperCase().replace('_',' ') }}</span>
                <span class="acc-elo">{{ userStore.profile?.elo || 0 }} ELO</span>
              </div>
            </div>
          </div>

          <!-- Stats -->
          <div class="acc-stats">
            <div class="acc-stat">
              <span class="acc-stat-val">{{ userStore.profile?.gamesPlayed || 0 }}</span>
              <span class="acc-stat-label">PARTIES</span>
            </div>
            <div class="acc-stat">
              <span class="acc-stat-val">{{ formatSec(userStore.profile?.bestTime) }}</span>
              <span class="acc-stat-label">MEILLEUR TEMPS</span>
            </div>
            <div class="acc-stat">
              <span class="acc-stat-val">{{ userStore.profile?.bestWpm || '—' }}</span>
              <span class="acc-stat-label">MEILLEUR WPM</span>
            </div>
            <div class="acc-stat">
              <span class="acc-stat-val">{{ userStore.profile?.elo || 0 }}</span>
              <span class="acc-stat-label">ELO</span>
            </div>
          </div>

          <!-- History -->
          <NekoZHistoryPanel :entries="userStore.profile?.history" :max-items="6" />

          <!-- Patron section -->
          <div class="patron-section" :class="{ active: isPatreon }">
            <template v-if="isPatreon">
              <div class="patron-active-badge">⭐ PATRON ACTIF ⭐</div>
              <div class="patron-perks">
                <div class="patron-perk">✅ 6 avatars exclusifs débloqués</div>
                <div class="patron-perk">✅ Thèmes GOLD &amp; VIOLET</div>
                <div class="patron-perk">✅ Badge ⭐ PATRON visible en jeu</div>
              </div>
            </template>
            <template v-else>
              <div class="patron-cta-title">⭐ SOUTENIR LE JEU</div>
              <div class="patron-cta-sub">Débloque 6 avatars exclusifs, 2 thèmes et un badge spécial</div>
              <a class="patron-cta-btn" href="https://www.patreon.com" target="_blank" rel="noopener">
                ❤ DEVENIR PATRON
              </a>
            </template>
          </div>

          <button class="panel-btn logout-btn" @click="doLogout">
            ◀ SE DÉCONNECTER
          </button>
        </div>
      </div>
    </Transition>

    <!-- ══════════════════════════════════════════
         SETTINGS PANEL
    ══════════════════════════════════════════ -->
    <Transition name="slide-right">
      <div v-if="showSettings" class="side-panel settings-panel">
        <div class="panel-header">
          <span class="panel-title">// OPTIONS</span>
          <button class="panel-close" @click="showSettings = false">✕</button>
        </div>

        <!-- LANGUE -->
        <div class="setting-section">
          <div class="setting-label">LANGUE</div>
          <div class="setting-options">
            <button
              v-for="lang in languages" :key="lang.code"
              class="opt-btn"
              :class="{ active: settings.lang === lang.code }"
              @click="settings.lang = lang.code"
            >{{ lang.flag }} {{ lang.name }}</button>
          </div>
        </div>

        <!-- DIFFICULTÉ -->
        <div class="setting-section">
          <div class="setting-label">DIFFICULTÉ</div>
          <div class="setting-options">
            <button v-for="d in difficulties" :key="d.val"
              class="opt-btn"
              :class="{ active: settings.difficulty === d.val }"
              @click="settings.difficulty = d.val"
            >{{ d.label }}</button>
          </div>
          <div class="setting-hint">{{ difficultyHint }}</div>
        </div>

        <!-- THÈME -->
        <div class="setting-section">
          <div class="setting-label">THÈME VISUEL</div>
          <div class="setting-options">
            <button v-for="t in themes" :key="t.val"
              class="opt-btn"
              :class="{ active: settings.theme === t.val }"
              @click="settings.theme = t.val"
            >{{ t.label }}</button>
          </div>
        </div>

        <!-- SON -->
        <div class="setting-section">
          <div class="setting-label">SON & MUSIQUE</div>
          <div class="toggle-row">
            <span>Effets sonores</span>
            <button class="toggle-btn" :class="{ on: settings.sfx }" @click="settings.sfx = !settings.sfx; if(settings.sfx) playSfx('key', true)">
              <span class="toggle-knob"></span>
            </button>
          </div>
          <div v-if="settings.sfx" class="slider-row">
            <span class="slider-label">🔊 Volume effets</span>
            <input type="range" min="0" max="1" step="0.05" :value="sfxVol" @input="onSfxVol" class="vol-slider"/>
            <span class="slider-val">{{ Math.round(sfxVol * 100) }}%</span>
          </div>
          <div class="toggle-row">
            <span>Musique ambiante</span>
            <button class="toggle-btn" :class="{ on: settings.music }" @click="settings.music = !settings.music; if(settings.music) startMusic(true); else stopMusic()">
              <span class="toggle-knob"></span>
            </button>
          </div>
          <div v-if="settings.music" class="slider-row">
            <span class="slider-label">🎵 Volume musique</span>
            <input type="range" min="0" max="1" step="0.05" :value="musicVol" @input="onMusicVol" class="vol-slider"/>
            <span class="slider-val">{{ Math.round(musicVol * 100) }}%</span>
          </div>
        </div>

        <!-- CATÉGORIE DE MOTS -->
        <div class="setting-section">
          <div class="setting-label">CATÉGORIE DE MOTS</div>
          <div class="setting-options flex-wrap">
            <button v-for="c in wordCategories" :key="c.val"
              class="opt-btn"
              :class="{ active: settings.categories.includes(c.val) }"
              @click="toggleCategory(c.val)"
            >{{ c.label }}</button>
          </div>
          <div class="setting-hint">Mélangez les catégories pour plus de variété</div>
        </div>

        <button class="panel-btn save-btn" @click="saveSettings">⬡ SAUVEGARDER</button>
      </div>
    </Transition>

    <!-- AVATAR PICKER MODAL -->
    <Transition name="fade">
      <div v-if="showAvatarPicker" class="avatar-modal-bg" @click.self="showAvatarPicker = false">
        <div class="avatar-modal">
          <div class="avatar-modal-header">
            <span class="panel-title">// CHOISIR UN AVATAR</span>
            <button class="panel-close" @click="showAvatarPicker = false">✕</button>
          </div>
          <div class="avatar-grid">
            <div
              v-for="av in AVATARS" :key="av.id"
              class="avatar-option"
              :class="{ selected: currentAvatarId === av.id }"
              @click="pickAvatar(av.id)"
            >
              <img :src="avatarSvgToDataUri(av.svg)" class="avatar-opt-img" :alt="av.label"/>
              <div class="avatar-opt-label">{{ av.label }}</div>
            </div>
          </div>
          <div v-if="savingAvatar" class="avatar-saving">⟳ SAUVEGARDE...</div>
        </div>
      </div>
    </Transition>

    <!-- Backdrop for panels -->
    <div v-if="showAccount || showSettings" class="panel-backdrop"
      @click="showAccount = false; showSettings = false">
    </div>

    <!-- AUTH MODAL -->
    <NekoZAuth :show="showAuth" @close="showAuth = false" @success="showAccount = true" />

    <!-- LEADERBOARD MODAL -->
    </div>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount, watch } from 'vue'
import NekoZAuth from './NekoZAuth.vue'
import NekoZHistoryPanel from './NekoZHistoryPanel.vue'
import { userStore, logout, updateAvatar, setPatreonStatus } from './userStore.js'
import { playSfx, startMusic, stopMusic, setVolume, setMusicVolume, getVolume, getMusicVolume } from './audioEngine.js'
import { AVATARS, PATRON_AVATARS, avatarSvgToDataUri, getAvatarById, getAllAvatars } from './avatars.js'
import { getRank, getNextRank, getRankProgress, fmtElo, RANKS } from './eloSystem.js'

const props_menu = defineProps({
  openAccount: { type: Boolean, default: false }
})
const emit = defineEmits(['start-game', 'start-multi', 'switch-game', 'account-opened'])

// ── REFS ──────────────────────────────────────────────────────
const bgCanvas = ref(null)
const currentView = ref('menu')
const showAccount = ref(false)
const showSettings = ref(false)
const showAuth = ref(false)
const showAvatarPicker = ref(false)
const savingAvatar = ref(false)
const sfxVol = ref(getVolume())
const musicVol = ref(getMusicVolume())

const currentAvatarId = computed(() => userStore.profile?.avatarId || 'cyber_cat')
const currentAvatarSvg = computed(() => { const av = getAvatarById(currentAvatarId.value); return avatarSvgToDataUri(av.sv || av.svg) })
const wordCount = ref(565)

// Auth state from store
const isLoggedIn = computed(() => !!userStore.user)
const accountName = computed(() => userStore.profile?.pseudo || userStore.user?.displayName || 'INVITÉ')
const isPatreon = computed(() => userStore.profile?.isPatreon || false)
const availableAvatars = computed(() => getAllAvatars(isPatreon.value))
const playerElo = computed(() => userStore.profile?.elo || 0)
const playerRank = computed(() => getRank(playerElo.value))
const playerNextRank = computed(() => getNextRank(playerElo.value))
const playerRankProgress = computed(() => getRankProgress(playerElo.value))

const bestTime = computed(() => {
  const t = userStore.profile?.bestTime
  if (t === null || t === undefined) return '—'
  const m = Math.floor(t / 60).toString().padStart(2, '0')
  const s = (t % 60).toString().padStart(2, '0')
  return m + ':' + s
})
const gamesPlayed = computed(() => userStore.profile?.gamesPlayed ?? 0)
const history = computed(() => userStore.profile?.history || [])

let animFrame = null
let matrixInterval = null

// ── SETTINGS ─────────────────────────────────────────────────
const settings = ref({
  lang: 'fr',
  difficulty: 'normal',
  theme: 'cyber',
  sfx: true,
  music: false,
  categories: ['gaming', 'geek', 'console', 'games', 'pokemon'],
})

const languages = [
  { code: 'fr', flag: '🇫🇷', name: 'Français' },
  { code: 'en', flag: '🇬🇧', name: 'English' },
  { code: 'jp', flag: '🇯🇵', name: '日本語' },
]

const difficulties = [
  { val: 'easy',   label: '▷ FACILE' },
  { val: 'normal', label: '▶ NORMAL' },
  { val: 'hard',   label: '▶▶ DIFFICILE' },
  { val: 'hell',   label: '⚡ ENFER' },
]

const themes = [
  { val: 'cyber',  label: '⬡ CYBER' },
  { val: 'neon',   label: '◈ NÉON' },
  { val: 'gold',         label: '⭐ GOLD',   patron: true },
  { val: 'neon_purple',  label: '⚡ VIOLET', patron: true },
  { val: 'blood',  label: '✦ SANG' },
  { val: 'ghost',  label: '◻ GHOST' },
]

const wordCategories = [
  { val: 'gaming',  label: '🎮 GAMING' },
  { val: 'geek',    label: '🎌 GEEK' },
  { val: 'console', label: '🕹️ CONSOLES' },
  { val: 'games',   label: '🏆 JEUX' },
  { val: 'pokemon', label: '⚡ POKÉMON' },
]

const difficultyHint = computed(() => ({
  easy:   '⏱ Timer 45min · Mots courts · Indices détaillés',
  normal: '⏱ Timer 30min · Mix de mots · Indices standards',
  hard:   '⏱ Timer 20min · Mots longs · Indices vagues',
  hell:   '⏱ Timer 10min · Mots rares · Pas d\'indices',
}[settings.value.difficulty]))

function toggleCategory(val) {
  const idx = settings.value.categories.indexOf(val)
  if (idx >= 0) {
    if (settings.value.categories.length > 1)
      settings.value.categories.splice(idx, 1)
  } else {
    settings.value.categories.push(val)
  }
}

async function pickAvatar(id) {
  if (!userStore.user) return
  savingAvatar.value = true
  await updateAvatar(id)
  savingAvatar.value = false
  showAvatarPicker.value = false
  playSfx('join', settings.value.sfx)
}

function onSfxVol(e) {
  sfxVol.value = parseFloat(e.target.value)
  setVolume(sfxVol.value)
}
function onMusicVol(e) {
  musicVol.value = parseFloat(e.target.value)
  setMusicVolume(musicVol.value)
  if (musicVol.value > 0 && settings.value.music) startMusic(true)
}

function saveSettings() {
  localStorage.setItem('nekoz-settings', JSON.stringify(settings.value))
  applyTheme(settings.value.theme)
  // Apply music setting immediately
  if (settings.value.music) startMusic(true)
  else stopMusic()
  showSettings.value = false
}

function applyTheme(theme) {
  const themes = {
    cyber: { '--accent': '#00f2ff', '--accent2': '#ffd700', '--bg': '#000814', '--success': '#00ffaa', '--danger': '#ff0055' },
    neon:  { '--accent': '#ff00ff', '--accent2': '#00ff88', '--bg': '#0a000a', '--success': '#00ff88', '--danger': '#ff00aa' },
    blood: { '--accent': '#ff2222', '--accent2': '#ff8800', '--bg': '#0a0000', '--success': '#ff6600', '--danger': '#ff0000' },
    ghost: { '--accent': '#cccccc', '--accent2': '#ffffff', '--bg': '#050508', '--success': '#aaaaaa', '--danger': '#ffffff' },
  }
  const vars = themes[theme] || themes.cyber
  const root = document.documentElement
  Object.entries(vars).forEach(([k, v]) => root.style.setProperty(k, v))
}

function loadSettings() {
  try {
    const saved = localStorage.getItem('nekoz-settings')
    if (saved) {
      const parsed = JSON.parse(saved)
      settings.value = { ...settings.value, ...parsed }
      applyTheme(settings.value.theme)
    }
  } catch {}
}

function startMulti() {
  emit('start-multi', { ...settings.value })
}

function startSolo() {
  emit('start-game', { ...settings.value })
}

async function doLogout() {
  await logout()
  showAccount.value = false
}

function formatSec(s) {
  const m = Math.floor(s / 60).toString().padStart(2, '0')
  const sec = (s % 60).toString().padStart(2, '0')
  return m + ':' + sec
}

// ── MATRIX BACKGROUND ─────────────────────────────────────────
function initBg() {
  const canvas = bgCanvas.value
  if (!canvas) return
  const ctx = canvas.getContext('2d')
  canvas.width = window.innerWidth
  canvas.height = window.innerHeight

  const cols = Math.floor(canvas.width / 22)
  const drops = Array.from({ length: cols }, () => Math.random() * -100)
  const chars = 'アイウエオカキクケコサシスセソタチツテトナニヌネ0123456789ABCDEF<>[]{}|/\\=+-*#@!'

  function draw() {
    ctx.fillStyle = 'rgba(0,8,20,0.055)'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    drops.forEach((y, i) => {
      const bright = Math.random() > 0.97
      ctx.fillStyle = bright ? 'rgba(255,220,0,0.25)' : 'rgba(0,242,255,0.06)'
      ctx.font = `${bright ? 15 : 13}px monospace`
      ctx.fillText(chars[Math.floor(Math.random() * chars.length)], i * 22, y * 22)
      if (y * 22 > canvas.height && Math.random() > 0.97) drops[i] = 0
      drops[i] += 0.5
    })
  }

  matrixInterval = setInterval(draw, 50)
}

watch(() => props_menu.openAccount, (v) => {
  if (v) {
    showAccount.value = true
    emit('account-opened')
  }
})

onMounted(() => {
  loadSettings()
  initBg()
  window.addEventListener('resize', () => {
    if (bgCanvas.value) {
      bgCanvas.value.width = window.innerWidth
      bgCanvas.value.height = window.innerHeight
    }
  })
  if (settings.value.music) startMusic(true)
})

onBeforeUnmount(() => {
  clearInterval(matrixInterval)
  cancelAnimationFrame(animFrame)
})
</script>

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=Orbitron:wght@400;700;900&family=Share+Tech+Mono&family=Rajdhani:wght@300;500;700&display=swap');

* { box-sizing: border-box; margin: 0; padding: 0; }

.menu-app {
  position: relative;
  width: 100vw; min-height: 100vh;
  background: #000814;
  font-family: 'Share Tech Mono', monospace;
  overflow: visible;
  display: flex; align-items: center; justify-content: center;
  user-select: none;
}

.bg-canvas {
  position: fixed; inset: 0;
  pointer-events: none; z-index: 0;
}
.scanlines {
  position: fixed; inset: 0; pointer-events: none; z-index: 1;
  background: repeating-linear-gradient(0deg, transparent, transparent 2px,
    rgba(0,242,255,0.012) 2px, rgba(0,242,255,0.012) 4px);
}

/* ── ACCOUNT BTN ── */

.account-btn:hover { border-color: #00f2ff; box-shadow: 0 0 12px rgba(0,242,255,0.2); }
.account-icon { font-size: 14px; color: #ffd700; }
.account-label { color: rgba(0,242,255,0.7); }
.account-status {
  width: 6px; height: 6px; border-radius: 50%;
  background: rgba(0,242,255,0.2); border: 1px solid rgba(0,242,255,0.3);
}
.account-status.online { background: #00ffaa; box-shadow: 0 0 6px #00ffaa; }

/* ── SETTINGS BTN ── */

.settings-btn:hover {
  border-color: #00f2ff; box-shadow: 0 0 12px rgba(0,242,255,0.2);
  transform: rotate(60deg);
}

/* ── MENU SCREEN ── */
.menu-screen {
  position: relative; z-index: 10;
  display: flex; flex-direction: column;
  align-items: center; justify-content: center;
  min-height: 100vh; padding: 80px 24px 40px;
  gap: 0;
}

/* ── LOGO ── */
.logo-block {
  text-align: center; margin-bottom: 52px;
}

.logo-pre {
  font-size: 10px; color: rgba(0,242,255,0.3);
  letter-spacing: 4px; margin-bottom: 16px;
  animation: flicker 4s infinite;
}
@keyframes flicker {
  0%,96%,100% { opacity: 1; }
  97% { opacity: 0.3; }
  98% { opacity: 0.9; }
  99% { opacity: 0.2; }
}

.logo-wrap {
  display: flex; align-items: baseline; justify-content: center;
  gap: 0; line-height: 1;
}

.logo-neko {
  font-family: 'Orbitron', sans-serif;
  font-size: clamp(52px, 10vw, 96px);
  font-weight: 900;
  color: #ffd700;
  text-shadow:
    0 0 20px rgba(255,215,0,0.8),
    0 0 60px rgba(255,215,0,0.4),
    0 0 100px rgba(255,180,0,0.2);
  letter-spacing: -2px;
  animation: logo-pulse 3s ease-in-out infinite;
}
@keyframes logo-pulse {
  0%,100% { text-shadow: 0 0 20px rgba(255,215,0,0.8), 0 0 60px rgba(255,215,0,0.4); }
  50%      { text-shadow: 0 0 30px rgba(255,215,0,1),   0 0 80px rgba(255,215,0,0.6), 0 0 120px rgba(255,180,0,0.3); }
}

.logo-z {
  font-family: 'Orbitron', sans-serif;
  font-size: clamp(52px, 10vw, 96px);
  font-weight: 900;
  color: #00f2ff;
  text-shadow:
    0 0 20px rgba(0,242,255,0.9),
    0 0 60px rgba(0,242,255,0.5),
    0 0 100px rgba(0,242,255,0.2);
  letter-spacing: -2px;
  animation: logo-pulse-cyan 3s ease-in-out infinite;
  animation-delay: 0.3s;
}
@keyframes logo-pulse-cyan {
  0%,100% { text-shadow: 0 0 20px rgba(0,242,255,0.9), 0 0 60px rgba(0,242,255,0.5); }
  50%      { text-shadow: 0 0 30px rgba(0,242,255,1), 0 0 80px rgba(0,242,255,0.7), 0 0 120px rgba(0,242,255,0.3); }
}

.logo-sub {
  font-family: 'Orbitron', sans-serif;
  font-size: clamp(18px, 3.5vw, 32px);
  font-weight: 700;
  letter-spacing: clamp(8px, 2vw, 18px);
  margin-top: 4px;
}
.logo-beta {
  font-family: 'Share Tech Mono', monospace;
  font-size: clamp(9px, 1.8vw, 12px);
  color: #ff4466;
  letter-spacing: 3px;
  border: 1px solid rgba(255,68,102,0.5);
  padding: 2px 7px;
  margin-left: 10px;
  vertical-align: middle;
  position: relative;
  top: -4px;
}
.logo-cross { color: #ffd700; opacity: 0.9; }
.logo-play  { color: #00f2ff; opacity: 0.9; }

.logo-tagline {
  margin-top: 14px;
  font-size: 11px; color: rgba(0,242,255,0.4);
  letter-spacing: 3px; text-transform: uppercase;
}

/* ── MAIN NAV ── */
.main-nav {
  display: flex; flex-direction: column; gap: 14px;
  width: 100%; max-width: 480px;
}

.menu-btn {
  position: relative; overflow: hidden;
  display: flex; align-items: center; gap: 16px;
  width: 100%; padding: 18px 22px;
  background: rgba(0,8,20,0.7);
  border: 1px solid rgba(0,242,255,0.2);
  cursor: pointer; text-align: left;
  transition: all 0.25s ease;
  backdrop-filter: blur(6px);
}
.menu-btn:not(.locked):hover, .btn-multi:hover {
  border-color: rgba(0,242,255,0.7);
  transform: translateX(6px);
}
.menu-btn:not(.locked):hover .btn-glow { opacity: 1; }
.menu-btn:not(.locked):hover .btn-arrow { transform: translateX(4px); color: #00f2ff; }

.btn-icon {
  font-size: 20px; flex-shrink: 0; width: 28px; text-align: center;
}
.btn-content { flex: 1; display: flex; flex-direction: column; gap: 3px; }
.btn-title {
  font-family: 'Orbitron', sans-serif; font-size: 16px; font-weight: 700;
  color: #00f2ff; letter-spacing: 3px;
  display: flex; align-items: center; gap: 10px;
}
.btn-desc { font-size: 11px; color: rgba(0,242,255,0.45); letter-spacing: 1px; }
.btn-arrow { color: rgba(0,242,255,0.4); font-size: 18px; transition: all 0.2s; flex-shrink: 0; }
.muted { opacity: 0.2; }

/* Glow layer */
.btn-glow {
  position: absolute; inset: 0; opacity: 0; transition: opacity 0.25s;
  background: linear-gradient(90deg, rgba(0,242,255,0.06), transparent);
  pointer-events: none;
}
.glow-locked { background: linear-gradient(90deg, rgba(100,100,100,0.04), transparent); }
.glow-options { background: linear-gradient(90deg, rgba(255,215,0,0.06), transparent); }

/* SOLO specific */
.btn-solo { border-color: rgba(0,242,255,0.3); }
.btn-solo .btn-icon { color: #00ffaa; }
.btn-solo .btn-title { color: #00f2ff; }
.btn-solo:hover { border-color: #00f2ff; box-shadow: 0 0 20px rgba(0,242,255,0.15), inset 0 0 20px rgba(0,242,255,0.04); }

/* MULTI specific */
.btn-multi { border-color: rgba(255,215,0,0.4) !important; cursor: pointer !important; }
.btn-multi .btn-icon { color: #ffd700 !important; }
.btn-multi .btn-title { color: rgba(255,215,0,0.9) !important; }
.btn-multi .btn-desc { color: rgba(255,215,0,0.5) !important; }
.btn-multi:hover { box-shadow: 0 0 30px rgba(255,215,0,0.2) !important; border-color: #ffd700 !important; }
.btn-multi .btn-glow { background: radial-gradient(ellipse at center, rgba(255,215,0,0.12) 0%, transparent 70%) !important; }
.coming-soon { color: rgba(255,100,100,0.35) !important; letter-spacing: 3px; font-size: 10px !important; }

/* OPTIONS specific */
.btn-options { border-color: rgba(255,215,0,0.2); }
.btn-options .btn-icon { color: #ffd700; }
.btn-options .btn-title { color: #ffd700; }
.btn-options .btn-desc { color: rgba(255,215,0,0.4); }
.btn-options:hover { border-color: rgba(255,215,0,0.7); box-shadow: 0 0 20px rgba(255,215,0,0.12); }
.btn-options:hover .btn-arrow { color: #ffd700; }

/* ── FOOTER ── */
.menu-footer {
  margin-top: 40px; display: flex; gap: 12px; align-items: center;
  font-size: 10px; color: rgba(0,242,255,0.2); letter-spacing: 2px;
}
.footer-sep { opacity: 0.3; }

/* ══════════════════════════
   SIDE PANELS
══════════════════════════ */
.side-panel {
  position: fixed; top: 0; bottom: 0; z-index: 200;
  width: 320px; max-width: 90vw;
  background: rgba(0,6,16,0.97);
  border: 1px solid rgba(0,242,255,0.2);
  padding: 0; overflow-y: auto;
  backdrop-filter: blur(20px);
  display: flex; flex-direction: column;
}
.account-panel { left: 0; border-left: none; border-color: rgba(255,215,0,0.2); }
.settings-panel { right: 0; border-right: none; }

.panel-backdrop {
  position: fixed; inset: 0; z-index: 190;
  background: rgba(0,0,0,0.5); backdrop-filter: blur(2px);
}

.panel-header {
  display: flex; align-items: center; justify-content: space-between;
  padding: 20px 20px 16px;
  border-bottom: 1px solid rgba(0,242,255,0.15);
  flex-shrink: 0;
}
.panel-title {
  font-family: 'Orbitron', sans-serif; font-size: 13px; font-weight: 700;
  color: #00f2ff; letter-spacing: 3px;
}
.account-panel .panel-title { color: #ffd700; }
.panel-close {
  background: transparent; border: 1px solid rgba(0,242,255,0.2);
  color: rgba(0,242,255,0.6); width: 28px; height: 28px; cursor: pointer;
  font-size: 12px; transition: all 0.2s;
}
.panel-close:hover { border-color: #ff0055; color: #ff0055; }

/* ACCOUNT GUEST */
.account-guest {
  display: flex; flex-direction: column; align-items: center;
  padding: 28px 20px; gap: 14px;
}
.guest-avatar { width: 60px; height: 60px; font-size: 28px; display: flex; align-items: center; justify-content: center; border: 2px solid rgba(0,242,255,0.2); margin: 0 auto 8px; }
.guest-avatar-DISABLED {
  width: 72px; height: 72px; border-radius: 50%;
  border: 2px dashed rgba(255,215,0,0.3);
  display: flex; align-items: center; justify-content: center;
  font-family: 'Orbitron', sans-serif; font-size: 28px; color: rgba(255,215,0,0.3);
}
.guest-label {
  font-family: 'Orbitron', sans-serif; font-size: 13px; font-weight: 700;
  color: rgba(255,215,0,0.5); letter-spacing: 3px;
}
.guest-hint {
  font-size: 11px; color: rgba(0,242,255,0.4); text-align: center;
  line-height: 1.6; letter-spacing: 0.5px;
}
.account-note {
  font-size: 10px; color: rgba(0,242,255,0.2); letter-spacing: 2px; margin-top: 6px;
}

/* ACCOUNT INFO (logged in) */
.account-info {
  display: flex; flex-direction: column; align-items: center;
  padding: 20px 16px 8px; gap: 6px; overflow-y: auto; flex: 1;
}
.account-avatar-wrap {
  position: relative; cursor: pointer; flex-shrink: 0;
  width: 72px; height: 72px;
  border: 2px solid rgba(255,215,0,0.3); border-radius: 4px;
  margin-bottom: 4px; transition: border-color 0.2s;
  display: flex; align-items: center; justify-content: center;
}
.account-avatar-wrap:hover { border-color: rgba(255,215,0,0.7); }
.account-avatar-img { width: 64px; height: 64px; image-rendering: pixelated; }
.avatar-edit-hint {
  position: absolute; bottom: -8px; right: -8px;
  background: rgba(255,215,0,0.15); border: 1px solid rgba(255,215,0,0.4);
  color: #ffd700; font-size: 11px; width: 20px; height: 20px;
  display: flex; align-items: center; justify-content: center; border-radius: 2px;
}
.account-username {
  font-family: 'Orbitron', sans-serif; font-size: 13px; font-weight: 700;
  color: #ffd700; letter-spacing: 2px; margin-top: 4px;
}
.account-email {
  font-size: 10px; color: rgba(0,242,255,0.35); letter-spacing: 0.5px;
  margin-bottom: 8px; word-break: break-all; text-align: center;
}
.account-stats {
  width: 100%; border: 1px solid rgba(0,242,255,0.08);
  padding: 10px 12px; margin-bottom: 8px;
}
.stat-row {
  display: flex; justify-content: space-between; align-items: center;
  font-size: 10px; color: rgba(0,242,255,0.4); letter-spacing: 1px;
  padding: 4px 0; border-bottom: 1px solid rgba(0,242,255,0.05);
}
.stat-row:last-child { border-bottom: none; }
.stat-val { color: #00ffaa; font-weight: bold; font-size: 11px; }

/* AVATAR PICKER MODAL */
.avatar-modal-bg {
  position: fixed; inset: 0; z-index: 500;
  background: rgba(0,0,0,0.75); backdrop-filter: blur(4px);
  display: flex; align-items: center; justify-content: center;
}
.avatar-modal {
  background: #000d1a; border: 1px solid rgba(255,215,0,0.3);
  width: 340px; max-width: 94vw; max-height: 85vh;
  display: flex; flex-direction: column;
  box-shadow: 0 0 40px rgba(255,215,0,0.1);
}
.avatar-modal-header {
  display: flex; align-items: center; justify-content: space-between;
  padding: 14px 16px; border-bottom: 1px solid rgba(255,215,0,0.15);
  flex-shrink: 0;
}
.avatar-grid {
  display: grid; grid-template-columns: repeat(4, 1fr);
  gap: 10px; padding: 16px; overflow-y: auto; flex: 1;
}
.avatar-option {
  display: flex; flex-direction: column; align-items: center; gap: 5px;
  padding: 10px 6px; border: 1px solid rgba(0,242,255,0.12);
  cursor: pointer; transition: all 0.15s; border-radius: 2px;
}
.avatar-option:hover { border-color: rgba(255,215,0,0.5); background: rgba(255,215,0,0.05); }
.avatar-option.selected { border-color: #ffd700; background: rgba(255,215,0,0.1); }
.avatar-opt-img { width: 48px; height: 48px; image-rendering: pixelated; }
.avatar-opt-label { font-size: 9px; color: rgba(0,242,255,0.5); letter-spacing: 1px; text-align: center; }
.avatar-saving {
  padding: 10px; text-align: center; font-size: 11px;
  color: #ffd700; letter-spacing: 2px; border-top: 1px solid rgba(255,215,0,0.15);
  flex-shrink: 0;
}

/* SETTINGS */
.setting-section {
  padding: 18px 20px;
  border-bottom: 1px solid rgba(0,242,255,0.07);
}
.setting-label {
  font-family: 'Orbitron', sans-serif; font-size: 10px; font-weight: 700;
  color: rgba(0,242,255,0.4); letter-spacing: 3px; margin-bottom: 12px;
}
.setting-options { display: flex; flex-wrap: wrap; gap: 8px; }
.setting-hint { margin-top: 10px; font-size: 10px; color: rgba(0,242,255,0.3); letter-spacing: 0.5px; }

.opt-btn {
  background: rgba(0,242,255,0.04);
  border: 1px solid rgba(0,242,255,0.15);
  color: rgba(0,242,255,0.55); padding: 6px 12px;
  font-family: 'Share Tech Mono', monospace; font-size: 11px;
  cursor: pointer; transition: all 0.2s; letter-spacing: 1px;
}
.opt-btn:hover { border-color: rgba(0,242,255,0.5); color: #00f2ff; }
.opt-btn.active {
  background: rgba(0,242,255,0.12);
  border-color: #00f2ff; color: #00f2ff;
  box-shadow: 0 0 8px rgba(0,242,255,0.2);
}

.toggle-row {
  display: flex; align-items: center; justify-content: space-between;
  margin-bottom: 10px; font-size: 12px; color: rgba(0,242,255,0.6);
}
.toggle-btn {
  position: relative; width: 42px; height: 22px;
  background: rgba(0,242,255,0.06);
  border: 1px solid rgba(0,242,255,0.2);
  cursor: pointer; transition: all 0.25s; padding: 0;
}
.toggle-btn.on { background: rgba(0,255,170,0.15); border-color: #00ffaa; }
.toggle-knob {
  position: absolute; top: 3px;
  left: 3px; width: 14px; height: 14px;
  background: rgba(0,242,255,0.4);
  transition: all 0.25s;
}
.toggle-btn.on .toggle-knob {
  left: 23px; background: #00ffaa;
  box-shadow: 0 0 6px #00ffaa;
}

.panel-btn {
  margin: 0 20px 0; padding: 11px;
  background: transparent; border: 1px solid rgba(0,242,255,0.3);
  color: #00f2ff; font-family: 'Share Tech Mono', monospace;
  font-size: 12px; letter-spacing: 2px; cursor: pointer; transition: all 0.2s;
  position: relative;
  width: calc(100% - 40px);
}
.panel-btn:not(:disabled):hover { background: rgba(0,242,255,0.08); border-color: #00f2ff; box-shadow: 0 0 12px rgba(0,242,255,0.2); }
.panel-btn:disabled { opacity: 0.4; cursor: not-allowed; }
.panel-btn + .panel-btn { margin-top: 10px; }
.panel-btn-ghost { border-color: rgba(0,242,255,0.15); }
.save-btn { margin: 20px; border-color: #00ffaa; color: #00ffaa; width: calc(100% - 40px); }
.save-btn:hover { background: rgba(0,255,170,0.1) !important; box-shadow: 0 0 12px rgba(0,255,170,0.2) !important; }

.soon-tag {
  position: absolute; top: -8px; right: 8px;
  background: rgba(255,100,100,0.15); border: 1px solid rgba(255,100,100,0.3);
  color: rgba(255,100,100,0.6); font-size: 9px; padding: 1px 6px; letter-spacing: 2px;
}

/* ── TRANSITIONS ── */
.page-enter-active, .page-leave-active { transition: opacity 0.4s, transform 0.4s; }
.page-enter-from, .page-leave-to { opacity: 0; transform: scale(0.97); }

.slide-left-enter-active, .slide-left-leave-active { transition: transform 0.35s cubic-bezier(.4,0,.2,1), opacity 0.35s; }
.slide-left-enter-from, .slide-left-leave-to { transform: translateX(-100%); opacity: 0; }

.slide-right-enter-active, .slide-right-leave-active { transition: transform 0.35s cubic-bezier(.4,0,.2,1), opacity 0.35s; }
.slide-right-enter-from, .slide-right-leave-to { transform: translateX(100%); opacity: 0; }

/* ── SCROLLBAR ── */
::-webkit-scrollbar { width: 4px; }
::-webkit-scrollbar-track { background: #000814; }
::-webkit-scrollbar-thumb { background: rgba(0,242,255,0.2); }

/* ══════════════════════════════════
   MOBILE MENU  (< 768px)
══════════════════════════════════ */
@media (max-width: 767px) {
  .menu-screen { padding: 80px 20px 48px; gap: 0; }

  .logo-block { margin-bottom: 36px; }
  .logo-pre { font-size: 9px; letter-spacing: 2px; }
  .logo-neko, .logo-z { font-size: clamp(56px, 18vw, 80px); }
  .logo-sub { font-size: clamp(16px, 5vw, 22px); letter-spacing: 10px; }
  .logo-tagline { font-size: 9px; letter-spacing: 2px; }

  .main-nav { gap: 12px; max-width: 100%; }
  .menu-btn { padding: 16px 18px; gap: 14px; }
  .btn-title { font-size: 15px; letter-spacing: 2px; }
  .btn-desc { font-size: 10px; }

  /* Touch-friendly tap area */
  .menu-btn { min-height: 68px; -webkit-tap-highlight-color: transparent; }
  .menu-btn:active:not(.locked) {
    transform: scale(0.98);
    border-color: rgba(0,242,255,0.6);
    background: rgba(0,242,255,0.08);
  }

  .account-btn { top: 14px; left: 14px; padding: 6px 12px; font-size: 11px; }
  

  .side-panel { width: 100%; max-width: 100%; }
  .account-panel { bottom: 0; top: auto; height: 75vh; border-radius: 16px 16px 0 0; }
  .settings-panel { bottom: 0; top: auto; height: 85vh; border-radius: 16px 16px 0 0; }

  .opt-btn { font-size: 12px; padding: 8px 14px; min-height: 40px; }
  .toggle-row { font-size: 13px; padding: 4px 0; }
  .toggle-btn { width: 48px; height: 26px; }
  .toggle-knob { width: 18px; height: 18px; }
  .toggle-btn.on .toggle-knob { left: 26px; }

  .menu-footer { font-size: 9px; gap: 8px; margin-top: 28px; }

  /* Slide panels from bottom on mobile */
  .slide-left-enter-from, .slide-left-leave-to { transform: translateY(100%); opacity: 0; }
  .slide-right-enter-from, .slide-right-leave-to { transform: translateY(100%); opacity: 0; }
}

/* ACCOUNT STATS + HISTORY */
.stat-val { color: #00ffaa; font-weight: bold; font-size: 11px; }
.stat-val.accent { color: #ffd700; }
.mt { margin-top: 10px; }

.history-section {
  width: 100%; margin-bottom: 8px;
}
.history-title {
  font-size: 9px; color: rgba(0,242,255,0.3); letter-spacing: 2px;
  margin-bottom: 6px;
}
.history-row {
  display: flex; justify-content: space-between; align-items: center;
  font-size: 10px; padding: 4px 0;
  border-bottom: 1px solid rgba(0,242,255,0.05);
  color: rgba(0,242,255,0.4);
}
.hist-date { color: rgba(0,242,255,0.3); font-size: 9px; }
.hist-time { color: #00ffaa; }
.hist-rating { font-size: 10px; }


/* VOLUME SLIDERS */
.slider-row {
  display: flex; align-items: center; gap: 10px;
  padding: 6px 0 2px; flex-wrap: nowrap;
}
.slider-label { font-size: 11px; color: rgba(0,242,255,0.5); white-space: nowrap; flex-shrink: 0; }
.vol-slider {
  flex: 1; min-width: 0;
  -webkit-appearance: none; appearance: none;
  height: 3px; border-radius: 2px;
  background: rgba(0,242,255,0.15); outline: none; cursor: pointer;
}
.vol-slider::-webkit-slider-thumb {
  -webkit-appearance: none; appearance: none;
  width: 14px; height: 14px; border-radius: 50%;
  background: #00f2ff; cursor: pointer;
  box-shadow: 0 0 6px rgba(0,242,255,0.6);
}
.vol-slider::-moz-range-thumb {
  width: 14px; height: 14px; border-radius: 50%;
  background: #00f2ff; cursor: pointer; border: none;
  box-shadow: 0 0 6px rgba(0,242,255,0.6);
}
.slider-val { font-size: 10px; color: #00ffaa; width: 32px; text-align: right; flex-shrink: 0; }
.account-beta {
  font-size: 8px; color: #ff4466; border: 1px solid #ff446655;
  padding: 1px 4px; letter-spacing: 2px; margin-left: 4px; vertical-align: middle;
}


/* RANK DISPLAY */
.rank-block {
  width: 100%; margin: 8px 0; display: flex; flex-direction: column; gap: 6px;
}
.rank-badge {
  display: flex; align-items: center; gap: 8px;
  border: 1px solid; padding: 8px 12px; border-radius: 2px;
  font-family: 'Orbitron', sans-serif; font-size: 12px; font-weight: 700;
  letter-spacing: 2px; transition: all 0.3s;
}
.rank-icon { font-size: 18px; }
.rank-label { flex: 1; }
.rank-elo {
  text-align: center; font-family: 'Orbitron', sans-serif;
  font-size: 20px; font-weight: 900; color: #ffd700;
  text-shadow: 0 0 20px rgba(255,215,0,0.5);
}
.rank-elo-unit { font-size: 11px; color: rgba(255,215,0,0.5); letter-spacing: 2px; }
.rank-progress-wrap {
  position: relative; height: 4px;
  background: rgba(255,255,255,0.06); border-radius: 2px; overflow: hidden;
}
.rank-progress-bar {
  height: 100%; border-radius: 2px; transition: width 0.5s ease;
}
.rank-next-label {
  position: absolute; right: 0; top: 6px;
  font-size: 8px; color: rgba(0,242,255,0.3); letter-spacing: 1px; white-space: nowrap;
}
.rank-maxed {
  text-align: center; font-size: 10px; color: #ff00ff;
  letter-spacing: 2px; text-shadow: 0 0 8px rgba(255,0,255,0.5);
}


/* PATRON AVATARS */
.avatar-option.patron-av { border-color: rgba(255,215,0,0.3); }
.avatar-option.patron-av.locked { opacity: 0.5; cursor: not-allowed; filter: grayscale(0.5); }
.av-patron-tag {
  position: absolute; top: 2px; right: 2px;
  font-size: 10px; line-height: 1;
}
.av-patron-tag.locked { opacity: 0.5; }
.avatar-option { position: relative; }

/* PATRON LOCKED THEME */
.opt-btn.patron-locked { opacity: 0.4; cursor: not-allowed; }
.lock-icon { font-size: 10px; }

/* PATREON SECTION */
.patron-section {
  width: 100%; margin: 8px 0;
  border: 1px solid rgba(255,215,0,0.15);
  padding: 12px; border-radius: 2px;
  background: rgba(255,215,0,0.03);
}
.patron-section.active {
  border-color: rgba(255,215,0,0.4);
  background: rgba(255,215,0,0.06);
  box-shadow: 0 0 15px rgba(255,215,0,0.1);
}
.patron-active-badge {
  font-family: 'Orbitron', sans-serif; font-size: 11px;
  color: #ffd700; text-align: center; letter-spacing: 3px;
  text-shadow: 0 0 10px rgba(255,215,0,0.5);
  margin-bottom: 8px;
}
.patron-perks { display: flex; flex-direction: column; gap: 4px; }
.patron-perk { font-size: 11px; color: rgba(255,215,0,0.7); letter-spacing: 1px; }

.patron-cta-title {
  font-family: 'Orbitron', sans-serif; font-size: 11px;
  color: #ffd700; letter-spacing: 2px; text-align: center; margin-bottom: 4px;
}
.patron-cta-sub {
  font-size: 10px; color: rgba(255,215,0,0.5); text-align: center;
  letter-spacing: 1px; margin-bottom: 10px; line-height: 1.4;
}
.patron-cta-btn {
  display: block; text-align: center; text-decoration: none;
  background: linear-gradient(135deg, rgba(255,140,0,0.15), rgba(255,215,0,0.1));
  border: 1px solid rgba(255,140,0,0.4); color: #ff8c00;
  font-family: 'Share Tech Mono', monospace; font-size: 12px;
  letter-spacing: 2px; padding: 10px; border-radius: 2px;
  transition: all 0.2s;
}
.patron-cta-btn:hover {
  background: linear-gradient(135deg, rgba(255,140,0,0.25), rgba(255,215,0,0.15));
  border-color: #ff8c00; color: #ffd700;
  box-shadow: 0 0 15px rgba(255,140,0,0.3);
}



.gs-game-item.gs-active { background: rgba(0,242,255,0.05); }
.gs-game-icon { font-size: 1.2rem; color: #00f2ff; flex-shrink: 0; }
.gs-game-info { flex: 1; display: flex; flex-direction: column; gap: 2px; }
.gs-game-name { font-family: 'Share Tech Mono', monospace; font-size: 0.78rem; color: #00f2ff; letter-spacing: 1px; }
.gs-game-desc { font-family: 'Share Tech Mono', monospace; font-size: 0.62rem; color: #00f2ff55; }
.gs-badge {
  font-family: 'Share Tech Mono', monospace; font-size: 0.55rem;
  padding: 2px 6px; border: 1px solid #00f2ff44; color: #00f2ff66;
  letter-spacing: 1px;
}
.gs-badge.gs-new { border-color: #ff6b0088; color: #ff6b00; background: #ff6b0011; }

/* Slide animation for selector */
.slide-game-sel-enter-active, .slide-game-sel-leave-active {
  transition: opacity 0.2s, transform 0.2s;
}
.slide-game-sel-enter-from, .slide-game-sel-leave-to {
  opacity: 0; transform: translateY(-8px);
}


/* ── AESTHETIC IMPROVEMENTS ── */
/* Vignette overlay */
.menu-app::after {
  content: '';
  position: fixed; inset: 0;
  background: radial-gradient(ellipse at center, transparent 40%, rgba(0,0,0,0.6) 100%);
  pointer-events: none; z-index: 1;
}

/* Logo glow pulse */
.logo-z {
  animation: logo-pulse 3s ease-in-out infinite;
}
@keyframes logo-pulse {
  0%, 100% { text-shadow: 0 0 20px #ffcc44aa, 0 0 60px #ffcc4433; }
  50%       { text-shadow: 0 0 40px #ffcc44ff, 0 0 100px #ffcc4466, 0 0 140px #ffcc4422; }
}

/* Menu card: add left accent bar on hover */
.menu-card {
  border-left: 3px solid transparent;
  transition: border-color 0.2s, background 0.2s, box-shadow 0.2s;
}
.menu-card:hover {
  border-left-color: #00f2ff;
  box-shadow: 0 0 30px #00f2ff0a, inset 0 0 20px #00f2ff05;
}

/* Footer subtle glow */
.menu-footer {
  text-shadow: 0 0 10px #00f2ff22;
}

/* ── BTN-SUB (menu button subtitle) ──────────────────── */
.btn-sub {
  font-size: 11px; color: rgba(0,242,255,0.45);
  letter-spacing: 1.5px; font-family: 'Share Tech Mono', monospace;
}

/* ── ACCOUNT PANEL IDENTITY ──────────────────────────── */
.account-identity {
  display: flex; align-items: center; gap: 14px;
  padding: 16px 0 20px; border-bottom: 1px solid rgba(0,242,255,0.1);
  margin-bottom: 16px;
}
.acc-avatar {
  width: 56px; height: 56px; flex-shrink: 0;
  border: 1px solid rgba(0,242,255,0.3);
  background: rgba(0,8,20,0.8);
  display: flex; align-items: center; justify-content: center;
  cursor: pointer; transition: border-color 0.2s;
}
.acc-avatar:hover { border-color: #00f2ff; }
.acc-avatar svg { width: 44px; height: 44px; }
.acc-info { flex: 1; display: flex; flex-direction: column; gap: 4px; }
.acc-pseudo {
  font-family: 'Orbitron', sans-serif; font-size: 0.95rem;
  color: #00f2ff; letter-spacing: 2px;
}
.acc-email { font-size: 0.62rem; color: rgba(0,242,255,0.4); letter-spacing: 1px; }
.acc-rank {
  display: flex; align-items: center; gap: 6px;
  font-size: 0.65rem; color: rgba(0,242,255,0.6); letter-spacing: 1px;
}
.acc-elo { color: #ffcc4488; }

/* ── ACCOUNT STATS ───────────────────────────────────── */
.acc-stats {
  display: grid; grid-template-columns: 1fr 1fr;
  gap: 8px; margin-bottom: 16px;
}
.acc-stat {
  background: rgba(0,242,255,0.04); border: 1px solid rgba(0,242,255,0.1);
  padding: 10px 12px; display: flex; flex-direction: column; gap: 3px;
  text-align: center;
}
.acc-stat-val {
  font-size: 1.1rem; color: #00f2ff; letter-spacing: 2px;
  font-family: 'Orbitron', sans-serif;
}
.acc-stat-label { font-size: 0.55rem; color: rgba(0,242,255,0.4); letter-spacing: 2px; }


/* ── PANEL BODY ──────────────────────────────────────── */
.panel-body {
  padding: 16px 20px;
  flex: 1; overflow-y: auto;
}
.panel-body::-webkit-scrollbar { width: 3px; }
.panel-body::-webkit-scrollbar-thumb { background: rgba(0,242,255,0.2); }

</style>
