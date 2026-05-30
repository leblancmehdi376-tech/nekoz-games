<template>
  <Teleport to="body">
    <Transition name="ulb-fade">
      <div v-if="show" class="ulb-overlay" @click.self="emit('close')">
        <div class="ulb-panel">

          <!-- Header -->
          <div class="ulb-header">
            <span class="ulb-title">// CLASSEMENT //</span>
            <button class="ulb-close" @click="emit('close')">✕</button>
          </div>

          <!-- Game tabs -->
          <div class="ulb-game-tabs">
            <button
              v-for="g in games" :key="g.id"
              class="ulb-game-tab"
              :class="{ active: activeGame === g.id }"
              :style="activeGame === g.id ? { borderColor: g.color, color: g.color } : {}"
              @click="activeGame = g.id; resetAndLoad()"
            >
              <span>{{ g.icon }}</span>
              <span>{{ g.label }}</span>
            </button>
          </div>

          <!-- Sub-filters -->
          <div class="ulb-filters">

            <!-- CrossPlay filters -->
            <template v-if="activeGame === 'crossplay'">
              <button
                v-for="d in cpDiffs" :key="d.id"
                class="ulb-filter-btn"
                :class="{ active: cpDiff === d.id }"
                @click="cpDiff = d.id; load()"
              >{{ d.label }}</button>
            </template>

            <!-- TypeRush filters -->
            <template v-if="activeGame === 'typerush'">
              <button
                v-for="d in trDiffs" :key="d.id"
                class="ulb-filter-btn"
                :class="{ active: trDiff === d.id }"
                @click="trDiff = d.id; load()"
              >{{ d.label }}</button>
              <span class="ulb-sep">|</span>
              <button
                v-for="dur in [15, 30, 60]" :key="dur"
                class="ulb-filter-btn"
                :class="{ active: trDur === dur }"
                @click="trDur = dur; load()"
              >{{ dur }}s</button>
            </template>

            <!-- WordMind: ELO only -->
            <template v-if="activeGame === 'wordmind'">
              <span class="ulb-filter-label">CLASSEMENT ELO</span>
            </template>

            <!-- Shift: no sub-filter -->
            <template v-if="activeGame === 'shift'">
              <span class="ulb-filter-label">🌸 MEILLEUR SCORE</span>
            </template>

          </div>

          <!-- Table -->
          <div class="ulb-table">
            <div v-if="loading" class="ulb-loading">
              <span class="ulb-pulse">◈</span> Chargement...
            </div>
            <div v-else-if="entries.length === 0" class="ulb-empty">
              Aucune entrée pour cette configuration.
            </div>

            <!-- Header row -->
            <div v-else class="ulb-row ulb-row-header">
              <span class="ulb-col-rank">#</span>
              <span class="ulb-col-name">JOUEUR</span>
              <span class="ulb-col-val">{{ colLabel }}</span>
              <span class="ulb-col-extra">{{ colExtra }}</span>
            </div>

            <div
              v-for="(e, i) in entries"
              :key="e.uid || i"
              class="ulb-row"
              :class="{ me: e.uid === myUid, top3: i < 3 }"
            >
              <span class="ulb-col-rank">
                <span v-if="i === 0" class="ulb-medal">🥇</span>
                <span v-else-if="i === 1" class="ulb-medal">🥈</span>
                <span v-else-if="i === 2" class="ulb-medal">🥉</span>
                <span v-else class="ulb-rank-num">{{ i + 1 }}</span>
              </span>
              <span class="ulb-col-name">{{ e.pseudo || '???' }}</span>
              <span class="ulb-col-val" :style="{ color: activeColor }">
                <template v-if="activeGame === 'typerush'">{{ e.wpm }} WPM</template>
                <template v-else-if="activeGame === 'wordmind'">{{ e.elo }} ELO</template>
                <template v-else>{{ fmtTime(e.bestTime || e.time) }}</template>
              </span>
              <span class="ulb-col-extra">
                <template v-if="activeGame === 'typerush'">{{ e.accuracy }}%</template>
                <template v-else-if="activeGame === 'wordmind'">
                  <span :style="{ color: getRankColor(e.rank) }">{{ fmtRank(e.rank) }}</span>
                </template>
                <template v-else>{{ e.gamesPlayed || 0 }} parties</template>
              </span>
            </div>
          </div>

          <!-- My rank line -->
          <div class="ulb-myrank" v-if="myRankLine">
            {{ myRankLine }}
          </div>

          <!-- Last updated -->
          <div class="ulb-updated">
            Mis à jour le {{ lastUpdated }}
            <button class="ulb-refresh" @click="load()">↺ Actualiser</button>
          </div>

        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { db } from './firebase.js'
import { collection, query, orderBy, limit, getDocs } from 'firebase/firestore'
import { userStore } from './userStore.js'

const props = defineProps({ show: Boolean })
const emit  = defineEmits(['close'])

const loading     = ref(false)
const entries     = ref([])
const myRankLine  = ref('')
const lastUpdated = ref('—')
const activeGame  = ref('crossplay')
const cpDiff      = ref('leaderboard')
const trDiff      = ref('normal')
const trDur       = ref(30)

