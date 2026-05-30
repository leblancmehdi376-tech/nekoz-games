<template>
  <div class="navbar" :class="theme">

    <!-- LEFT: Game selector -->
    <button class="nb-btn nb-game-btn" @click="showSelector = !showSelector" :class="{ active: showSelector }">
      <span class="nb-game-icon">⬡</span>
      <span class="nb-game-label">JEUX</span>
      <span class="nb-arrow" :class="{ open: showSelector }">▶</span>
    </button>

    <!-- Game selector dropdown -->
    <Transition name="nb-drop">
      <div v-if="showSelector" class="nb-selector">
        <div class="nb-sel-header">
          <span class="nb-sel-header-line"></span>
          <span class="nb-sel-header-text">NEKOZ GAMES</span>
          <span class="nb-sel-header-line"></span>
        </div>

        <div class="nb-sel-grid">
          <button
            v-for="g in games"
            :key="g.id"
            class="nb-sel-card"
            :class="{ active: g.id === activeGame }"
            :style="g.id === activeGame ? { '--card-color': g.color } : { '--card-color': g.color + '66' }"
            @click="g.id !== activeGame && emit('switch-game', g.id); showSelector = false"
          >
            <!-- Glow bg on active -->
            <div class="nb-card-glow" :style="{ background: `radial-gradient(circle at 50% 0%, ${g.color}22, transparent 70%)` }"></div>

            <!-- Top row: icon + badges -->
            <div class="nb-card-top">
              <span class="nb-card-icon" :style="{ color: g.color, textShadow: `0 0 12px ${g.color}88` }">{{ g.icon }}</span>
              <div class="nb-card-badges">
                <span v-if="g.id === activeGame" class="nb-card-badge active" :style="{ borderColor: g.color + '66', color: g.color }">● ACTIF</span>
                <span v-else-if="g.isNew" class="nb-card-badge new">NEW</span>
              </div>
            </div>

            <!-- Game name -->
            <div class="nb-card-name" :style="{ color: g.id === activeGame ? g.color : '#ffffff99' }">
              <span class="nb-card-neko">NEKO</span><span class="nb-card-z" :style="{ color: g.color }">Z</span>
              <span class="nb-card-sub-name">{{ g.shortName }}</span>
            </div>

            <!-- Description -->
            <div class="nb-card-desc">{{ g.desc }}</div>

            <!-- Bottom accent bar -->
            <div class="nb-card-bar" :style="{ background: g.id === activeGame ? g.color : g.color + '33' }"></div>
          </button>
        </div>

        <div class="nb-sel-footer">// SELECT · LAUNCH · PLAY //</div>
      </div>
    </Transition>

    <!-- CENTER: Game title -->
    <div class="nb-center">
      <span class="nb-title" :style="{ color: currentGame?.color }">
        {{ currentGame?.name }}
      </span>
    </div>

    <!-- RIGHT: Action buttons -->
    <div class="nb-right">
      <button class="nb-btn nb-icon-btn" @click="emit('show-leaderboard')" title="Classement">🏆</button>
      <button class="nb-btn nb-icon-btn" @click="emit('show-friends')" title="Amis">
        👥
        <span v-if="onlineFriends > 0" class="nb-badge">{{ onlineFriends }}</span>
      </button>
      <button class="nb-btn nb-profile-btn" @click="emit('show-profile')">
        <span class="nb-avatar" v-html="avatarHtml"></span>
        <span class="nb-pseudo">{{ pseudo }}</span>
        <span class="nb-status-dot" :class="{ online: isLoggedIn }"></span>
      </button>
    </div>

    <!-- Backdrop for selector -->
    <div v-if="showSelector" class="nb-backdrop" @click="showSelector = false"></div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { userStore } from './userStore.js'
import { getAvatarById } from './avatars.js'

const props = defineProps({
  activeGame:     { type: String, default: 'crossplay' },
  onlineFriends:  { type: Number, default: 0 },
})
const emit = defineEmits(['switch-game', 'show-profile', 'show-friends', 'show-leaderboard'])

const showSelector = ref(false)

