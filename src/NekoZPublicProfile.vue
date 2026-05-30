<template>
  <Teleport to="body">
    <Transition name="pp-fade">
      <div v-if="show" class="pp-overlay" @click.self="emit('close')">
        <div class="pp-panel">

          <button class="pp-close" @click="emit('close')">✕</button>
          <div v-if="isOwnProfile" class="pp-own-badge">TON PROFIL</div>

          <div v-if="loading" class="pp-loading">
            <span class="pp-pulse">◈</span> Chargement...
          </div>

          <div v-else-if="profile" class="pp-content">
            <!-- Avatar + Identity -->
            <div class="pp-identity">
              <div class="pp-avatar" v-html="avatarSvg"></div>
              <div class="pp-id-info">
                <div class="pp-pseudo">{{ profile.pseudo }}</div>
                <div class="pp-rank">
                  <span class="pp-rank-icon">{{ rankInfo?.icon }}</span>
                  <span class="pp-rank-name">{{ rankInfo?.id?.toUpperCase().replace('_',' ') }}</span>
                  <span class="pp-elo">{{ profile.elo || 0 }} ELO</span>
                </div>
                <div class="pp-online">
                  <span class="pp-dot" :class="{ online: profile.online }"></span>
                  {{ profile.online ? 'En ligne' : 'Hors ligne' }}
                </div>
              </div>
            </div>

            <!-- Stats grid -->
            <div class="pp-stats">
              <div class="pp-stat">
                <span class="pp-sv">{{ profile.gamesPlayed || 0 }}</span>
                <span class="pp-sl">Parties</span>
              </div>
              <div class="pp-stat">
                <span class="pp-sv">{{ fmtTime(profile.bestTime) }}</span>
                <span class="pp-sl">Meilleur temps</span>
              </div>
              <div class="pp-stat">
                <span class="pp-sv">{{ profile.bestWpm || '—' }}</span>
                <span class="pp-sl">Meilleur WPM</span>
              </div>
              <div class="pp-stat">
                <span class="pp-sv">{{ profile.elo || 0 }}</span>
                <span class="pp-sl">ELO</span>
              </div>
            </div>

            <!-- Recent games -->
            <NekoZHistoryPanel :entries="profile.history" :max-items="8" />
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { db } from './firebase.js'
import { doc, getDoc } from 'firebase/firestore'
import { getAvatarById, avatarSvgToDataUri } from './avatars.js'
import { getRank } from './eloSystem.js'
import NekoZHistoryPanel from './NekoZHistoryPanel.vue'
import { userStore } from './userStore.js'

const props = defineProps({ show: Boolean, uid: String })
const emit = defineEmits(['close'])

const loading = ref(false)
const profile = ref(null)

const rankInfo = computed(() => profile.value ? getRank(profile.value.elo || 0) : null)
const isOwnProfile = computed(() => props.uid === userStore.user?.uid)

const avatarSvg = computed(() => {
  if (!profile.value?.avatar) return '◈'
  const av = getAvatarById(profile.value.avatar)
  return av?.sv || av?.svg || '◈'
})

watch(() => [props.show, props.uid], ([show, uid]) => {
  if (show && uid) fetchProfile(uid)
})

async function fetchProfile(uid) {
  loading.value = true
  profile.value = null
  try {
    const snap = await getDoc(doc(db, 'users', uid))
    if (snap.exists()) profile.value = snap.data()
  } catch(e) { console.error(e) }
  loading.value = false
}

function fmtTime(s) {
  if (s == null || isNaN(Number(s))) return '—'
  const sec = Number(s)
  const m = Math.floor(sec / 60).toString().padStart(2, '0')
  const ss = (sec % 60).toString().padStart(2, '0')
  return `${m}:${ss}`
}

function fmtDate(iso) {
  if (!iso) return ''
  try {
    const d = new Date(iso)
    return `${d.getDate()}/${d.getMonth()+1}/${d.getFullYear()}`
  } catch { return '' }
}
</script>

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=Share+Tech+Mono&display=swap');

