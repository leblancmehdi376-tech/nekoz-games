<template>
  <div class="multi-app">
    <canvas ref="bgCanvas" class="bg-canvas"></canvas>
    <div class="scanlines"></div>

    <Transition name="page" mode="out-in">
      <!-- HOME -->
      <div v-if="view === 'home'" key="home" class="screen">
        <div class="screen-header">
          <button class="btn-back" @click="$emit('back-to-menu')">&#9668; MENU</button>
          <div class="screen-title">&#11041; MULTIJOUEUR</div>
        </div>
        <div v-if="!isLoggedIn" class="warn-box">
          &#9888; Vous devez etre connecte pour jouer en multijoueur
        </div>
        <div class="home-choices" :class="{ locked: !isLoggedIn }">
          <button class="choice-btn choice-create" :disabled="!isLoggedIn" @click="view = 'create'">
            <span class="choice-icon">+</span>
            <div class="choice-text">
              <div class="choice-title">CREER UN LOBBY</div>
              <div class="choice-sub">Heberge et configure une partie</div>
            </div>
          </button>
          <button class="choice-btn choice-join" :disabled="!isLoggedIn" @click="view = 'join'">
            <span class="choice-icon">&#8594;</span>
            <div class="choice-text">
              <div class="choice-title">REJOINDRE</div>
              <div class="choice-sub">Entre dans un lobby existant</div>
            </div>
          </button>
        </div>
      </div>

      <!-- CREATE -->
      <div v-else-if="view === 'create'" key="create" class="screen">
        <div class="screen-header">
          <button class="btn-back" @click="view = 'home'">&#9668; RETOUR</button>
          <div class="screen-title">// CREER UN LOBBY</div>
        </div>
        <div class="form-block">
          <div class="form-field">
            <label class="form-label">// NOM DU LOBBY</label>
            <input v-model="cForm.name" class="form-input" maxlength="24" placeholder="NekoZ Arena" />
          </div>
          <div class="form-field">
            <label class="form-label">// MOT DE PASSE (4 chiffres)</label>
            <input v-model="cForm.password" class="form-input" maxlength="4" placeholder="1234"
              @input="cForm.password = cForm.password.replace(/\D/g,'').slice(0,4)" />
          </div>
          <div class="form-field">
            <label class="form-label">// NOMBRE DE JOUEURS MAX</label>
            <div class="btn-row">
              <button v-for="n in [2,3,4]" :key="n" class="sel-btn"
                :class="{ on: cForm.maxPlayers === n }" @click="cForm.maxPlayers = n">{{ n }}</button>
            </div>
          </div>
          <div class="form-field">
            <label class="form-label">// NOMBRE DE GRILLES</label>
            <div class="btn-row">
              <button v-for="n in [1,2,3,4,5]" :key="n" class="sel-btn"
                :class="{ on: cForm.grids === n }" @click="cForm.grids = n">{{ n }}</button>
            </div>
          </div>
          <div v-if="err" class="form-err">&#9888; {{ err }}</div>
          <button class="form-submit" :disabled="busy" @click="createLobby">
            {{ busy ? '&#10227; CREATION...' : '&#9658; CREER LE LOBBY' }}
          </button>
        </div>
      </div>

      <!-- JOIN -->
      <div v-else-if="view === 'join'" key="join" class="screen">
        <div class="screen-header">
          <button class="btn-back" @click="view = 'home'">&#9668; RETOUR</button>
          <div class="screen-title">// REJOINDRE UN LOBBY</div>
        </div>
        <div class="form-block">
          <div class="form-field">
            <label class="form-label">// CODE DU LOBBY (6 caracteres)</label>
            <input v-model="joinCode" class="form-input code-input" maxlength="6" placeholder="ABC123"
              @input="joinCode = joinCode.toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,6)" />
          </div>
          <div class="form-field">
            <label class="form-label">// MOT DE PASSE (4 chiffres)</label>
            <input v-model="joinPass" class="form-input" type="password" maxlength="4" placeholder="&bull;&bull;&bull;&bull;" />
          </div>
          <div v-if="err" class="form-err">&#9888; {{ err }}</div>
          <button class="form-submit" :disabled="busy" @click="joinLobby">
            {{ busy ? '&#10227; CONNEXION...' : '&#9658; REJOINDRE' }}
          </button>
        </div>
      </div>

      <!-- WAITING -->
      <div v-else-if="view === 'waiting'" key="waiting" class="screen">
        <div class="screen-header">
          <button class="btn-back" @click="leaveLobby">&#9668; QUITTER</button>
          <div class="screen-title">// SALLE D'ATTENTE</div>
        </div>
        <div class="lobby-card">
          <div class="lobby-card-name">{{ lobby?.name }}</div>
          <div class="lobby-code-line">
            CODE&nbsp;:&nbsp;<span class="lobby-code">{{ lobbyId }}</span>
            <button class="btn-copy" @click="copyCode">{{ copied ? '&#10003; COPIE' : 'COPIER' }}</button>
          </div>
          <div class="lobby-meta">{{ lobby?.grids }} grille(s) &middot; max {{ lobby?.maxPlayers }} joueurs</div>
        </div>
        <div class="players-block">
          <div class="block-title">// JOUEURS ({{ pCount }}/{{ lobby?.maxPlayers }})</div>
          <div v-for="(p, uid) in lobby?.players" :key="uid" class="p-row">
            <span class="p-dot" :class="{ host: uid === lobby?.hostUid }"></span>
            <span class="p-rank-icon" :style="{ color: getRank(p.elo || 0).color }" :title="getRank(p.elo || 0).label">{{ getRank(p.elo || 0).icon }}</span>
            <span class="p-name">{{ p.pseudo }}</span>
            <span v-if="p.isPatreon" class="p-patron-tag">⭐</span>
            <span v-if="uid === lobby?.hostUid" class="p-host-tag">HOST</span>
            <span class="p-ready" :class="{ yes: p.ready }">{{ p.ready ? '&#10003; PRET' : '&#9203;' }}</span>
          </div>
        </div>
        <div class="wait-actions">
          <button class="btn-ready" :class="{ on: myReady }" @click="toggleReady">
            {{ myReady ? '&#10003; JE SUIS PRET' : '&#9658; SE PREPARER' }}
          </button>
          <button v-if="isHost" class="btn-start" :disabled="!canStart" @click="hostStart">
            &#9889; LANCER
          </button>
        </div>
        <div class="wait-hint">
          <template v-if="!isHost">En attente du host...</template>
          <template v-else-if="!canStart">Tous les joueurs doivent etre prets.</template>
        </div>
      </div>

      <!-- RESULTS -->
      <div v-else-if="view === 'results'" key="results" class="screen results-screen">
        <div class="res-title">&#11041; RESULTATS</div>
        <div class="res-lobby">{{ lobby?.name }}</div>
        <div class="res-meta">{{ lobby?.grids }} grille(s)</div>
        <div class="res-list">
          <div v-for="(r, i) in sortedResults" :key="r.uid"
            class="res-row" :class="['place-' + Math.min(i+1,4), { 'is-me': r.uid === myUid }]">
            <span class="res-medal">{{ ['&#128081;','&#9889;','&#10022;','&middot;'][i] || '&middot;' }}</span>
            <div class="res-info">
              <div class="res-pseudo-row">
                <span class="res-rank-icon" :style="{ color: getRank(r.elo || 0).color }">{{ getRank(r.elo || 0).icon }}</span>
                <span class="res-pseudo">{{ r.pseudo }}</span>
                <span v-if="r.isPatreon" class="res-patron-tag">⭐</span>
              </div>
              <span class="res-detail">
                <template v-if="r.finished">Termine en {{ fmt(r.totalTime) }}</template>
                <template v-else>Grille {{ r.currentGrid }} &mdash; {{ fmt(r.elapsed) }}</template>
              </span>
            </div>
          </div>
        </div>
        <div class="res-actions">
          <button class="res-btn" @click="quitMenu">&#9668; MENU</button>
          <button
            class="res-btn res-restart"
            :class="{ pending: rematchSent && !rematchReady }"
            @click="requestRematch"
          >
            <span v-if="rematchReady">✓ REVANCHE...</span>
            <span v-else-if="rematchSent"><span class="wm-pulse">◈</span> EN ATTENTE...</span>
            <span v-else>&#10226; REJOUER</span>
          </button>
        </div>
      </div>
    </Transition>

    <!-- GAME VIEW -->
    <Transition name="game-fade">
      <div v-if="view === 'playing'" class="game-view">
        <header class="game-hud">
          <div class="hud-left">
            <button class="hud-back" @click="leaveLobby">&#9668; MENU</button>
            <span class="hud-label">SYSTEM_NEKOZ:</span>
            <span class="hud-grid">GRILLE {{ myGrid }}/{{ lobby?.grids }}</span>
          </div>
          <div class="hud-center">
            <span class="hud-title">&#11041; NEKOZ MULTI &#11041;</span>
          </div>
          <div class="hud-right">
            <span class="hud-label">CHRONO:</span>
            <span class="hud-timer" :class="{ 'timer-warning': timeLeft < 120, 'timer-critical': timeLeft < 30 }">
              {{ fmtTime }}
            </span>
          </div>
        </header>
        <div class="mini-scores">
          <div v-for="(p, uid) in lobby?.players" :key="uid"
            class="ms-card" :class="{ me: uid === myUid, done: p.finished }">
            <span class="ms-name">{{ p.pseudo }}</span>
            <span class="ms-g">G{{ p.currentGrid || 1 }}/{{ lobby?.grids }}</span>
            <span v-if="p.finished" class="ms-check">&#10003;</span>
          </div>
        </div>
        <div class="game-inner">
          <NekoZCrossPlayInline
            :key="gridKey"
            :word-database="wordDB"
            :config="gameConfig"
            :grid-seed="currentSeed"
            @grid-done="onGridDone"
          />
        </div>
      </div>
    </Transition>
  </div>
