<template>
  <div class="wm-game-app">
    <canvas ref="bgCanvas" class="wm-bg-canvas"></canvas>

    <!-- ══ LOBBY SCREEN ══ -->
    <div v-if="phase === 'lobby'" class="wm-lobby-screen">
      <div class="wm-lobby-box">
        <div class="wm-lb-title">// NEKOZ WORDMIND //</div>

        <!-- Waiting for opponent -->
        <div v-if="!lobbyReady" class="wm-lb-waiting">
          <div class="wm-lb-code-label">CODE DE LA SALLE</div>
          <div class="wm-lb-code">{{ isQuickPlay ? 'QUICKPLAY' : lobbyId }}</div>
          <div class="wm-lb-status">
            <span class="wm-pulse">◈</span> {{ isQuickPlay ? 'RECHERCHE D\'UN ADVERSAIRE...' : 'EN ATTENTE D\'UN ADVERSAIRE...' }}
          </div>
          <div class="wm-players-row">
            <div class="wm-player-slot" :class="{ filled: !!mySlot }">
              <span class="wm-slot-icon">{{ mySlot?.avatar || '◈' }}</span>
              <span class="wm-slot-name">{{ mySlot?.pseudo || 'Vous' }}</span>
              <span class="wm-slot-ready">● PRÊT</span>
            </div>
            <div class="wm-vs">VS</div>
            <div class="wm-player-slot" :class="{ filled: !!opponentSlot }">
              <span class="wm-slot-icon">{{ opponentSlot?.avatar || '?' }}</span>
              <span class="wm-slot-name">{{ opponentSlot?.pseudo || 'En attente...' }}</span>
              <span v-if="opponentSlot" class="wm-slot-ready">● PRÊT</span>
            </div>
          </div>
          <button class="wm-btn-leave" @click="leaveLobby">✕ QUITTER</button>
        </div>

        <!-- Both ready — countdown -->
        <div v-else class="wm-lb-countdown">
          <div class="wm-cd-text">MATCH TROUVÉ !</div>
          <div class="wm-cd-num">{{ countdown }}</div>
          <div class="wm-cd-sub">Préparation en cours...</div>
        </div>
      </div>
    </div>

    <!-- ══ GAME SCREEN ══ -->
    <div v-else-if="phase === 'game'" class="wm-game-screen">

      <!-- Header -->
      <div class="wm-game-header">
        <div class="wm-header-left">
          <span class="wm-round-label">ROUND {{ currentRound }}/10</span>
          <span class="wm-role-badge" :class="myRole">
            {{ myRole === 'giver' ? '💬 TU FAIS DEVINER' : '🔍 TU DEVINES' }}
          </span>
        </div>
        <div class="wm-header-center">
          <span class="wm-round-info">ROUND {{ currentRound }}/10</span>
        </div>
        <div class="wm-header-right">
          <div class="wm-score-mini">
            <span class="wm-score-me">{{ myScore }} pts</span>
            <span class="wm-score-sep">·</span>
            <span class="wm-score-op">{{ opScore }} pts</span>
          </div>
        </div>
      </div>

      <!-- GIVER VIEW -->
      <div v-if="myRole === 'giver'" class="wm-giver-area">
        <div class="wm-word-to-guess">
          <div class="wm-wtg-label">MOT À FAIRE DEVINER</div>
          <div class="wm-wtg-word">{{ currentWord }}</div>
          <div class="wm-wtg-cat">{{ currentWordHint }}</div>
        </div>

        <!-- Chat history -->
        <div class="wm-chat-area" ref="chatArea">
          <div
            v-for="(msg, i) in chatMessages"
            :key="i"
            class="wm-msg"
            :class="msg.type"
          >
            <span class="wm-msg-author">{{ msg.author }}</span>
            <span class="wm-msg-text">{{ msg.text }}</span>
            <span v-if="msg.result" class="wm-msg-result" :class="msg.result">
              {{ msg.result === 'correct' ? '✓ TROUVÉ !' : '✗ RATÉ' }}
            </span>
          </div>
          <div v-if="opponentTyping" class="wm-typing">
            <span class="wm-pulse">◈</span> {{ opponentName }} devine...
          </div>
        </div>

        <!-- Hint input -->
        <div class="wm-input-area" v-if="!roundOver">
          <div class="wm-hint-counter">
            INDICE {{ hintsGiven + 1 }}/5
            <span class="wm-pts-preview">→ {{ 5 - hintsGiven }} pts si trouvé</span>
          </div>
          <div class="wm-input-row">
            <input
              v-model="hintInput"
              class="wm-input"
              :placeholder="'INDICE ' + (hintsGiven + 1) + '...'"
              @keyup.enter="sendHint"
              :disabled="waitingForGuess || hintsGiven >= 5"
              maxlength="60"
              ref="hintInputRef"
            />
            <button
              class="wm-btn-send"
              @click="sendHint"
              :disabled="!hintInput.trim() || waitingForGuess || hintsGiven >= 5"
            >▶ ENVOYER</button>
          </div>
          <div v-if="waitingForGuess" class="wm-waiting-guess">
            <span class="wm-pulse">◈</span> En attente de la réponse...
          </div>
          <div v-if="hintsGiven >= 5 && !roundOver" class="wm-no-more-hints">
            ⚠ Plus d'indices — le devineur a épuisé ses chances
          </div>
        </div>

        <!-- Round result -->
        <div v-if="roundOver" class="wm-round-result">
          <div v-if="roundResult === 'correct'" class="wm-result-win">
            ✦ TROUVÉ en {{ hintsGiven }} indice{{ hintsGiven > 1 ? 's' : '' }} !
            <span class="wm-pts-earned">+{{ roundPoints }} pts</span>
          </div>
          <div v-else class="wm-result-fail">
            ✗ Non trouvé — le mot était <strong>{{ currentWord }}</strong>
            <span class="wm-pts-earned">+0 pts</span>
          </div>
          <div class="wm-next-countdown">
            <div class="wm-cd-bar">
              <div class="wm-cd-fill" :style="{ width: ((3 - nextRoundCd) / 3 * 100) + '%' }"></div>
            </div>
            <span class="wm-cd-text">Prochain round dans {{ nextRoundCd }}s...</span>
          </div>
        </div>
      </div>

      <!-- GUESSER VIEW -->
      <div v-else class="wm-guesser-area">
        <div class="wm-guess-header">
          <div class="wm-gh-label">MOT À DEVINER</div>
          <div class="wm-word-blanks">
            <span
              v-for="(ch, i) in currentWordLetters"
              :key="i"
              class="wm-blank"
            >_</span>
            <span class="wm-word-len">({{ currentWordLetters.length }} lettres)</span>
          </div>
        </div>

        <!-- Chat -->
        <div class="wm-chat-area" ref="chatArea">
          <div
            v-for="(msg, i) in chatMessages"
            :key="i"
            class="wm-msg"
            :class="msg.type"
          >
            <span class="wm-msg-author">{{ msg.author }}</span>
            <span class="wm-msg-text">{{ msg.text }}</span>
            <span v-if="msg.result" class="wm-msg-result" :class="msg.result">
              {{ msg.result === 'correct' ? '✓ TROUVÉ !' : '✗ RATÉ' }}
            </span>
          </div>
          <div v-if="giverTyping" class="wm-typing">
            <span class="wm-pulse">◈</span> {{ giverName }} prépare un indice...
          </div>
        </div>

        <!-- Guess input — only active when a hint was just received -->
        <div class="wm-input-area" v-if="!roundOver">
          <div v-if="canGuess" class="wm-guess-prompt">
            <div class="wm-hint-counter">
              TENTATIVE sur l'indice {{ hintsGiven }}/5
              <span class="wm-think-timer" :class="{ danger: thinkTimer <= 10 }">{{ thinkTimer }}s</span>
            </div>
            <div class="wm-input-row">
              <input
                v-model="guessInput"
                class="wm-input"
                placeholder="VOTRE RÉPONSE..."
                @keyup.enter="sendGuess"
                maxlength="40"
                ref="guessInputRef"
              />
              <button class="wm-btn-send" @click="sendGuess" :disabled="!guessInput.trim()">
                ▶ VALIDER
              </button>
            </div>
          </div>
          <div v-else class="wm-waiting-hint">
            <span class="wm-pulse">◈</span> Attends l'indice de {{ giverName }}...
          </div>
        </div>

        <!-- Round result -->
        <div v-if="roundOver" class="wm-round-result">
          <div v-if="roundResult === 'correct'" class="wm-result-win">
            ✦ BIEN JOUÉ — {{ opponentName }} a trouvé !
            <span class="wm-pts-earned">+{{ roundPoints }} pts pour lui</span>
          </div>
          <div v-else class="wm-result-fail">
            ✗ Pas trouvé — le mot était <strong>{{ currentWord }}</strong>
          </div>
          <div class="wm-next-countdown">
            <div class="wm-cd-bar">
              <div class="wm-cd-fill" :style="{ width: ((3 - nextRoundCd) / 3 * 100) + '%' }"></div>
            </div>
            <span class="wm-cd-text">Prochain round dans {{ nextRoundCd }}s...</span>
          </div>
        </div>
      </div>

    </div>

    <!-- ══ RESULTS SCREEN ══ -->
    <div v-else-if="phase === 'results'" class="wm-results-screen">
      <div class="wm-results-box">
        <div class="wm-res-title">// FIN DE PARTIE //</div>

        <div class="wm-res-winner" v-if="myScore !== opScore">
          <span v-if="myScore > opScore" class="wm-win">🏆 VICTOIRE !</span>
          <span v-else class="wm-lose">💀 DÉFAITE</span>
        </div>
        <div v-else class="wm-res-winner">
          <span class="wm-draw">⚡ ÉGALITÉ !</span>
        </div>

        <div class="wm-res-scores">
          <div class="wm-res-player" :class="{ winner: myScore > opScore }">
            <span class="wm-rp-name">{{ myName }}</span>
            <span class="wm-rp-score">{{ myScore }}</span>
            <span class="wm-rp-label">pts</span>
          </div>
          <div class="wm-res-vs">VS</div>
          <div class="wm-res-player" :class="{ winner: opScore > myScore }">
            <span class="wm-rp-name">{{ opponentName }}</span>
            <span class="wm-rp-score">{{ opScore }}</span>
            <span class="wm-rp-label">pts</span>
          </div>
        </div>

        <!-- Round by round breakdown -->
        <div class="wm-res-breakdown">
          <div class="wm-bd-title">DÉTAIL DES ROUNDS</div>
          <div
            v-for="(r, i) in roundHistory"
            :key="i"
            class="wm-bd-row"
          >
            <span class="wm-bd-num">R{{ i + 1 }}</span>
            <span class="wm-bd-word">{{ r.word }}</span>
            <span class="wm-bd-hints">{{ r.hints }} indice{{ r.hints > 1 ? 's' : '' }}</span>
            <span class="wm-bd-pts" :class="r.pts > 0 ? 'pts-good' : 'pts-zero'">
              +{{ r.pts }} pts
            </span>
          </div>
        </div>

        <div class="wm-res-actions">
          <button class="wm-btn-primary" @click="emit('back-to-menu')">
            ← MENU
          </button>
          <button
            class="wm-btn-rematch"
            :class="{ pending: rematchSent && !rematchReady }"
            @click="requestRematch"
          >
            <span v-if="rematchReady">✓ REVANCHE EN COURS...</span>
            <span v-else-if="rematchSent"><span class="wm-pulse">◈</span> EN ATTENTE...</span>
            <span v-else>↺ REVANCHE</span>
          </button>
        </div>
      </div>
    </div>

  </div>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount, nextTick, watch } from 'vue'