.pp-overlay {
  position: fixed; inset: 0; z-index: 7000;
  background: rgba(0,0,0,0.7); backdrop-filter: blur(6px);
  display: flex; align-items: center; justify-content: center;
}
.pp-panel {
  width: min(440px, 94vw); background: #000d1a;
  border: 1px solid #00f2ff33; box-shadow: 0 0 50px #00f2ff15;
  font-family: 'Share Tech Mono', monospace; position: relative;
  max-height: 88vh; overflow-y: auto;
}
.pp-close {
  position: absolute; top: 14px; right: 14px;
  background: none; border: 1px solid #00f2ff22; color: #00f2ff55;
  width: 28px; height: 28px; cursor: pointer; font-size: 0.8rem; transition: all 0.2s; z-index: 1;
}
.pp-close:hover { border-color: #00f2ff; color: #00f2ff; }

.pp-loading, .pp-notfound {
  padding: 48px; text-align: center; font-size: 0.78rem;
  color: #00f2ff44; letter-spacing: 2px;
}
.pp-pulse { animation: pulse 1s infinite; display: inline-block; }
@keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.2} }

.pp-content { padding: 24px; }

.pp-identity { display: flex; align-items: center; gap: 16px; margin-bottom: 24px; padding-bottom: 20px; border-bottom: 1px solid #00f2ff11; }
.pp-avatar { width: 64px; height: 64px; border: 1px solid #00f2ff22; background: #001a2a; display: flex; align-items: center; justify-content: center; font-size: 1.8rem; }
.pp-avatar svg { width: 48px; height: 48px; }
.pp-id-info { flex: 1; display: flex; flex-direction: column; gap: 5px; }
.pp-pseudo { font-size: 1.1rem; color: #00f2ff; letter-spacing: 3px; }
.pp-rank { display: flex; align-items: center; gap: 8px; font-size: 0.72rem; }
.pp-rank-icon { font-size: 0.9rem; }
.pp-rank-name { color: #00f2ff77; letter-spacing: 1px; }
.pp-elo { color: #ffcc4477; }
.pp-online { font-size: 0.62rem; color: #00f2ff33; display: flex; align-items: center; gap: 5px; }
.pp-dot { width: 5px; height: 5px; border-radius: 50%; background: #333; }
.pp-dot.online { background: #44ff88; box-shadow: 0 0 5px #44ff88; }

.pp-stats { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 24px; }
.pp-stat { background: #001a2a; border: 1px solid #00f2ff11; padding: 12px; text-align: center; }
.pp-sv { display: block; font-size: 1.3rem; color: #00f2ff; letter-spacing: 2px; margin-bottom: 4px; }
.pp-sl { font-size: 0.6rem; color: #00f2ff44; letter-spacing: 2px; }

.pp-history-section { }
.pp-section-label { font-size: 0.62rem; color: #00f2ff44; letter-spacing: 3px; margin-bottom: 10px; }
.pp-no-history { font-size: 0.72rem; color: #00f2ff22; text-align: center; padding: 16px; }
.pp-history-row {
  display: flex; align-items: center; gap: 12px;
  padding: 7px 0; border-bottom: 1px solid #00f2ff08; font-size: 0.72rem;
}
.pp-hr-date { font-size: 0.6rem; color: #00f2ff33; white-space: nowrap; }

.pp-fade-enter-active, .pp-fade-leave-active { transition: opacity 0.3s; }
.pp-fade-enter-from, .pp-fade-leave-to { opacity: 0; }

.pp-own-badge {
  position: absolute; top: 14px; left: 14px;
  font-size: 0.55rem; color: #00f2ff77; letter-spacing: 2px;
  border: 1px solid #00f2ff22; padding: 2px 8px;
}

.pp-hr-game {
  font-size: 0.6rem; letter-spacing: 1px; white-space: nowrap;
  flex-shrink: 0; width: 110px;
}
.pp-hr-game.crossplay { color: #00f2ff88; }
.pp-hr-game.wordmind  { color: #ff994488; }
.pp-hr-game.typerush  { color: #aaff4488; }
.pp-hr-stat { flex: 1; color: #00f2ffaa; font-size: 0.82rem; letter-spacing: 1px; }
.pp-hr-sub  { font-size: 0.65rem; color: #00f2ff44; width: 80px; text-align: center; }
</style>