</template>

<script setup>
import { playSfx } from './audioEngine.js'
import { getRank, fmtElo } from './eloSystem.js'
import { avatarSvgToDataUri, getAvatarById } from './avatars.js'
import { ref, computed, onMounted, onBeforeUnmount, defineAsyncComponent } from 'vue'
import { db } from './firebase.js'
import { userStore } from './userStore.js'
import { doc, setDoc, updateDoc, onSnapshot, getDoc, deleteField, serverTimestamp } from 'firebase/firestore'
import WORD_DB from './nekoz-words.json'

const NekoZCrossPlayInline = defineAsyncComponent(() => import('./NekoZCrossPlayInline.vue'))
const emit = defineEmits(['back-to-menu'])
const props = defineProps({ config: { type: Object, default: () => ({}) } })

// BG
const bgCanvas = ref(null)
let matrixInt = null
function initBg() {
  const cv = bgCanvas.value; if (!cv) return
  const ctx = cv.getContext('2d')
  cv.width = window.innerWidth; cv.height = window.innerHeight
  const cols = Math.floor(cv.width / 22)
  const drops = Array.from({ length: cols }, () => Math.random() * -100)
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789<>{}|/\\'
  matrixInt = setInterval(() => {
    ctx.fillStyle = 'rgba(0,8,20,0.055)'; ctx.fillRect(0,0,cv.width,cv.height)
    drops.forEach((y, i) => {
      ctx.fillStyle = Math.random() > 0.97 ? 'rgba(255,215,0,0.18)' : 'rgba(0,242,255,0.05)'
      ctx.font = '13px monospace'
      ctx.fillText(chars[Math.floor(Math.random()*chars.length)], i*22, y*22)
      if (y*22 > cv.height && Math.random() > 0.97) drops[i] = 0
      drops[i] += 0.5
    })
  }, 50)
}