import { db } from './firebase.js'
import {
  doc, setDoc, updateDoc, onSnapshot, serverTimestamp, getDoc, deleteDoc,
  collection, query, where, getDocs, limit
} from 'firebase/firestore'
import { userStore, saveWordMindResult } from './userStore.js'
import WORD_DB from './nekoz-words.json'
import { notifVictory } from './notifStore.js'
import { startWarmMusic, stopWarmMusic, playWarmSfx } from './warmAudioEngine.js'

const props = defineProps({
  config: { type: Object, default: () => ({}) }
})
const emit = defineEmits(['back-to-menu'])

// ── REFS ──────────────────────────────────────────────────────
const bgCanvas    = ref(null)
const chatArea    = ref(null)
const hintInputRef  = ref(null)
const guessInputRef = ref(null)

const phase         = ref('lobby')   // lobby | game | results
const lobbyId       = ref('')
const isHost        = ref(false)
const isQuickPlay   = ref(false)
const lobbyReady    = ref(false)
const countdown     = ref(3)

const currentRound  = ref(1)        // 1–10
const myRole        = ref('giver')  // giver | guesser (alternates each round)
const currentWord   = ref('')
const currentWordHint = ref('')
const hintsGiven    = ref(0)
const waitingForGuess = ref(false)
const canGuess      = ref(false)
const thinkTimer    = ref(0)   // countdown after receiving hint
let thinkInterval   = null
const roundOver     = ref(false)
const nextRoundCd   = ref(0)  // countdown before auto next round
let   nextRoundInt  = null
const roundResult   = ref('')       // 'correct' | 'fail'
const roundPoints   = ref(0)
const roundHistory  = ref([])