const myUid = computed(() => userStore.user?.uid)

const games = [
  { id: 'crossplay', label: 'CROSSPLAY', icon: '✦',  color: '#00f2ff' },
  { id: 'wordmind',  label: 'WORDMIND',  icon: '◈',  color: '#ff9944' },
  { id: 'typerush',  label: 'TYPERUSH',  icon: '▶',  color: '#aaff44' },
  { id: 'shift',     label: 'SHIFT',     icon: '🌸', color: '#ff80b0' },
]

const cpDiffs = [
  { id: 'leaderboard',        label: 'GLOBAL'    },
  { id: 'leaderboard_easy',   label: 'FACILE'    },
  { id: 'leaderboard_normal', label: 'NORMAL'    },
  { id: 'leaderboard_hard',   label: 'DIFFICILE' },
  { id: 'leaderboard_hell',   label: 'ENFER'     },
]

const trDiffs = [
  { id: 'facile',    label: 'FACILE'    },
  { id: 'normal',    label: 'NORMAL'    },
  { id: 'difficile', label: 'DIFFICILE' },
]

const activeColor = computed(() => games.find(g => g.id === activeGame.value)?.color || '#fff')

const colLabel = computed(() => {
  if (activeGame.value === 'typerush') return 'WPM'
  if (activeGame.value === 'wordmind') return 'ELO'
  if (activeGame.value === 'shift')    return 'SCORE'
  return 'TEMPS'
})
const colExtra = computed(() => {
  if (activeGame.value === 'typerush') return 'PRÉCISION'
  if (activeGame.value === 'wordmind') return 'RANG'
  if (activeGame.value === 'shift')    return 'BONNES RÉP.'
  return 'PARTIES'
})

// Auto-load when shown
watch(() => props.show, v => { if (v) load() })

function resetAndLoad() {
  entries.value = []
  myRankLine.value = ''
  load()
}

async function load() {
  loading.value = true
  entries.value = []
  myRankLine.value = ''
  try {
    let colName, orderField, dir

    if (activeGame.value === 'crossplay') {
      colName    = cpDiff.value
      orderField = 'bestTime'
      dir        = 'asc'
    } else if (activeGame.value === 'typerush') {
      colName    = `tr_leaderboard_${trDiff.value}_${trDur.value}s`
      orderField = 'wpm'
      dir        = 'desc'
    } else if (activeGame.value === 'shift') {
      colName    = 'shift_leaderboard'
      orderField = 'score'
      dir        = 'desc'
    } else {
      colName    = 'elo_leaderboard'
      orderField = 'elo'
      dir        = 'desc'
    }

    const q = query(collection(db, colName), orderBy(orderField, dir), limit(20))
    const snap = await getDocs(q)
    entries.value = snap.docs.map(d => ({ uid: d.id, ...d.data() }))

    // Find own rank
    const mi = entries.value.findIndex(e => e.uid === myUid.value)
    if (mi >= 0) {
      const e = entries.value[mi]
      const valStr = activeGame.value === 'typerush'  ? `${e.wpm} WPM`
                   : activeGame.value === 'wordmind'  ? `${e.elo} ELO`
                   : activeGame.value === 'shift'     ? `${e.score ?? 0} pts`
                   : fmtTime(e.bestTime || e.time)
      myRankLine.value = `TON CLASSEMENT : #${mi + 1} · ${valStr}`
    }

    lastUpdated.value = new Date().toLocaleTimeString('fr')
  } catch(e) {
    console.error('Leaderboard error:', e)
  }
  loading.value = false
}

function fmtTime(s) {
  if (s == null || isNaN(s)) return '—'
  const m = Math.floor(s / 60).toString().padStart(2, '0')
  const sec = (s % 60).toString().padStart(2, '0')
  return `${m}:${sec}`
}

const RANKS = {
  ghost:       { label: '👻 GHOST',        color: '#7a8a9a' },
  bronze:      { label: '🥉 BRONZE',       color: '#cd7f32' },
  silver:      { label: '🥈 SILVER',       color: '#c0c0c0' },
  gold:        { label: '🥇 GOLD',         color: '#ffd700' },
  diamond:     { label: '💎 DIAMOND',      color: '#00f2ff' },
  nekoz_elite: { label: '⚡ NEKOZ ELITE',  color: '#ff00ff' },
}
function fmtRank(id) { return RANKS[id]?.label || id || '—' }
function getRankColor(id) { return RANKS[id]?.color || '#fff' }
</script>

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=Share+Tech+Mono&display=swap');

.ulb-overlay {
  position: fixed; inset: 0; z-index: 8000;
  background: rgba(0,0,0,0.75); backdrop-filter: blur(8px);
  display: flex; align-items: center; justify-content: center;
}

.ulb-panel {
  width: min(520px, 96vw);
  max-height: 88vh;
  display: flex; flex-direction: column;
  background: #050d14;
  border: 1px solid #ffffff15;
  box-shadow: 0 0 60px rgba(0,0,0,0.8);
  font-family: 'Share Tech Mono', monospace;
  overflow: hidden;
}