// STATE
const view = ref('home')
const lobby = ref(null)
const lobbyId = ref('')
let unsub = null
const cForm = ref({ name: '', password: '', maxPlayers: 2, grids: 3 })
const joinCode = ref('')
const joinPass = ref('')
const err = ref('')
const busy = ref(false)
const copied = ref(false)
const myReady = ref(false)
// Divide word pool into 3 non-overlapping thirds for 3 grids
// This prevents same words appearing across grids
const WORDS_PER_GRID_SLICE = Math.floor(WORD_DB.length / 3)
const wordDB = computed(() => {
  const grid = myGrid.value
  const start = (grid - 1) * WORDS_PER_GRID_SLICE
  const end   = grid === 3 ? WORD_DB.length : grid * WORDS_PER_GRID_SLICE
  // Return slice + some overlap buffer for crossword generation
  return WORD_DB.slice(start, Math.min(end + 30, WORD_DB.length))
})
const myGrid = ref(1)
const rematchSent = ref(false)
const rematchReady = ref(false)
const timeLeft = ref(1800)
const myElapsed = ref(0)
const gridKey = ref(0)
let cdInt = null
let elInt = null

// COMPUTED
const isLoggedIn = computed(() => !!userStore.user)
const myUid = computed(() => userStore.user?.uid || '')
const myPseudo = computed(() => userStore.profile?.pseudo || 'Joueur')
const isHost = computed(() => lobby.value?.hostUid === myUid.value)
const pCount = computed(() => Object.keys(lobby.value?.players || {}).length)
const canStart = computed(() => {
  const ps = Object.values(lobby.value?.players || {})
  return ps.length >= 2 && ps.every(p => p.ready)
})
const fmtTime = computed(() => {
  const m = Math.floor(timeLeft.value/60).toString().padStart(2,'0')
  const s = (timeLeft.value%60).toString().padStart(2,'0')
  return m + ':' + s
})
const currentSeed = computed(() => (lobby.value?.gridSeeds || [])[myGrid.value - 1] ?? 0)
const gameConfig = computed(() => lobby.value?.gameConfig || props.config)
const sortedResults = computed(() =>
  Object.entries(lobby.value?.players || {})
    .map(([uid, p]) => ({ uid, ...p }))
    .sort((a, b) => {
      if (a.finished && b.finished) return a.totalTime - b.totalTime
      if (a.finished) return -1
      if (b.finished) return 1
      if ((a.currentGrid||1) !== (b.currentGrid||1)) return (b.currentGrid||1) - (a.currentGrid||1)
      return (a.elapsed||0) - (b.elapsed||0)
    })
)