const hintInput   = ref('')
const guessInput  = ref('')
const chatMessages  = ref([])
const giverTyping   = ref(false)
const opponentTyping = ref(false)

const myScore   = ref(0)
const opScore   = ref(0)

// Player info
const myUid       = computed(() => userStore.user?.uid || 'guest_' + Math.random().toString(36).slice(2,8))
const myName      = computed(() => userStore.profile?.pseudo || 'Joueur')
const opponentName  = ref('Adversaire')
const giverName   = ref('')

let mySlot      = ref(null)
let opponentSlot  = ref(null)

let unsubLobby  = null
let countdownInt  = null
let animFrame   = null

const TOTAL_ROUNDS = 10

// ── INIT ──────────────────────────────────────────────────────
onMounted(() => {
  initBg()
  if (props.config.mode === 'join') {
    joinLobby(props.config.code)
  } else if (props.config.mode === 'quickplay') {
    findOrCreateLobby()
  } else {
    createLobby()
  }
})

onBeforeUnmount(() => {
  if (thinkInterval) clearInterval(thinkInterval)
  if (nextRoundInt) clearInterval(nextRoundInt)
  if (unsubLobby) unsubLobby()
  if (countdownInt) clearInterval(countdownInt)
  if (animFrame) cancelAnimationFrame(animFrame)
})

// ── LOBBY ──────────────────────────────────────────────────────
async function findOrCreateLobby() {
  // Look for open quickplay lobbies waiting for an opponent
  try {
    const q = query(
      collection(db, 'wm_lobbies'),
      where('status', '==', 'waiting'),
      where('isQuickPlay', '==', true),
      limit(5)
    )
    const snap = await getDocs(q)
    // Find a lobby that isn't our own
    const available = snap.docs.find(d => d.data().host !== myUid.value)
    if (available) {
      // Join existing quickplay lobby
      await joinLobby(available.id)
      return
    }
  } catch(e) {
    console.warn('QuickPlay search error:', e)
  }
  // No lobby found — create one and wait
  createLobby(true)  // quickPlay=true
}

function genCode() {
  return Math.random().toString(36).slice(2, 8).toUpperCase()
}

async function createLobby(quickPlay = false) {
  const code = quickPlay ? genCode() : (props.config.code || genCode())
  lobbyId.value = code
  isHost.value = true
  isQuickPlay.value = quickPlay

  const me = {
    uid: myUid.value,
    pseudo: myName.value,
    avatar: userStore.profile?.avatar || '◈',
    score: 0,
  }
  mySlot.value = me

  await setDoc(doc(db, 'wm_lobbies', code), {
    host: myUid.value,
    hostData: me,
    guestData: null,
    status: 'waiting',          // waiting | starting | playing | done
    isQuickPlay: quickPlay,
    currentRound: 1,
    currentWord: '',
    currentWordHint: '',
    hintsGiven: 0,
    chat: [],
    giverUid: myUid.value,      // host goes first as giver
    waitingForGuess: false,
    roundOver: false,
    roundResult: '',
    scores: { [myUid.value]: 0 },
    createdAt: serverTimestamp(),
  })

  subscribeToLobby(code)
}

async function joinLobby(code) {
  lobbyId.value = code
  isHost.value = false

  const me = {
    uid: myUid.value,
    pseudo: myName.value,
    avatar: userStore.profile?.avatar || '◈',
    score: 0,
  }
  mySlot.value = me

  await updateDoc(doc(db, 'wm_lobbies', code), {
    guestData: me,
    status: 'starting',
    [`scores.${myUid.value}`]: 0,
  })

  subscribeToLobby(code)
}

async function leaveLobby() {
  if (unsubLobby) unsubLobby()
  if (isHost.value) {
    await deleteDoc(doc(db, 'wm_lobbies', lobbyId.value)).catch(() => {})
  }
  emit('back-to-menu')
}