/* Header */
.ulb-header {
  display: flex; align-items: center; justify-content: space-between;
  padding: 16px 20px 14px;
  border-bottom: 1px solid #ffffff0d;
  flex-shrink: 0;
}
.ulb-title { font-size: 0.82rem; color: #ffffff66; letter-spacing: 4px; }
.ulb-close {
  background: none; border: 1px solid #ffffff15; color: #ffffff33;
  width: 28px; height: 28px; cursor: pointer; font-size: 0.8rem;
  transition: all 0.2s;
}
.ulb-close:hover { border-color: #ffffff44; color: #ffffffaa; }

/* Game tabs */
.ulb-game-tabs {
  display: flex; border-bottom: 1px solid #ffffff0d; flex-shrink: 0;
}
.ulb-game-tab {
  flex: 1; display: flex; align-items: center; justify-content: center; gap: 6px;
  padding: 12px 8px;
  background: none; border: none; border-bottom: 2px solid transparent;
  color: #ffffff33; font-family: 'Share Tech Mono', monospace;
  font-size: 0.72rem; letter-spacing: 2px; cursor: pointer; transition: all 0.2s;
}
.ulb-game-tab:hover { color: #ffffff66; }
.ulb-game-tab.active { color: inherit; border-bottom-color: currentColor; }

/* Sub-filters */
.ulb-filters {
  display: flex; align-items: center; flex-wrap: wrap; gap: 6px;
  padding: 10px 16px; border-bottom: 1px solid #ffffff0d;
  flex-shrink: 0; min-height: 44px;
}
.ulb-filter-btn {
  padding: 4px 10px; background: none;
  border: 1px solid #ffffff11; color: #ffffff33;
  font-family: 'Share Tech Mono', monospace; font-size: 0.62rem;
  letter-spacing: 1px; cursor: pointer; transition: all 0.2s;
}
.ulb-filter-btn:hover { color: #ffffff66; border-color: #ffffff22; }
.ulb-filter-btn.active { color: #ffffffcc; border-color: #ffffff44; background: #ffffff08; }
.ulb-sep { color: #ffffff11; font-size: 0.8rem; }
.ulb-filter-label { font-size: 0.65rem; color: #ffffff33; letter-spacing: 2px; }

/* Table */
.ulb-table { flex: 1; overflow-y: auto; }
.ulb-table::-webkit-scrollbar { width: 3px; }
.ulb-table::-webkit-scrollbar-thumb { background: #ffffff11; }

.ulb-loading, .ulb-empty {
  padding: 32px; text-align: center; font-size: 0.72rem;
  color: #ffffff22; letter-spacing: 2px;
}
.ulb-pulse { animation: pulse 1s infinite; display: inline-block; }
@keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.2} }

.ulb-row {
  display: grid;
  grid-template-columns: 40px 1fr 100px 90px;
  align-items: center; gap: 8px;
  padding: 10px 16px;
  border-bottom: 1px solid #ffffff05;
  transition: background 0.15s;
}
.ulb-row:hover { background: #ffffff04; }
.ulb-row.me { background: #ffffff07; }
.ulb-row-header {
  padding: 8px 16px; font-size: 0.58rem;
  color: #ffffff22; letter-spacing: 2px;
  border-bottom: 1px solid #ffffff0d;
  pointer-events: none;
}
.ulb-row-header:hover { background: none; }

.ulb-col-rank { text-align: center; }
.ulb-rank-num { font-size: 0.68rem; color: #ffffff22; }
.ulb-medal { font-size: 0.9rem; }

.ulb-col-name { font-size: 0.75rem; color: #ffffffaa; letter-spacing: 1px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ulb-row.me .ulb-col-name { color: #ffffffcc; }
.ulb-row.top3 .ulb-col-name { color: #ffffffcc; }

.ulb-col-val { font-size: 0.9rem; font-weight: bold; text-align: right; }
.ulb-col-extra { font-size: 0.65rem; color: #ffffff33; text-align: right; }

/* Bottom bar */
.ulb-myrank {
  padding: 10px 16px; border-top: 1px solid #ffffff0d;
  font-size: 0.65rem; color: #ffffff44; letter-spacing: 2px;
  text-align: center; flex-shrink: 0;
}
.ulb-updated {
  display: flex; align-items: center; justify-content: space-between;
  padding: 8px 16px; border-top: 1px solid #ffffff08;
  font-size: 0.58rem; color: #ffffff22; flex-shrink: 0;
}
.ulb-refresh {
  background: none; border: none; color: #ffffff33;
  font-family: 'Share Tech Mono', monospace; font-size: 0.58rem;
  cursor: pointer; transition: color 0.2s;
}
.ulb-refresh:hover { color: #ffffffaa; }

/* Transition */
.ulb-fade-enter-active, .ulb-fade-leave-active { transition: opacity 0.25s, transform 0.25s; }
.ulb-fade-enter-from, .ulb-fade-leave-to { opacity: 0; transform: scale(0.97); }
</style>