const games = [
  { id: 'crossplay', name: 'NEKOZ CROSSPLAY', shortName: 'CROSSPLAY', desc: 'Mots croisés · Solo & Multi',     icon: '✦',  color: '#00f2ff', isNew: false },
  { id: 'wordmind',  name: 'NEKOZ WORDMIND',  shortName: 'WORDMIND',  desc: 'Devinettes · Multi 1v1',          icon: '◈',  color: '#ff9944', isNew: true  },
  { id: 'typerush',  name: 'NEKOZ TYPERUSH',  shortName: 'TYPERUSH',  desc: 'Frappe rapide · WPM · Duel',      icon: '▶▶', color: '#aaff44', isNew: true  },
  { id: 'shift',     name: 'NEKOZ SHIFT',     shortName: 'SHIFT',     desc: 'Plus grand ou plus petit · Quiz',  icon: '🌸', color: '#ff80b0', isNew: true  },
]

const currentGame  = computed(() => games.find(g => g.id === props.activeGame))
const isLoggedIn   = computed(() => !!userStore.user)
const pseudo       = computed(() => userStore.profile?.pseudo || 'COMPTE')

const theme = computed(() => ({
  'theme-crossplay': props.activeGame === 'crossplay',
  'theme-wordmind':  props.activeGame === 'wordmind',
  'theme-typerush':  props.activeGame === 'typerush',
  'theme-shift':     props.activeGame === 'shift',
}))

const avatarHtml = computed(() => {
  const av = getAvatarById(userStore.profile?.avatar)
  const svg = av?.sv || av?.svg
  if (svg) return svg
  return '<span style="font-size:1rem">◈</span>'
})
</script>

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=Share+Tech+Mono&display=swap');

.navbar {
  position: fixed; top: 0; left: 0; right: 0; z-index: 100;
  height: 50px; display: flex; align-items: center;
  padding: 0 14px; gap: 8px;
  font-family: 'Share Tech Mono', monospace;
  border-bottom: 1px solid var(--nb-dim);
  background: var(--nb-bg);
  backdrop-filter: blur(10px);
  transition: border-color 0.4s, background 0.4s;
}