// HELPERS
function genId() {
  return Array.from({length:6}, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(Math.random()*32)]).join('')
}
function fmt(s) {
  if (!s && s !== 0) return '--:--'
  return Math.floor(s/60).toString().padStart(2,'0') + ':' + (s%60).toString().padStart(2,'0')
}
function getDur() {
  return ({easy:2700,normal:1800,hard:1200,hell:600})[gameConfig.value?.difficulty] ?? 1800
}

// CREATE
function avatarDataUri(id) { return avatarSvgToDataUri(getAvatarById(id).svg) }

async function createLobby() {
  err.value = ''
  if (!cForm.value.name.trim()) { err.value = 'Donne un nom au lobby.'; return }
  if (cForm.value.password.length !== 4) { err.value = 'Le mot de passe doit faire 4 chiffres.'; return }
  busy.value = true
  const id = genId()
  try {
    await setDoc(doc(db, 'lobbies', id), {
      name: cForm.value.name.trim(), password: cForm.value.password,
      maxPlayers: cForm.value.maxPlayers, grids: cForm.value.grids,
      hostUid: myUid.value, status: 'waiting', createdAt: serverTimestamp(),
      gridSeeds: [],
      gameConfig: { difficulty: props.config?.difficulty||'normal', categories: props.config?.categories||['gaming','geek','games','console','pokemon'], sfx: props.config?.sfx??true },
      players: { [myUid.value]: { pseudo: myPseudo.value, ready: false, currentGrid: 1, elapsed: 0, finished: false, totalTime: 0 } }
    })
    lobbyId.value = id; myReady.value = false
    subscribeLobby(id); view.value = 'waiting'
  } catch(e) { err.value = 'Erreur creation.'; console.error(e) }
  busy.value = false
}

// JOIN
async function joinLobby() {
  err.value = ''
  if (joinCode.value.length !== 6) { err.value = 'Code invalide (6 caracteres).'; return }
  if (joinPass.value.length !== 4) { err.value = 'Mot de passe invalide (4 chiffres).'; return }
  busy.value = true
  try {
    const snap = await getDoc(doc(db, 'lobbies', joinCode.value))
    if (!snap.exists()) { err.value = 'Lobby introuvable.'; busy.value = false; return }
    const d = snap.data()
    if (d.password !== joinPass.value) { err.value = 'Mot de passe incorrect.'; busy.value = false; return }
    if (d.status !== 'waiting') { err.value = 'Partie deja commencee.'; busy.value = false; return }
    if (Object.keys(d.players||{}).length >= d.maxPlayers) { err.value = 'Lobby complet.'; busy.value = false; return }
    await updateDoc(doc(db,'lobbies',joinCode.value), {
      ['players.'+myUid.value]: { pseudo: myPseudo.value, avatarId: userStore.profile?.avatarId||'cyber_cat', elo: userStore.profile?.elo||0, rank: userStore.profile?.rank||'ghost', isPatreon: userStore.profile?.isPatreon||false, ready: false, currentGrid: 1, elapsed: 0, finished: false, totalTime: 0 }
    })
    lobbyId.value = joinCode.value; myReady.value = false
    subscribeLobby(joinCode.value); view.value = 'waiting'
  } catch(e) { err.value = 'Erreur reseau.'; console.error(e) }
  busy.value = false
}