// ── LOBBY SUBSCRIPTION ────────────────────────────────────────
function subscribeToLobby(code) {
  unsubLobby = onSnapshot(doc(db, 'wm_lobbies', code), (snap) => {
    if (!snap.exists()) { emit('back-to-menu'); return }
    const d = snap.data()

    // Update opponent slot
    if (isHost.value && d.guestData) {
      opponentSlot.value = d.guestData
      opponentName.value = d.guestData.pseudo
    } else if (!isHost.value && d.hostData) {
      opponentSlot.value = d.hostData
      opponentName.value = d.hostData.pseudo
    }

    // Lobby ready → countdown
    if (d.status === 'starting' && !lobbyReady.value) {
      lobbyReady.value = true
      startCountdown()
    }

    // Game is live
    if (d.status === 'playing') {
      syncGameState(d)
    }

    // Check rematch status
    if (d.status === 'done' && d.rematch) {
      const keys = Object.keys(d.rematch || {})
      const bothWant = keys.length >= 2 && keys.every(k => d.rematch[k])
      if (bothWant && !rematchReady.value) {
        rematchReady.value = true
        setTimeout(() => rematch(), 1000)
      } else if (keys.includes(myUid.value)) {
        rematchSent.value = true
      }
    }

    if (d.status === 'done') {
      // Save result
      saveWordMindResult(myScore.value, opScore.value, roundHistory.value).catch(() => {})
      phase.value = 'results'
    }
  })
}

function startCountdown() {
  countdown.value = 3
  countdownInt = setInterval(() => {
    countdown.value--
    if (countdown.value <= 0) {
      clearInterval(countdownInt)
      if (isHost.value) startGame()
    }
  }, 1000)
}

// ── GAME START ─────────────────────────────────────────────────
async function startGame() {
  const word = pickWord()
  await updateDoc(doc(db, 'wm_lobbies', lobbyId.value), {
    status: 'playing',
    currentRound: 1,
    currentWord: word.word,
    currentWordHint: word.hint,
    hintsGiven: 0,
    chat: [],
    giverUid: myUid.value,   // host is giver on odd rounds (1,3,5,7,9)
    waitingForGuess: false,
    roundOver: false,
    roundResult: '',
  })
}

// ── SYNC GAME STATE ────────────────────────────────────────────
function syncGameState(d) {
  if (phase.value !== 'game') {
    phase.value = 'game'
  }

  currentRound.value  = d.currentRound
  currentWord.value   = d.currentWord
  currentWordHint.value = d.currentWordHint
  hintsGiven.value    = d.hintsGiven
  waitingForGuess.value = d.waitingForGuess
  // Track round completion for history (both players)
  if (d.roundOver && !roundOver.value && d.currentWord) {
    // Only add to history if not already there
    const alreadyLogged = roundHistory.value.some(r => r.word === d.currentWord && r.round === d.currentRound)
    if (!alreadyLogged) {
      roundHistory.value.push({
        round: d.currentRound,
        word: d.currentWord,
        hints: d.hintsGiven || 0,
        pts: d.roundPoints || 0,
      })
    }
  }
  // Start auto-next-round countdown when round ends
  if (d.roundOver && !roundOver.value) {
    nextRoundCd.value = 3
    if (nextRoundInt) clearInterval(nextRoundInt)
    nextRoundInt = setInterval(() => {
      nextRoundCd.value--
      if (nextRoundCd.value <= 0) {
        clearInterval(nextRoundInt)
        if (isHost.value) nextRound()
      }
    }, 1000)
  }
  roundOver.value     = d.roundOver
  roundResult.value   = d.roundResult
  roundPoints.value   = d.roundPoints || 0

  // Determine roles: giverUid is in the doc
  myRole.value = d.giverUid === myUid.value ? 'giver' : 'guesser'
  giverName.value = d.giverUid === myUid.value ? myName.value : opponentName.value

  // canGuess: guesser can respond when a new hint arrived and not yet waiting
  const newCanGuess = myRole.value === 'guesser' && d.waitingForGuess && !d.roundOver
  if (newCanGuess && !canGuess.value) {
    // New hint received — start think timer
    thinkTimer.value = 30
    if (thinkInterval) clearInterval(thinkInterval)
    thinkInterval = setInterval(() => {
      thinkTimer.value--
      if (thinkTimer.value <= 0) clearInterval(thinkInterval)
    }, 1000)
  }
  canGuess.value = newCanGuess

  // Scores
  const scores = d.scores || {}
  myScore.value = scores[myUid.value] || 0
  const opUid = Object.keys(scores).find(k => k !== myUid.value)
  opScore.value = opUid ? (scores[opUid] || 0) : 0

  // Chat
  chatMessages.value = d.chat || []
  nextTick(() => scrollChat())

  // Typing indicators
  giverTyping.value = d.giverTyping || false
  opponentTyping.value = d.guesserTyping || false

  // Focus input
  nextTick(() => {
    if (myRole.value === 'giver' && !d.waitingForGuess && !d.roundOver) {
      hintInputRef.value?.focus()
    }
    if (myRole.value === 'guesser' && canGuess.value) {
      guessInputRef.value?.focus()
    }
  })
}



// ── SEND HINT ─────────────────────────────────────────────────
async function sendHint() {
  const hint = hintInput.value.trim()
  if (!hint || waitingForGuess.value || hintsGiven.value >= 5) return

  hintInput.value = ''
  playWarmSfx('hint')
  const newHintsGiven = hintsGiven.value + 1

  const msg = {
    type: 'hint',
    author: myName.value,
    text: `💬 ${hint}`,
    result: null,
  }

  await updateDoc(doc(db, 'wm_lobbies', lobbyId.value), {
    hintsGiven: newHintsGiven,
    waitingForGuess: true,
    chat: [...chatMessages.value, msg],
    giverTyping: false,
  })
}