/* Themes */
.theme-crossplay { --nb-color: #00f2ff; --nb-dim: #00f2ff22; --nb-bg: rgba(0,8,20,0.92);  }
.theme-wordmind  { --nb-color: #ff9944; --nb-dim: #ff6b0022; --nb-bg: rgba(18,5,0,0.92);  }
.theme-typerush  { --nb-color: #aaff44; --nb-dim: #44ff0022; --nb-bg: rgba(0,8,0,0.92);   }
.theme-shift     { --nb-color: #ff80b0; --nb-dim: #ff80b022; --nb-bg: rgba(13,0,8,0.92); }

/* Buttons base */
.nb-btn {
  display: flex; align-items: center; gap: 6px;
  background: rgba(255,255,255,0.04); border: 1px solid var(--nb-dim);
  color: var(--nb-color); font-family: 'Share Tech Mono', monospace;
  font-size: 0.72rem; padding: 5px 10px; cursor: pointer;
  transition: all 0.2s;
  clip-path: polygon(6px 0%,100% 0%,calc(100% - 6px) 100%,0% 100%);
}
.nb-btn:hover, .nb-btn.active {
  background: rgba(255,255,255,0.1); border-color: var(--nb-color);
  box-shadow: 0 0 12px color-mix(in srgb, var(--nb-color) 20%, transparent);
}
.nb-arrow { display: inline-block; transition: transform 0.25s; font-size: 0.55rem; opacity: 0.6; }
.nb-arrow.open { transform: rotate(90deg); }

.nb-icon-btn { width: 34px; height: 34px; padding: 0; justify-content: center; font-size: 1rem; position: relative; }
.nb-badge {
  position: absolute; top: -4px; right: -4px;
  background: #44ff88; color: #000; font-size: 0.5rem;
  width: 14px; height: 14px; border-radius: 50%;
  display: flex; align-items: center; justify-content: center;
}

.nb-profile-btn { padding: 4px 10px; gap: 7px; max-width: 160px; }
.nb-avatar { width: 22px; height: 22px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
.nb-avatar svg { width: 20px; height: 20px; }
.nb-pseudo { font-size: 0.7rem; color: var(--nb-color); opacity: 0.8; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 80px; }
.nb-status-dot { width: 5px; height: 5px; border-radius: 50%; background: #333; flex-shrink: 0; }
.nb-status-dot.online { background: #44ff88; box-shadow: 0 0 5px #44ff88; }

/* Center */
.nb-center { flex: 1; text-align: center; pointer-events: none; }
.nb-title { font-size: 0.72rem; letter-spacing: 4px; opacity: 0.4; }

/* Right group */
.nb-right { display: flex; align-items: center; gap: 6px; margin-left: auto; }

/* ── GAME SELECTOR ───────────────────────────────────────── */
.nb-selector {
  position: absolute; top: 54px; left: 14px; z-index: 200;
  width: 360px;
  background: rgba(4,4,12,0.97);
  border: 1px solid rgba(255,255,255,0.08);
  box-shadow: 0 16px 60px rgba(0,0,0,0.85), 0 0 0 1px rgba(255,255,255,0.04);
  backdrop-filter: blur(20px);
  overflow: hidden;
}

/* Header */
.nb-sel-header {
  display: flex; align-items: center; gap: 10px;
  padding: 12px 16px 10px;
  border-bottom: 1px solid rgba(255,255,255,0.06);
}
.nb-sel-header-line {
  flex: 1; height: 1px;
  background: linear-gradient(90deg, transparent, rgba(255,255,255,0.15), transparent);
}
.nb-sel-header-text {
  font-size: 0.58rem; color: rgba(255,255,255,0.3);
  letter-spacing: 4px; white-space: nowrap;
}

/* Card grid — 2 columns */
.nb-sel-grid {
  display: grid; grid-template-columns: 1fr 1fr;
  gap: 8px; padding: 12px;
}

/* Individual card */
.nb-sel-card {
  position: relative; overflow: hidden;
  background: rgba(255,255,255,0.03);
  border: 1px solid rgba(255,255,255,0.07);
  padding: 14px 12px 0;
  cursor: pointer; text-align: left;
  transition: all 0.2s ease;
  display: flex; flex-direction: column; gap: 5px;
}
.nb-sel-card:hover {
  background: rgba(255,255,255,0.07);
  border-color: var(--card-color);
  transform: translateY(-2px);
  box-shadow: 0 6px 24px rgba(0,0,0,0.4), 0 0 0 1px var(--card-color);
}
.nb-sel-card.active {
  background: rgba(255,255,255,0.05);
  border-color: var(--card-color);
  cursor: default;
  box-shadow: 0 0 20px rgba(0,0,0,0.3), inset 0 0 30px rgba(255,255,255,0.02);
}
.nb-sel-card.active:hover { transform: none; }

/* Glow bg */
.nb-card-glow {
  position: absolute; inset: 0; pointer-events: none;
  opacity: 0.6; transition: opacity 0.3s;
}
.nb-sel-card:hover .nb-card-glow { opacity: 1; }

/* Card top row */
.nb-card-top {
  display: flex; align-items: flex-start; justify-content: space-between;
  margin-bottom: 4px;
}
.nb-card-icon { font-size: 1.4rem; line-height: 1; }

/* Badges */
.nb-card-badges { display: flex; flex-direction: column; align-items: flex-end; gap: 3px; }
.nb-card-badge {
  font-size: 0.48rem; padding: 2px 5px;
  border: 1px solid; letter-spacing: 1px;
  font-family: 'Share Tech Mono', monospace;
}
.nb-card-badge.active { }
.nb-card-badge.new { color: #ff6b00; border-color: #ff6b0066; background: rgba(255,107,0,0.1); }

/* Card name */
.nb-card-name {
  font-family: 'Share Tech Mono', monospace;
  font-size: 0.62rem; letter-spacing: 1px;
  display: flex; align-items: baseline; gap: 3px; flex-wrap: wrap;
  line-height: 1.2;
}
.nb-card-neko { color: rgba(255,255,255,0.4); font-size: 0.55rem; }
.nb-card-z    { font-size: 0.7rem; font-weight: bold; }
.nb-card-sub-name { font-size: 0.65rem; letter-spacing: 2px; }

/* Card desc */
.nb-card-desc {
  font-size: 0.52rem; color: rgba(255,255,255,0.28);
  letter-spacing: 0.5px; line-height: 1.4;
  padding-bottom: 10px;
}

/* Bottom accent bar */
.nb-card-bar {
  position: absolute; bottom: 0; left: 0; right: 0;
  height: 2px; transition: all 0.2s;
}
.nb-sel-card:hover .nb-card-bar { height: 3px; }

/* Footer */
.nb-sel-footer {
  padding: 8px 16px; text-align: center;
  font-size: 0.5rem; color: rgba(255,255,255,0.12);
  letter-spacing: 3px; border-top: 1px solid rgba(255,255,255,0.05);
}

/* Backdrop */
.nb-backdrop { position: fixed; inset: 0; z-index: 199; }

/* Transitions */
.nb-drop-enter-active, .nb-drop-leave-active { transition: opacity 0.2s, transform 0.18s; }
.nb-drop-enter-from, .nb-drop-leave-to { opacity: 0; transform: translateY(-6px); }
</style>