// SUBSCRIBE
function subscribeLobby(id) {
  if (unsub) unsub()
  unsub = onSnapshot(doc(db,'lobbies',id), snap => {
    if (!snap.exists()) { view.value = 'home'; return }
    lobby.value = snap.data()
    if (lobby.value.status === 'playing' && view.value === 'waiting') launchGame()
    if (lobby.value.status === 'finished' && view.value === 'playing') { stopTimers(); view.value = 'results' }
    // Rematch detection
    if (view.value === 'results' && lobby.value.rematch) {
      const votes = Object.values(lobby.value.rematch || {})
      const total = Object.keys(lobby.value.players || {}).length
      if (votes.filter(v => v).length >= total && total >= 2) {
        rematchReady.value = true
        setTimeout(() => {
          rematchSent.value = false
          rematchReady.value = false
          restartLobby()
        }, 1000)
      } else if (lobby.value.rematch[myUid.value]) {
        rematchSent.value = true
      }
    }
  })
}

async function toggleReady() {
  myReady.value = !myReady.value
  await updateDoc(doc(db,'lobbies',lobbyId.value), { ['players.'+myUid.value+'.ready']: myReady.value })
}

async function hostStart() {
  if (!isHost.value || !canStart.value) return
  const seeds = Array.from({length: lobby.value.grids}, () => Math.floor(Math.random()*999999))
  await updateDoc(doc(db,'lobbies',lobbyId.value), { status:'playing', gridSeeds:seeds, startedAt:serverTimestamp() })
}

function launchGame() {
  myGrid.value = 1; myElapsed.value = 0; timeLeft.value = getDur(); gridKey.value++
  stopTimers()
  cdInt = setInterval(() => { if (timeLeft.value > 0) timeLeft.value-- }, 1000)
  elInt = setInterval(async () => {
    myElapsed.value++
    if (myElapsed.value % 5 === 0) {
      updateDoc(doc(db,'lobbies',lobbyId.value), { ['players.'+myUid.value+'.elapsed']: myElapsed.value }).catch(()=>{})
    }
  }, 1000)
  view.value = 'playing'
}

async function onGridDone() {
  const total = lobby.value?.grids || 3
  if (myGrid.value >= total) {
    stopTimers()
    await updateDoc(doc(db,'lobbies',lobbyId.value), {
      ['players.'+myUid.value+'.finished']: true,
      ['players.'+myUid.value+'.totalTime']: myElapsed.value,
      ['players.'+myUid.value+'.currentGrid']: total,
      ['players.'+myUid.value+'.elapsed']: myElapsed.value,
    })
    const snap = await getDoc(doc(db,'lobbies',lobbyId.value))
    if (Object.values(snap.data().players||{}).every(p => p.finished)) {
      await updateDoc(doc(db,'lobbies',lobbyId.value), { status:'finished' })
    }
    view.value = 'results'
  } else {
    myGrid.value++; gridKey.value++; timeLeft.value = getDur()
    await updateDoc(doc(db,'lobbies',lobbyId.value), {
      ['players.'+myUid.value+'.currentGrid']: myGrid.value,
      ['players.'+myUid.value+'.elapsed']: myElapsed.value,
    })
  }
}

async function leaveLobby() {
  stopTimers()
  if (lobbyId.value && myUid.value) {
    try { await updateDoc(doc(db,'lobbies',lobbyId.value), { ['players.'+myUid.value]: deleteField() }) } catch {}
  }
  if (unsub) { unsub(); unsub = null }
  lobby.value = null; lobbyId.value = ''; view.value = 'home'
}
function quitMenu() { leaveLobby(); emit('back-to-menu') }

async function requestRematch() {
  rematchSent.value = true
  await updateDoc(doc(db, 'lobbies', lobbyId.value), {
    [`rematch.${myUid.value}`]: true
  }).catch(() => {})
}

async function restartLobby() {
  if (!isHost.value) return
  const reset = { rematch: {} }  // clear rematch votes
  Object.keys(lobby.value?.players||{}).forEach(uid => {
    reset['players.'+uid+'.ready'] = false
    reset['players.'+uid+'.currentGrid'] = 1
    reset['players.'+uid+'.elapsed'] = 0
    reset['players.'+uid+'.finished'] = false
    reset['players.'+uid+'.totalTime'] = 0
  })
  await updateDoc(doc(db,'lobbies',lobbyId.value), { ...reset, status:'waiting', gridSeeds:[] })
  myReady.value = false; myGrid.value = 1; myElapsed.value = 0
  view.value = 'waiting'
}