// ── SEND GUESS ────────────────────────────────────────────────
async function sendGuess() {
  const guess = guessInput.value.trim().toUpperCase()
  if (!guess) return
  guessInput.value = ''

  const correct = guess === currentWord.value.toUpperCase()
  playWarmSfx(correct ? 'correct' : 'wrong')
  const pts = correct ? (6 - hintsGiven.value) : 0  // 5 pts for 1st hint, 1 pt for 5th
  const msg = {
    type: correct ? 'guess-correct' : 'guess-wrong',
    author: myName.value,
    text: `🔍 ${guess}`,
    result: correct ? 'correct' : 'wrong',
  }

  const chat = [...chatMessages.value, msg]

  if (correct || hintsGiven.value >= 5) {
    // Round ends
    const scores = {}
    scores[`scores.${myUid.value}`] = myScore.value + pts

    await updateDoc(doc(db, 'wm_lobbies', lobbyId.value), {
      ...scores,
      roundOver: true,
      roundResult: correct ? 'correct' : 'fail',
      roundPoints: pts,
      waitingForGuess: false,
      chat,
    })
  } else {
    // Wrong guess — giver can send another hint
    await updateDoc(doc(db, 'wm_lobbies', lobbyId.value), {
      waitingForGuess: false,
      chat,
      guesserTyping: false,
    })
  }
}

// ── NEXT ROUND ────────────────────────────────────────────────
async function nextRound() {
  if (!isHost.value) return
  roundOver.value = false

  const next = currentRound.value + 1

  // Save to history
  roundHistory.value.push({
    word: currentWord.value,
    hints: hintsGiven.value,
    pts: roundPoints.value,
  })

  if (next > TOTAL_ROUNDS) {
    await updateDoc(doc(db, 'wm_lobbies', lobbyId.value), { status: 'done' })
    return
  }

  // Alternate giver: odd rounds = host giver, even = guest giver
  // Read from Firestore lobby to avoid stale local state
  const lobbySnap = await getDoc(doc(db, 'wm_lobbies', lobbyId.value)).catch(() => null)
  const lobbyData = lobbySnap?.data() || {}
  const hostUid = lobbyData.host || myUid.value
  const scores = lobbyData.scores || {}
  const guestUid = Object.keys(scores).find(k => k !== hostUid) || opponentSlot.value?.uid || ''
  const nextGiverUid = next % 2 === 1 ? hostUid : guestUid

  const word = pickWord()
  await updateDoc(doc(db, 'wm_lobbies', lobbyId.value), {
    currentRound: next,
    currentWord: word.word,
    currentWordHint: word.hint,
    hintsGiven: 0,
    chat: [],
    giverUid: nextGiverUid,
    waitingForGuess: false,
    roundOver: false,
    roundResult: '',
    roundPoints: 0,
    giverTyping: false,
    guesserTyping: false,
  })
}

// ── WORD PICKER ───────────────────────────────────────────────
const usedWords = new Set()
function pickWord() {
  const cats = props.config?.categories || ['gaming', 'geek', 'games', 'pokemon']
  const pool = WORD_DB.filter(w =>
    cats.includes(w.category) &&
    /^[A-Z]+$/.test(w.word) &&
    w.word.length >= 4 &&
    !usedWords.has(w.word)
  )
  const w = pool[Math.floor(Math.random() * pool.length)] || WORD_DB[0]
  usedWords.add(w.word)
  return w
}

// ── REMATCH ───────────────────────────────────────────────────
async function requestRematch() {
  rematchSent.value = true
  await updateDoc(doc(db, 'wm_lobbies', lobbyId.value), {
    [`rematch.${myUid.value}`]: true
  }).catch(() => {})
}

async function rematch() {
  rematchSent.value = false
  rematchReady.value = false
  roundHistory.value = []
  myScore.value = 0
  opScore.value = 0
  usedWords.clear()
  if (isHost.value) await startGame()
}

// ── HELPERS ───────────────────────────────────────────────────
const currentWordLetters = computed(() => currentWord.value.split(''))

function fmtTime(s) {
  const m = Math.floor(s / 60).toString().padStart(2, '0')
  const sec = (s % 60).toString().padStart(2, '0')
  return m + ':' + sec
}

function scrollChat() {
  if (chatArea.value) {
    chatArea.value.scrollTop = chatArea.value.scrollHeight
  }
}

// Typing indicator — debounced
let typingTimeout = null
watch(hintInput, (val) => {
  if (myRole.value !== 'giver') return
  updateDoc(doc(db, 'wm_lobbies', lobbyId.value), { giverTyping: !!val }).catch(() => {})
  clearTimeout(typingTimeout)
  if (val) {
    typingTimeout = setTimeout(() => {
      updateDoc(doc(db, 'wm_lobbies', lobbyId.value), { giverTyping: false }).catch(() => {})
    }, 3000)
  }
})

watch(guessInput, (val) => {
  if (myRole.value !== 'guesser') return
  updateDoc(doc(db, 'wm_lobbies', lobbyId.value), { guesserTyping: !!val }).catch(() => {})
})

// ── WARM BG ──────────────────────────────────────────────────
function initBg() {
  const canvas = bgCanvas.value
  if (!canvas) return
  const ctx = canvas.getContext('2d')
  canvas.width = window.innerWidth
  canvas.height = window.innerHeight

  const particles = Array.from({ length: 40 }, () => ({
    x: Math.random() * canvas.width,
    y: Math.random() * canvas.height,
    vy: -Math.random() * 0.5 - 0.1,
    vx: (Math.random() - 0.5) * 0.2,
    size: Math.random() * 2 + 0.5,
    alpha: Math.random() * 0.4 + 0.1,
    color: Math.random() > 0.5 ? '#ff6b00' : '#ff2200',
  }))

  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    const g = ctx.createRadialGradient(canvas.width / 2, canvas.height * 0.7, 0, canvas.width / 2, canvas.height * 0.7, canvas.width * 0.6)
    g.addColorStop(0, 'rgba(60,15,0,0.3)')
    g.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, canvas.width, canvas.height)

    for (const p of particles) {
      ctx.save()
      ctx.globalAlpha = p.alpha
      ctx.beginPath()
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2)
      ctx.fillStyle = p.color
      ctx.shadowBlur = 8; ctx.shadowColor = p.color
      ctx.fill()
      ctx.restore()
      p.x += p.vx; p.y += p.vy; p.alpha -= 0.001
      if (p.y < -10 || p.alpha <= 0) {
        p.x = Math.random() * canvas.width
        p.y = canvas.height + 10
        p.alpha = Math.random() * 0.4 + 0.1
        p.vy = -Math.random() * 0.5 - 0.1
      }
    }
    animFrame = requestAnimationFrame(draw)
  }
  draw()
}
</script>

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=Share+Tech+Mono&display=swap');

.wm-game-app {
  position: relative; width: 100vw; min-height: 100vh;
  background: #120500; font-family: 'Share Tech Mono', monospace;
  overflow: hidden; color: #ff9944;
}
.wm-bg-canvas { position: fixed; inset: 0; pointer-events: none; z-index: 0; }