async function copyCode() {
  await navigator.clipboard.writeText(lobbyId.value).catch(()=>{})
  copied.value = true; setTimeout(()=>{ copied.value = false }, 2000)
}
function stopTimers() { clearInterval(cdInt); clearInterval(elInt) }

onMounted(initBg)
onBeforeUnmount(() => { clearInterval(matrixInt); stopTimers(); if (unsub) unsub() })
</script>

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=Orbitron:wght@700;900&family=Share+Tech+Mono&display=swap');
* { box-sizing: border-box; margin: 0; padding: 0; }
.multi-app {
  position: relative; width: 100vw; min-height: 100vh;
  background: #000814; font-family: 'Share Tech Mono', monospace;
  color: #00f2ff; display: flex; align-items: center; justify-content: center;
  overflow: hidden; user-select: none;
}
.bg-canvas { position: fixed; inset: 0; pointer-events: none; z-index: 0; }
.scanlines {
  position: fixed; inset: 0; pointer-events: none; z-index: 1;
  background: repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(0,242,255,0.012) 2px, rgba(0,242,255,0.012) 4px);
}
.screen { position: relative; z-index: 10; width: min(520px, 92vw); display: flex; flex-direction: column; gap: 18px; padding: 16px 0; }
.screen-header { display: flex; align-items: center; gap: 16px; }
.btn-back { background: none; border: 1px solid #00f2ff33; color: #00f2ff66; font-family: inherit; font-size: 0.7rem; letter-spacing: 2px; padding: 7px 12px; cursor: pointer; border-radius: 2px; transition: all 0.2s; }
.btn-back:hover { border-color: #00f2ff; color: #00f2ff; }
.screen-title { font-family: 'Orbitron', sans-serif; font-size: 0.85rem; color: #ffd700; letter-spacing: 3px; }
.warn-box { font-size: 0.7rem; color: #ff4466; border: 1px solid #ff004433; background: #ff000808; padding: 10px 14px; border-radius: 2px; text-align: center; }
.home-choices { display: flex; flex-direction: column; gap: 12px; }
.home-choices.locked { opacity: 0.35; pointer-events: none; }
.choice-btn { display: flex; align-items: center; gap: 18px; padding: 18px 20px; background: none; border: 1px solid; font-family: inherit; cursor: pointer; border-radius: 3px; transition: all 0.2s; text-align: left; }
.choice-create { border-color: #00f2ff33; }
.choice-create:hover { border-color: #00f2ff; background: #00f2ff08; box-shadow: 0 0 18px #00f2ff18; }
.choice-join { border-color: #ffd70033; }
.choice-join:hover { border-color: #ffd700; background: #ffd70008; box-shadow: 0 0 18px #ffd70018; }
.choice-icon { font-size: 1.6rem; width: 36px; text-align: center; color: #00f2ff; }
.choice-join .choice-icon { color: #ffd700; }
.choice-title { font-size: 0.82rem; letter-spacing: 3px; color: #c0e8f0; margin-bottom: 3px; }
.choice-sub { font-size: 0.6rem; color: #446; letter-spacing: 1px; }
.form-block { display: flex; flex-direction: column; gap: 14px; }
.form-field { display: flex; flex-direction: column; gap: 5px; }
.form-label { font-size: 0.6rem; letter-spacing: 2px; color: #00f2ff88; }
.form-input { background: #000d1a; border: 1px solid #00f2ff2a; color: #e0f8ff; font-family: inherit; font-size: 0.9rem; padding: 9px 12px; border-radius: 2px; outline: none; width: 100%; transition: border-color 0.2s; }
.form-input:focus { border-color: #00f2ff; }
.form-input::placeholder { color: #334; }
.code-input { text-transform: uppercase; letter-spacing: 8px; text-align: center; font-size: 1.2rem; }
.btn-row { display: flex; gap: 8px; }
.sel-btn { padding: 8px 16px; background: none; border: 1px solid #00f2ff1a; color: #446; font-family: inherit; font-size: 0.8rem; cursor: pointer; border-radius: 2px; transition: all 0.15s; }
.sel-btn.on { border-color: #00f2ff; color: #00f2ff; background: #00f2ff0d; }
.sel-btn:hover:not(.on) { border-color: #00f2ff44; color: #00f2ff66; }
.form-err { font-size: 0.68rem; color: #ff4466; border: 1px solid #ff004433; background: #ff00000a; padding: 7px 10px; border-radius: 2px; }
.form-submit { padding: 12px; background: none; border: 1px solid #00f2ff; color: #00f2ff; font-family: inherit; font-size: 0.78rem; letter-spacing: 3px; cursor: pointer; border-radius: 2px; transition: all 0.2s; margin-top: 4px; }
.form-submit:hover:not(:disabled) { background: #00f2ff; color: #000814; box-shadow: 0 0 18px #00f2ff44; }
.form-submit:disabled { opacity: 0.4; cursor: not-allowed; }
.lobby-card { border: 1px solid #00f2ff18; background: #000d1a; padding: 14px 16px; border-radius: 3px; }
.lobby-card-name { font-family: 'Orbitron', sans-serif; font-size: 0.95rem; color: #ffd700; letter-spacing: 3px; margin-bottom: 8px; }
.lobby-code-line { display: flex; align-items: center; gap: 10px; font-size: 0.68rem; color: #446; margin-bottom: 5px; }
.lobby-code { color: #00f2ff; letter-spacing: 8px; font-size: 0.95rem; }
.btn-copy { background: none; border: 1px solid #00f2ff2a; color: #00f2ff55; font-family: inherit; font-size: 0.58rem; padding: 2px 7px; cursor: pointer; border-radius: 2px; transition: all 0.2s; }
.btn-copy:hover { border-color: #00f2ff; color: #00f2ff; }
.lobby-meta { font-size: 0.6rem; color: #334; letter-spacing: 1px; }
.players-block { display: flex; flex-direction: column; gap: 6px; }
.block-title { font-size: 0.6rem; color: #446; letter-spacing: 2px; margin-bottom: 2px; }
.p-row { display: flex; align-items: center; gap: 10px; padding: 9px 12px; border: 1px solid #ffffff06; background: #000d1a; border-radius: 2px; }
.p-dot { width: 7px; height: 7px; border-radius: 50%; background: #00f2ff33; flex-shrink: 0; }
.p-dot.host { background: #ffd700; box-shadow: 0 0 8px #ffd70077; }
.p-name { flex: 1; color: #b0d8e0; font-size: 0.8rem; }
.p-host-tag { font-size: 0.52rem; color: #ffd700; border: 1px solid #ffd70033; padding: 1px 4px; border-radius: 2px; }
.p-ready { font-size: 0.65rem; color: #334; }
.p-ready.yes { color: #00ffaa; }
.wait-actions { display: flex; gap: 10px; }
.btn-ready { flex: 1; padding: 11px; background: none; border: 1px solid #446; color: #446; font-family: inherit; font-size: 0.72rem; letter-spacing: 2px; cursor: pointer; border-radius: 2px; transition: all 0.2s; }
.btn-ready.on { border-color: #00ffaa; color: #00ffaa; background: #00ffaa0a; }
.btn-ready:hover:not(.on) { border-color: #00f2ff44; color: #00f2ff66; }
.btn-start { flex: 1; padding: 11px; background: none; border: 1px solid #ffd700; color: #ffd700; font-family: inherit; font-size: 0.72rem; letter-spacing: 2px; cursor: pointer; border-radius: 2px; transition: all 0.2s; }
.btn-start:hover:not(:disabled) { background: #ffd700; color: #000814; box-shadow: 0 0 16px #ffd70044; }
.btn-start:disabled { opacity: 0.3; cursor: not-allowed; }
.wait-hint { font-size: 0.6rem; color: #334; text-align: center; letter-spacing: 1px; min-height: 14px; }
.results-screen { align-items: center; text-align: center; }
.res-title { font-family: 'Orbitron', sans-serif; font-size: 1.4rem; color: #ffd700; letter-spacing: 5px; text-shadow: 0 0 24px #ffd70055; }
.res-lobby { font-family: 'Orbitron', sans-serif; font-size: 0.75rem; color: #00f2ff77; letter-spacing: 2px; }
.res-meta { font-size: 0.6rem; color: #334; letter-spacing: 1px; }
.res-list { width: 100%; display: flex; flex-direction: column; gap: 8px; margin: 8px 0; }
.res-row { display: flex; align-items: center; gap: 12px; padding: 12px 16px; border: 1px solid #ffffff08; border-radius: 3px; }
.place-1 { border-color: #ffd70044; background: #ffd70008; }
.place-2 { border-color: #00f2ff33; }
.place-3 { border-color: #00ffaa22; }
.is-me { outline: 1px solid #00f2ff55; }
.res-medal { font-size: 1rem; width: 28px; text-align: center; }
.res-info { flex: 1; display: flex; flex-direction: column; align-items: flex-start; gap: 2px; }
.res-pseudo { color: #c0e8f0; font-size: 0.82rem; letter-spacing: 1px; }
.res-detail { font-size: 0.68rem; color: #446; }
.res-row.place-1 .res-detail { color: #00ffaa; }
.res-actions { display: flex; gap: 10px; }
.res-btn { padding: 11px 22px; background: none; border: 1px solid #00f2ff33; color: #00f2ff66; font-family: inherit; font-size: 0.72rem; letter-spacing: 2px; cursor: pointer; border-radius: 2px; transition: all 0.2s; }
.res-btn:hover { border-color: #00f2ff; color: #00f2ff; }
.res-restart { border-color: #ffd70033; color: #ffd70066; }
.res-restart:hover { border-color: #ffd700; color: #ffd700; }
.game-view { position: fixed; inset: 0; z-index: 20; background: #000814; display: flex; flex-direction: column; }
.game-hud {
  position: relative; z-index: 10;
  display: flex; justify-content: space-between; align-items: center;
  padding: 10px 24px;
  border-bottom: 1px solid rgba(0,242,255,0.3);
  background: rgba(0,8,20,0.9); backdrop-filter: blur(8px); flex-shrink: 0;
}
.hud-left, .hud-right { display: flex; align-items: center; gap: 8px; font-size: 13px; }
.hud-label { color: rgba(0,242,255,0.5); }
.hud-back {
  background: transparent; border: 1px solid rgba(0,242,255,0.2);
  color: rgba(0,242,255,0.5); padding: 4px 10px;
  font-family: 'Share Tech Mono', monospace; font-size: 11px;
  letter-spacing: 1px; cursor: pointer; transition: all 0.2s;
}
.hud-back:hover { border-color: #ff0055; color: #ff0055; }
.hud-grid { color: #00ffaa; font-weight: bold; font-size: 15px; }
.hud-center { display: flex; align-items: center; }
.hud-title {
  font-family: 'Orbitron', sans-serif; font-size: 18px; font-weight: 900;
  color: #00f2ff; text-shadow: 0 0 20px #00f2ff, 0 0 40px rgba(0,242,255,0.4); letter-spacing: 3px;
}
.hud-timer {
  font-family: 'Orbitron', sans-serif; font-size: 20px; font-weight: 700;
  color: #00ffaa; text-shadow: 0 0 10px #00ffaa; letter-spacing: 2px; transition: color 0.3s;
}
.timer-warning { color: #ffaa00 !important; text-shadow: 0 0 10px #ffaa00 !important; }
.timer-critical { color: #ff0055 !important; text-shadow: 0 0 10px #ff0055 !important; animation: blink 0.5s infinite; }
@keyframes blink { 0%,100%{opacity:1} 50%{opacity:0.3} }
.mini-scores { display: flex; gap: 6px; padding: 6px 14px; border-bottom: 1px solid #ffffff05; background: #000d1a; overflow-x: auto; flex-shrink: 0; }
.ms-card { display: flex; flex-direction: column; align-items: center; padding: 4px 10px; border: 1px solid #00f2ff18; border-radius: 2px; min-width: 64px; }
.ms-card.me { border-color: #00f2ff44; background: #00f2ff08; }
.ms-card.done { border-color: #00ffaa44; }
.ms-name { font-size: 0.58rem; color: #7aa; letter-spacing: 1px; }
.ms-g { font-size: 0.68rem; color: #00f2ff; margin-top: 1px; }
.ms-check { font-size: 0.6rem; color: #00ffaa; }
.game-inner { flex: 1; overflow: hidden; display: flex; flex-direction: column; min-height: 0; }
.page-enter-active, .page-leave-active { transition: all 0.22s ease; }
.page-enter-from, .page-leave-to { opacity: 0; transform: translateY(8px); }
.game-fade-enter-active, .game-fade-leave-active { transition: opacity 0.25s ease; }
.game-fade-enter-from, .game-fade-leave-to { opacity: 0; }

/* RANK IN LOBBY */
.p-rank-icon { font-size: 14px; margin-right: 2px; }
.res-pseudo-row { display: flex; align-items: center; gap: 6px; }
.res-rank-icon { font-size: 16px; }


.p-patron-tag { font-size: 11px; margin-left: 2px; }
.res-patron-tag { font-size: 13px; }


.res-restart.pending { opacity: 0.7; }
.wm-pulse { animation: pulse 1.2s ease-in-out infinite; display: inline-block; }
@keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.2} }
</style>