/* ══ LOBBY ══ */
.wm-lobby-screen {
  position: relative; z-index: 10;
  min-height: 100vh; display: flex; align-items: center; justify-content: center;
}
.wm-lobby-box {
  width: min(480px, 94vw);
  background: #1a0800; border: 1px solid #ff6b0044;
  box-shadow: 0 0 40px #ff6b0015;
  padding: 32px 28px;
}
.wm-lb-title {
  text-align: center; font-size: 1rem; color: #ff6b00;
  letter-spacing: 4px; margin-bottom: 28px;
  border-bottom: 1px solid #ff6b0022; padding-bottom: 16px;
}
.wm-lb-code-label { font-size: 0.65rem; color: #ff6b0055; letter-spacing: 3px; text-align: center; margin-bottom: 8px; }
.wm-lb-code {
  text-align: center; font-size: 2.5rem; letter-spacing: 12px;
  color: #ff6b00; text-shadow: 0 0 20px #ff6b0066; margin-bottom: 20px;
}
.wm-lb-status {
  text-align: center; font-size: 0.75rem; color: #ff6b0077;
  letter-spacing: 2px; margin-bottom: 24px;
}
.wm-players-row {
  display: flex; align-items: center; justify-content: space-between;
  gap: 12px; margin-bottom: 24px;
}
.wm-player-slot {
  flex: 1; background: #0d0400; border: 1px solid #ff6b0022;
  padding: 12px; display: flex; flex-direction: column;
  align-items: center; gap: 4px;
  transition: border-color 0.3s;
}
.wm-player-slot.filled { border-color: #ff6b0066; }
.wm-slot-icon { font-size: 1.4rem; color: #ff6b00; }
.wm-slot-name { font-size: 0.75rem; color: #ff9944; letter-spacing: 1px; }
.wm-slot-ready { font-size: 0.6rem; color: #44ff88; letter-spacing: 1px; }
.wm-vs { font-size: 1.2rem; color: #ff6b0044; }
.wm-btn-leave {
  width: 100%; padding: 10px; background: none;
  border: 1px solid #ff220033; color: #ff220066;
  font-family: 'Share Tech Mono', monospace; font-size: 0.8rem;
  cursor: pointer; transition: all 0.2s;
}
.wm-btn-leave:hover { border-color: #ff2200; color: #ff2200; }

.wm-lb-countdown { text-align: center; padding: 20px; }
.wm-cd-text { font-size: 1.1rem; color: #ff9944; letter-spacing: 3px; margin-bottom: 16px; }
.wm-cd-num { font-size: 5rem; color: #ff6b00; text-shadow: 0 0 30px #ff6b00; line-height: 1; }
.wm-cd-sub { font-size: 0.7rem; color: #ff6b0055; letter-spacing: 2px; margin-top: 12px; }

/* ══ GAME HEADER ══ */
.wm-game-screen { position: relative; z-index: 10; min-height: 100vh; display: flex; flex-direction: column; }
.wm-game-header {
  display: flex; align-items: center; justify-content: space-between;
  padding: 12px 20px; border-bottom: 1px solid #ff6b0022;
  background: rgba(18,5,0,0.9); position: sticky; top: 0; z-index: 20;
}
.wm-header-left { display: flex; align-items: center; gap: 12px; }
.wm-round-label { font-size: 0.8rem; color: #ff6b0077; letter-spacing: 2px; }
.wm-role-badge {
  font-size: 0.72rem; padding: 4px 10px;
  border: 1px solid currentColor; letter-spacing: 1px;
}
.wm-role-badge.giver { color: #ffcc44; border-color: #ffcc4444; }
.wm-role-badge.guesser { color: #44ccff; border-color: #44ccff44; }



.wm-score-mini { display: flex; align-items: center; gap: 8px; font-size: 0.85rem; }
.wm-score-me { color: #ff9944; }
.wm-score-sep { color: #ff6b0033; }
.wm-round-info { font-size: 0.9rem; color: #ff6b0055; letter-spacing: 3px; }
.wm-score-op { color: #ff6b0077; }

/* ══ GIVER / GUESSER AREAS ══ */
.wm-giver-area, .wm-guesser-area {
  flex: 1; display: flex; flex-direction: column;
  padding: 16px; gap: 16px; max-width: 640px;
  width: 100%; margin: 0 auto;
}

/* Word display */
.wm-word-to-guess {
  background: #1a0800; border: 1px solid #ffcc4433;
  padding: 20px; text-align: center;
}
.wm-wtg-label { font-size: 0.65rem; color: #ffcc4455; letter-spacing: 3px; margin-bottom: 8px; }
.wm-wtg-word { font-size: 2rem; color: #ffcc44; letter-spacing: 8px; text-shadow: 0 0 20px #ffcc4466; }
.wm-wtg-cat { font-size: 0.68rem; color: #ff6b0055; margin-top: 6px; }

.wm-guess-header { background: #1a0800; border: 1px solid #44ccff22; padding: 16px; text-align: center; }
.wm-gh-label { font-size: 0.65rem; color: #44ccff55; letter-spacing: 3px; margin-bottom: 10px; }
.wm-word-blanks { display: flex; align-items: center; justify-content: center; gap: 6px; flex-wrap: wrap; }
.wm-blank { font-size: 1.8rem; color: #44ccff; letter-spacing: 2px; }
.wm-word-len { font-size: 0.7rem; color: #44ccff44; margin-left: 8px; }

/* Chat */
.wm-chat-area {
  flex: 1; min-height: 180px; max-height: 320px;
  overflow-y: auto; background: #0d0400;
  border: 1px solid #ff6b0022; padding: 12px;
  display: flex; flex-direction: column; gap: 8px;
  scroll-behavior: smooth;
}
.wm-chat-area::-webkit-scrollbar { width: 4px; }
.wm-chat-area::-webkit-scrollbar-thumb { background: #ff6b0033; }

.wm-msg { display: flex; align-items: flex-start; gap: 8px; font-size: 0.82rem; flex-wrap: wrap; }
.wm-msg.hint { color: #ffcc44; }
.wm-msg.guess-correct { color: #44ff88; }
.wm-msg.guess-wrong { color: #ff6644; }
.wm-msg-author { color: #ff6b0066; font-size: 0.68rem; flex-shrink: 0; min-width: 60px; }
.wm-msg-text { flex: 1; }
.wm-msg-result { font-size: 0.68rem; font-weight: bold; }
.wm-msg-result.correct { color: #44ff88; }
.wm-msg-result.wrong { color: #ff4400; }

.wm-typing { font-size: 0.72rem; color: #ff6b0055; letter-spacing: 1px; }

/* Inputs */
.wm-input-area { display: flex; flex-direction: column; gap: 8px; }
.wm-hint-counter {
  font-size: 0.68rem; color: #ff6b0066; letter-spacing: 2px;
  display: flex; justify-content: space-between; align-items: center;
}
.wm-pts-preview { color: #ffcc4466; }
.wm-input-row { display: flex; gap: 8px; }
.wm-input {
  flex: 1; background: #0d0400; border: 1px solid #ff6b0044;
  color: #ff9944; font-family: 'Share Tech Mono', monospace;
  font-size: 0.9rem; padding: 10px 14px; letter-spacing: 1px;
}
.wm-input:focus { outline: none; border-color: #ff6b0088; }
.wm-input::placeholder { color: #ff6b0033; }
.wm-btn-send {
  background: rgba(255,107,0,0.15); border: 1px solid #ff6b0055;
  color: #ff6b00; font-family: 'Share Tech Mono', monospace;
  font-size: 0.8rem; padding: 10px 16px; cursor: pointer; transition: all 0.2s;
  white-space: nowrap;
}
.wm-btn-send:hover:not(:disabled) { background: rgba(255,107,0,0.3); }
.wm-btn-send:disabled { opacity: 0.3; cursor: not-allowed; }

.wm-waiting-guess, .wm-waiting-hint, .wm-waiting-host {
  font-size: 0.72rem; color: #ff6b0055; letter-spacing: 2px; padding: 8px 0;
}
.wm-no-more-hints { font-size: 0.72rem; color: #ff440055; letter-spacing: 1px; }

/* Round result */
.wm-round-result {
  background: #1a0800; border: 1px solid #ff6b0033;
  padding: 20px; text-align: center; display: flex;
  flex-direction: column; gap: 14px; align-items: center;
}
.wm-result-win { color: #44ff88; font-size: 1rem; letter-spacing: 2px; display: flex; flex-direction: column; gap: 6px; }
.wm-result-fail { color: #ff4400; font-size: 0.95rem; letter-spacing: 1px; display: flex; flex-direction: column; gap: 6px; }
.wm-pts-earned { font-size: 1.3rem; color: #ffcc44; letter-spacing: 3px; }

.wm-btn-next {
  padding: 12px 28px; background: rgba(255,107,0,0.15);
  border: 1px solid #ff6b0066; color: #ff9944;
  font-family: 'Share Tech Mono', monospace; font-size: 0.85rem;
  letter-spacing: 2px; cursor: pointer; transition: all 0.2s;
  clip-path: polygon(8px 0%,100% 0%,calc(100% - 8px) 100%,0% 100%);
}
.wm-btn-next:hover { background: rgba(255,107,0,0.3); box-shadow: 0 0 20px #ff6b0033; }

/* ══ RESULTS ══ */
.wm-results-screen {
  position: relative; z-index: 10; min-height: 100vh;
  display: flex; align-items: center; justify-content: center;
}
.wm-results-box {
  width: min(520px, 94vw); background: #1a0800;
  border: 1px solid #ff6b0044; padding: 32px 28px;
  box-shadow: 0 0 40px #ff6b0015;
}
.wm-res-title {
  text-align: center; font-size: 1rem; color: #ff6b00;
  letter-spacing: 4px; margin-bottom: 24px;
  border-bottom: 1px solid #ff6b0022; padding-bottom: 16px;
}
.wm-res-winner { text-align: center; margin-bottom: 24px; font-size: 1.5rem; letter-spacing: 3px; }
.wm-win { color: #ffcc44; text-shadow: 0 0 20px #ffcc4466; }
.wm-lose { color: #ff4400; }
.wm-draw { color: #ff9944; }

.wm-res-scores {
  display: flex; align-items: center; justify-content: space-around;
  margin-bottom: 24px; gap: 12px;
}
.wm-res-player {
  flex: 1; text-align: center; background: #0d0400;
  border: 1px solid #ff6b0022; padding: 16px;
  display: flex; flex-direction: column; gap: 4px;
  transition: border-color 0.3s;
}
.wm-res-player.winner { border-color: #ffcc4466; }
.wm-rp-name { font-size: 0.75rem; color: #ff9944aa; letter-spacing: 1px; }
.wm-rp-score { font-size: 2.5rem; color: #ff6b00; text-shadow: 0 0 15px #ff6b0066; line-height: 1; }
.wm-rp-label { font-size: 0.65rem; color: #ff6b0055; }
.wm-res-vs { font-size: 1rem; color: #ff6b0033; }

.wm-res-breakdown { margin-bottom: 24px; }
.wm-bd-title { font-size: 0.65rem; color: #ff6b0055; letter-spacing: 3px; margin-bottom: 10px; }
.wm-bd-row {
  display: flex; align-items: center; gap: 12px;
  padding: 6px 0; border-bottom: 1px solid #ff6b0011;
  font-size: 0.75rem;
}
.wm-bd-num { color: #ff6b0055; width: 28px; }
.wm-bd-word { flex: 1; color: #ff9944; letter-spacing: 1px; }
.wm-bd-hints { color: #ff6b0077; width: 80px; text-align: center; }
.wm-bd-pts { width: 60px; text-align: right; }
.pts-good { color: #44ff88; }
.pts-zero { color: #ff6b0033; }

.wm-res-actions { display: flex; gap: 12px; }
.wm-btn-primary {
  flex: 1; padding: 12px;
  background: rgba(255,107,0,0.1); border: 1px solid #ff6b0044;
  color: #ff9944; font-family: 'Share Tech Mono', monospace;
  font-size: 0.82rem; letter-spacing: 2px; cursor: pointer; transition: all 0.2s;
  clip-path: polygon(8px 0%,100% 0%,calc(100% - 8px) 100%,0% 100%);
}
.wm-btn-primary:hover { background: rgba(255,107,0,0.2); }
.wm-btn-rematch {
  flex: 1; padding: 12px;
  background: rgba(255,204,68,0.1); border: 1px solid #ffcc4433;
  color: #ffcc44; font-family: 'Share Tech Mono', monospace;
  font-size: 0.82rem; letter-spacing: 2px; cursor: pointer; transition: all 0.2s;
  clip-path: polygon(8px 0%,100% 0%,calc(100% - 8px) 100%,0% 100%);
}
.wm-btn-rematch:hover { background: rgba(255,204,68,0.2); }

/* Pulse animation */
.wm-pulse { animation: pulse 1.2s ease-in-out infinite; display: inline-block; }
@keyframes pulse { 0%,100% { opacity: 1; } 50% { opacity: 0.2; } }

.wm-think-timer { color: #44ccff88; font-size: 0.7rem; letter-spacing: 2px; }
.wm-think-timer.danger { color: #ff2200; animation: blink 0.5s infinite; }
@keyframes blink { 0%,100%{opacity:1} 50%{opacity:0.3} }

/* ── GAME AESTHETICS ── */
/* Header gradient */
.wm-game-header::after {
  content: '';
  position: absolute; bottom: 0; left: 0; right: 0; height: 1px;
  background: linear-gradient(90deg, transparent, #ff6b0033, #ff990066, #ff6b0033, transparent);
}
.wm-game-header { position: relative; }

/* Chat messages: subtle entrance */
.wm-msg {
  animation: msg-in 0.2s ease-out;
}
@keyframes msg-in {
  from { opacity: 0; transform: translateY(4px); }
  to   { opacity: 1; transform: translateY(0); }
}

/* Word to guess: stronger glow */
.wm-wtg-word {
  animation: word-glow 2s ease-in-out infinite;
}
@keyframes word-glow {
  0%, 100% { text-shadow: 0 0 20px #ffcc4466; }
  50%       { text-shadow: 0 0 40px #ffcc44aa, 0 0 80px #ffcc4433; }
}

/* Round result: better visual */
.wm-result-win {
  animation: result-pop 0.4s ease-out;
}
.wm-result-fail {
  animation: result-pop 0.4s ease-out;
}
@keyframes result-pop {
  from { transform: scale(0.85); opacity: 0; }
  to   { transform: scale(1);    opacity: 1; }
}

/* Pts earned: impact */
.wm-pts-earned {
  animation: pts-pop 0.5s cubic-bezier(0.34, 1.56, 0.64, 1);
}
@keyframes pts-pop {
  from { transform: scale(0.5); opacity: 0; }
  to   { transform: scale(1);   opacity: 1; }
}

/* Input focus */
.wm-input:focus {
  box-shadow: 0 0 0 1px #ff6b0022, 0 0 20px #ff6b0011;
}

/* Results box entrance */
.wm-results-box {
  animation: box-in 0.4s ease-out;
}
@keyframes box-in {
  from { opacity: 0; transform: translateY(20px); }
  to   { opacity: 1; transform: translateY(0); }
}

.wm-next-countdown { display: flex; flex-direction: column; align-items: center; gap: 8px; width: 100%; }
.wm-cd-bar { width: 100%; height: 4px; background: #ff6b0022; border-radius: 2px; overflow: hidden; }
.wm-cd-fill { height: 100%; background: linear-gradient(90deg, #ff6b00, #ffcc44); transition: width 0.9s linear; border-radius: 2px; }
.wm-cd-text { font-size: 0.72rem; color: #ff6b0077; letter-spacing: 2px; }
</style>
