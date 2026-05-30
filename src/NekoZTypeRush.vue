<template>
  <div class="tr-game-app" @keydown="onGlobalKey">
    <canvas ref="bgCanvas" class="tr-bg-canvas"></canvas>

    <!-- ══ LOBBY ══ -->
    <div v-if="phase === 'lobby'" class="tr-lobby-screen">
      <div class="tr-lobby-box">
        <div class="tr-lb-title">// NEKOZ TYPERUSH //</div>

        <div v-if="!lobbyReady" class="tr-lb-waiting">
          <div class="tr-lb-code-label">{{ isHost ? 'CODE DE LA SALLE' : 'CONNEXION...' }}</div>
          <div class="tr-lb-code">{{ lobbyId }}</div>
          <div class="tr-lb-status"><span class="tr-pulse">▶</span> EN ATTENTE D'UN ADVERSAIRE...</div>
          <div class="tr-players-row">
            <div class="tr-player-slot" :class="{ filled: !!mySlot }">
              <span class="tr-slot-name">{{ myName }}</span>
              <span class="tr-slot-ready">● PRÊT</span>
            </div>
            <div class="tr-vs">VS</div>
            <div class="tr-player-slot" :class="{ filled: !!opponentSlot }">
              <span class="tr-slot-name">{{ opponentSlot?.pseudo || '???' }}</span>
              <span v-if="opponentSlot" class="tr-slot-ready">● PRÊT</span>
            </div>
          </div>
          <button class="tr-btn-leave" @click="leaveLobby">✕ QUITTER</button>
        </div>

        <div v-else class="tr-lb-countdown">
          <div class="tr-cd-text">MATCH TROUVÉ !</div>
          <div class="tr-cd-num">{{ countdown }}</div>
          <div class="tr-cd-sub">Prépare tes doigts...</div>
        </div>
      </div>
    </div>

    <!-- ══ GAME ══ -->
    <div v-else-if="phase === 'game'" class="tr-game-screen">

      <!-- Header -->
      <div class="tr-header">
        <div class="tr-header-left">
          <span class="tr-mode-badge">{{ isSolo ? 'SOLO' : 'DUEL 1v1' }}</span>
          <span class="tr-diff-badge">{{ (config.difficulty || 'normal').toUpperCase() }}</span>
        </div>
        <div class="tr-header-center">
          <span class="tr-timer" :class="{ danger: timeLeft <= 10, boost: timeLeft > 45 }">
            {{ timeLeft }}s
          </span>
        </div>
        <div class="tr-header-right">
          <span class="tr-wpm-live">{{ currentWpm }} WPM</span>
        </div>
      </div>

      <!-- SOLO MODE -->
      <div v-if="isSolo" class="tr-solo-area">

        <!-- Marathon lives -->
        <div v-if="isMarathon" class="tr-lives-row">
          <span
            v-for="i in 3" :key="i"
            class="tr-life"
            :class="{ lost: i > marathonLives }"
          >♥</span>
          <span class="tr-marathon-label">MARATHON</span>
        </div>

        <!-- Ghost race bar -->
        <div v-if="ghostData.length > 0" class="tr-ghost-bar">
          <span class="tr-ghost-label">👻 GHOST</span>
          <div class="tr-ghost-track">
            <div class="tr-ghost-fill" :style="{ width: ghostProgress + '%' }"></div>
            <div class="tr-my-fill" :style="{ width: progressPct + '%' }"></div>
          </div>
          <span class="tr-ghost-wpm">{{ ghostWpm }} WPM</span>
        </div>

        <!-- Stats row -->
        <div class="tr-stats-row">
          <div class="tr-stat">
            <span class="tr-stat-val">{{ wordsCorrect }}</span>
            <span class="tr-stat-label">MOTS</span>
          </div>
          <div class="tr-stat">
            <span class="tr-stat-val tr-acc" :class="accuracyClass">{{ accuracy }}%</span>
            <span class="tr-stat-label">PRÉCISION</span>
          </div>
          <div class="tr-stat">
            <span class="tr-stat-val">{{ streak }}</span>
            <span class="tr-stat-label">STREAK</span>
          </div>
          <div class="tr-stat" v-if="bestStreak > 0">
            <span class="tr-stat-val tr-best">{{ bestStreak }}</span>
            <span class="tr-stat-label">MEILLEUR</span>
          </div>
        </div>

        <!-- Word display -->
        <div class="tr-word-area">
          <!-- Previous words (fade) -->
          <div class="tr-prev-words">
            <span
              v-for="(w, i) in prevWords.slice(-4)"
              :key="i"
              class="tr-prev-word"
              :class="w.correct ? 'correct' : 'wrong'"
            >{{ w.word }}</span>
          </div>

          <!-- Current word -->
          <div class="tr-current-word-wrap">
            <div class="tr-current-word">
              <span
                v-for="(ch, i) in currentWord"
                :key="i"
                class="tr-letter"
                :class="getLetterClass(i)"
              >{{ ch }}</span>
            </div>
            <div class="tr-word-hint">{{ currentWordObj?.hint || '' }}</div>
          </div>

          <!-- Next words preview -->
          <div class="tr-next-words">
            <span v-for="(w, i) in nextWords.slice(0, 4)" :key="i" class="tr-next-word">
              {{ w }}
            </span>
          </div>
        </div>

        <!-- Input -->
        <div class="tr-input-wrap">
          <input
            ref="inputRef"
            v-model="typedWord"
            class="tr-input"
            :class="inputState"
            @input="onInput"
            @keydown.space.prevent="submitWord"
            @keydown.enter.prevent="submitWord"
            placeholder="TAPE LE MOT..."
            autocomplete="off"
            autocorrect="off"
            spellcheck="false"
          />
          <div class="tr-input-hint">ESPACE ou ENTRÉE pour valider</div>
        </div>

        <!-- Progress bar -->
        <div class="tr-progress-wrap">
          <div class="tr-progress-bar">
            <div class="tr-progress-fill" :style="{ width: progressPct + '%' }"></div>
          </div>
          <span class="tr-progress-label">{{ wordsCorrect }} / {{ totalWordsInRound }}</span>
        </div>

      </div>

      <!-- DUEL MODE -->
      <div v-else class="tr-duel-area">

        <!-- Opponent progress -->
        <div class="tr-duel-opponent">
          <div class="tr-duel-label">{{ opponentName }}</div>
          <div class="tr-duel-track">
            <div class="tr-duel-fill op" :style="{ width: opProgressPct + '%' }"></div>
            <span class="tr-duel-wpm">{{ opWpm }} WPM</span>
          </div>
        </div>

        <!-- My progress -->
        <div class="tr-duel-me">
          <div class="tr-duel-label">VOUS</div>
          <div class="tr-duel-track">
            <div class="tr-duel-fill me" :style="{ width: myProgressPct + '%' }"></div>
            <span class="tr-duel-wpm">{{ currentWpm }} WPM</span>
          </div>
        </div>

        <!-- Same solo word area but with opponent overlay -->
        <div class="tr-word-area">
          <div class="tr-prev-words">
            <span v-for="(w, i) in prevWords.slice(-3)" :key="i" class="tr-prev-word" :class="w.correct ? 'correct' : 'wrong'">{{ w.word }}</span>
          </div>
          <div class="tr-current-word-wrap">
            <div class="tr-current-word">
              <span v-for="(ch, i) in currentWord" :key="i" class="tr-letter" :class="getLetterClass(i)">{{ ch }}</span>
            </div>
            <div class="tr-word-hint">{{ currentWordObj?.hint || '' }}</div>
          </div>
          <div class="tr-next-words">
            <span v-for="(w, i) in nextWords.slice(0, 3)" :key="i" class="tr-next-word">{{ w }}</span>
          </div>
        </div>

        <div class="tr-input-wrap">
          <input
            ref="inputRef"
            v-model="typedWord"
            class="tr-input"
            :class="inputState"
            @input="onInput"
            @keydown.space.prevent="submitWord"
            @keydown.enter.prevent="submitWord"
            placeholder="TAPE LE MOT..."
            autocomplete="off" autocorrect="off" spellcheck="false"
          />
          <div class="tr-input-hint">ESPACE ou ENTRÉE pour valider</div>
        </div>
      </div>

    </div>

    <!-- ══ RESULTS ══ -->
    <div v-else-if="phase === 'results'" class="tr-results-screen">
      <div class="tr-results-box">
        <div class="tr-res-title">// RÉSULTATS //</div>

        <!-- Solo results -->
        <div v-if="isSolo" class="tr-solo-results">
          <div class="tr-res-wpm">
            <span class="tr-res-wpm-val">{{ finalWpm }}</span>
            <span class="tr-res-wpm-unit">WPM</span>
          </div>
          <div class="tr-res-grade" :class="gradeClass">{{ grade }}</div>

          <div class="tr-res-stats">
            <div class="tr-rs">
              <span class="tr-rs-val">{{ wordsCorrect }}</span>
              <span class="tr-rs-label">mots corrects</span>
            </div>
            <div class="tr-rs">
              <span class="tr-rs-val">{{ totalAttempts }}</span>
              <span class="tr-rs-label">tentatives</span>
            </div>
            <div class="tr-rs">
              <span class="tr-rs-val tr-acc">{{ accuracy }}%</span>
              <span class="tr-rs-label">précision</span>
            </div>
            <div class="tr-rs">
              <span class="tr-rs-val">{{ bestStreak }}</span>
              <span class="tr-rs-label">meilleur streak</span>
            </div>
          </div>

          <div v-if="isNewRecord" class="tr-new-record">
            ⚡ NOUVEAU RECORD PERSONNEL !
          </div>
        </div>

        <!-- Duel results -->
        <div v-else class="tr-duel-results">
          <div class="tr-duel-winner" v-if="finalWpm !== opFinalWpm">
            <span v-if="finalWpm > opFinalWpm" class="tr-win">🏆 VICTOIRE !</span>
            <span v-else class="tr-lose">💀 DÉFAITE</span>
          </div>
          <div v-else class="tr-duel-winner"><span class="tr-draw">⚡ ÉGALITÉ</span></div>

          <div class="tr-duel-res-scores">
            <div class="tr-drs" :class="{ winner: finalWpm >= opFinalWpm }">
              <span class="tr-drs-name">{{ myName }}</span>
              <span class="tr-drs-wpm">{{ finalWpm }}</span>
              <span class="tr-drs-unit">WPM</span>
            </div>
            <div class="tr-drs-sep">VS</div>
            <div class="tr-drs" :class="{ winner: opFinalWpm > finalWpm }">
              <span class="tr-drs-name">{{ opponentName }}</span>
              <span class="tr-drs-wpm">{{ opFinalWpm }}</span>
              <span class="tr-drs-unit">WPM</span>
            </div>
          </div>
        </div>

        <div class="tr-res-actions">
          <button class="tr-btn-menu" @click="emit('back-to-menu')">← MENU</button>
          <button class="tr-btn-retry" @click="retry">↺ REJOUER</button>
        </div>
      </div>
    </div>

  </div>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount, nextTick, watch } from 'vue'
import { db } from './firebase.js'
import { doc, setDoc, updateDoc, onSnapshot, deleteDoc, serverTimestamp, collection, query, where, getDocs, limit, getDoc } from 'firebase/firestore'
import { userStore, saveTypeRushResult } from './userStore.js'
import { playTypeRushSfx } from './typeRushAudio.js'
import { notifRecord, notifVictory } from './notifStore.js'
import WORD_DB from './nekoz-words.json'

const props = defineProps({ config: { type: Object, default: () => ({}) } })
const emit = defineEmits(['back-to-menu'])

// ── REFS ────────────────────────────────────────────────────────
const bgCanvas  = ref(null)
const inputRef  = ref(null)

const phase     = ref('lobby')   // lobby | game | results
const isSolo    = computed(() => !props.config.mode || props.config.mode === 'solo')

// Game state
const currentWordObj = ref(null)
const currentWord    = computed(() => currentWordObj.value?.word || '')
const typedWord      = ref('')
const prevWords      = ref([])
const wordQueue      = ref([])
const nextWords      = computed(() => wordQueue.value.slice(0, 5).map(w => w.word))

const wordsCorrect   = ref(0)
const totalAttempts  = ref(0)
const streak         = ref(0)
const bestStreak     = ref(0)
const inputState     = ref('')     // '' | 'correct' | 'wrong'

const timeLeft       = ref(30)
const currentWpm     = ref(0)
const finalWpm       = ref(0)
const isNewRecord    = ref(false)
const totalWordsInRound = ref(30)
const progressPct    = computed(() => Math.min(100, (wordsCorrect.value / totalWordsInRound.value) * 100))

let startTime = null
let timerInterval = null
let animFrame = null

// Duel
const lobbyId      = ref('')
const isHost       = ref(false)
const lobbyReady   = ref(false)
const countdown    = ref(3)
const mySlot       = ref(null)
const opponentSlot = ref(null)
const opponentName = ref('Adversaire')
const opWpm        = ref(0)
const opFinalWpm   = ref(0)
const opWordsCorrect = ref(0)
const myProgressPct  = computed(() => Math.min(100, (wordsCorrect.value / totalWordsInRound.value) * 100))
const opProgressPct  = computed(() => Math.min(100, (opWordsCorrect.value / totalWordsInRound.value) * 100))
let unsubLobby = null
let countdownInt = null

const myUid  = computed(() => userStore.user?.uid || 'guest_' + Math.random().toString(36).slice(2, 8))
const myName = computed(() => userStore.profile?.pseudo || 'Joueur')

// Marathon mode
const marathonLives  = ref(3)
const marathonErrors = ref(0)
const isMarathon     = computed(() => props.config?.submode === 'marathon')

// Ghost race
const ghostData      = ref([])   // [{word, time}] from last run
const ghostWordIdx   = ref(0)
const ghostProgress  = ref(0)    // 0-100%
const ghostWpm       = ref(0)
let   ghostInterval  = null
let   runStartTime   = null
const runWordTimes   = ref([])   // record current run for ghost next time

// ── COMPUTED ────────────────────────────────────────────────────
const accuracy = computed(() => {
  if (totalAttempts.value === 0) return 100
  return Math.round((wordsCorrect.value / totalAttempts.value) * 100)
})

const accuracyClass = computed(() => {
  const a = accuracy.value
  if (a >= 95) return 'acc-perfect'
  if (a >= 80) return 'acc-good'
  if (a >= 60) return 'acc-ok'
  return 'acc-bad'
})

const grade = computed(() => {
  const w = finalWpm.value
  if (w >= 80) return 'S — SPEED DEMON'
  if (w >= 60) return 'A — FAST TYPER'
  if (w >= 40) return 'B — SOLID RUSH'
  if (w >= 25) return 'C — KEEP GOING'
  return 'D — NEEDS TRAINING'
})

const gradeClass = computed(() => {
  const w = finalWpm.value
  if (w >= 80) return 'grade-s'
  if (w >= 60) return 'grade-a'
  if (w >= 40) return 'grade-b'
  if (w >= 25) return 'grade-c'
  return 'grade-d'
})

// ── INIT ────────────────────────────────────────────────────────
onMounted(() => {
  initBg()
  if (isSolo.value) {
    phase.value = 'game'
    startSoloGame()
  } else if (props.config.mode === 'join') {
    joinLobby(props.config.code)
  } else {
    createLobby()
  }
})

onBeforeUnmount(() => {
  if (timerInterval) clearInterval(timerInterval)
  if (animFrame) cancelAnimationFrame(animFrame)
  if (unsubLobby) unsubLobby()
  if (countdownInt) clearInterval(countdownInt)
})

// ── WORD ENGINE ─────────────────────────────────────────────────
function buildWordQueue(size = 40) {
  const diff = props.config.difficulty || 'normal'
  const diffMap = {
    facile:    ['facile'],
    normal:    ['facile', 'normal'],
    difficile: ['normal', 'difficile'],
    extreme:   ['difficile', 'extreme'],
  }
  const allowed = diffMap[diff] || ['facile', 'normal']
  const pool = WORD_DB.filter(w =>
    /^[A-Z]+$/.test(w.word) &&
    w.word.length >= 3 &&
    allowed.includes(w.difficulty)
  )
  const shuffled = [...pool].sort(() => Math.random() - 0.5)
  return shuffled.slice(0, size)
}

function advanceWord() {
  if (wordQueue.value.length === 0) {
    wordQueue.value = buildWordQueue(20)
  }
  currentWordObj.value = wordQueue.value.shift()
  typedWord.value = ''
  inputState.value = ''
}

// ── SOLO GAME ───────────────────────────────────────────────────
function startSoloGame() {
  const dur = props.config.duration || 30
  marathonErrors.value = 0
  marathonLives.value = 3
  runWordTimes.value = []
  runStartTime = Date.now()

  // Load ghost data from localStorage
  try {
    const saved = localStorage.getItem('tr_ghost_' + (props.config.difficulty || 'normal'))
    ghostData.value = saved ? JSON.parse(saved) : []
  } catch(e) { ghostData.value = [] }
  ghostWordIdx.value = 0
  ghostProgress.value = 0
  if (ghostData.value.length > 0) startGhostRace()

  timeLeft.value = dur
  totalWordsInRound.value = Math.ceil(dur * 1.5)
  wordsCorrect.value = 0
  totalAttempts.value = 0
  streak.value = 0
  bestStreak.value = 0
  prevWords.value = []
  wordQueue.value = buildWordQueue(50)
  advanceWord()
  startTime = Date.now()

  // Focus input
  nextTick(() => inputRef.value?.focus())

  // Countdown sfx
  playTypeRushSfx('go')

  // Timer (skip in marathon)
  if (!isMarathon.value) {
    timerInterval = setInterval(() => {
      timeLeft.value--
      if (timeLeft.value <= 3 && timeLeft.value > 0) playTypeRushSfx('countdown')
      if (timeLeft.value <= 0) {
        clearInterval(timerInterval)
        endSoloGame()
      }
    }, 1000)
  } else {
    timeLeft.value = 999  // hide timer in marathon
  }
}

let _lastTypedLen = 0
function onInput() {
  if (!startTime) startTime = Date.now()

  const typed = typedWord.value.toUpperCase().trim()
  const target = currentWord.value
  const isAdding = typed.length > _lastTypedLen

  // Live WPM
  const elapsed = (Date.now() - startTime) / 60000
  if (elapsed > 0) currentWpm.value = Math.round(wordsCorrect.value / elapsed)

  if (target.startsWith(typed) || typed === '') {
    inputState.value = ''
    if (isAdding) playTypeRushSfx('keystroke')
  } else {
    inputState.value = 'typing-wrong'
    // Marathon: lose a life on the first wrong letter keystroke
    if (isAdding && isMarathon.value) {
      marathonErrors.value++
      marathonLives.value = Math.max(0, 3 - marathonErrors.value)
      playTypeRushSfx('word_wrong')
      // Flash input red
      setTimeout(() => { inputState.value = '' }, 200)
      // Clear the wrong letter — keep only the correct prefix
      const correctPrefix = (() => {
        let prefix = ''
        for (let i = 0; i < typed.length; i++) {
          if (typed[i] === target[i]) prefix += typedWord.value[i]
          else break
        }
        return prefix
      })()
      typedWord.value = correctPrefix
      if (marathonLives.value <= 0) {
        clearInterval(timerInterval)
        endSoloGame()
      }
    } else if (isAdding) {
      playTypeRushSfx('keystroke')
    }
  }

  _lastTypedLen = typedWord.value.length
}

function submitWord() {
  const typed = typedWord.value.toUpperCase().trim()
  if (!typed) return
  totalAttempts.value++

  if (typed === currentWord.value) {
    // Correct
    wordsCorrect.value++
    streak.value++
    if (streak.value > bestStreak.value) bestStreak.value = streak.value
    inputState.value = 'correct'
    prevWords.value.push({ word: currentWord.value, correct: true })
    playTypeRushSfx('word_correct')
    // Record for ghost
    if (runStartTime) runWordTimes.value.push({ word: currentWord.value, time: Date.now() - runStartTime })

    // Duel: update firebase
    if (!isSolo.value) {
      updateDoc(doc(db, 'tr_lobbies', lobbyId.value), {
        [`progress.${myUid.value}`]: wordsCorrect.value,
        [`wpm.${myUid.value}`]: currentWpm.value,
      }).catch(() => {})
    }

    setTimeout(() => {
      advanceWord()
      nextTick(() => inputRef.value?.focus())
    }, 80)
  } else {
    // Wrong
    streak.value = 0
    inputState.value = 'wrong'
    prevWords.value.push({ word: typed, correct: false })
    playTypeRushSfx('word_wrong')
    typedWord.value = ''
    setTimeout(() => { inputState.value = '' }, 300)
    // Marathon: lose a life
    if (isMarathon.value) {
      marathonErrors.value++
      marathonLives.value = Math.max(0, 3 - marathonErrors.value)
      if (marathonLives.value <= 0) {
        clearInterval(timerInterval)
        endSoloGame()
      }
    }
  }
}

function onGlobalKey(e) {
  if (phase.value === 'game') {
    nextTick(() => inputRef.value?.focus())
  }
}

function startGhostRace() {
  if (ghostInterval) clearInterval(ghostInterval)
  const total = ghostData.value.length
  if (!total) return
  const totalTime = ghostData.value[total - 1]?.time || 1
  ghostInterval = setInterval(() => {
    const elapsed = Date.now() - runStartTime
    // Find ghost position
    let gi = ghostData.value.findIndex(d => d.time > elapsed)
    if (gi < 0) gi = total
    ghostWordIdx.value = gi
    ghostProgress.value = Math.min(100, (gi / total) * 100)
    ghostWpm.value = elapsed > 0 ? Math.round((gi / (elapsed / 60000))) : 0
    if (gi >= total) clearInterval(ghostInterval)
  }, 200)
}

function saveGhostData() {
  try {
    localStorage.setItem('tr_ghost_' + (props.config.difficulty || 'normal'), JSON.stringify(runWordTimes.value.slice(0, 60)))
  } catch(e) {}
}

function endSoloGame() {
  const elapsed = (Date.now() - startTime) / 60000
  finalWpm.value = elapsed > 0 ? Math.round(wordsCorrect.value / elapsed) : 0
  currentWpm.value = finalWpm.value

  // Save ghost data for next run
  saveGhostData()

  // Save to leaderboard (only if personal best)
  if (userStore.user && !isMarathon.value) {
    const prev = userStore.profile?.bestWpm || 0
    if (finalWpm.value > prev) {
      const colName = `tr_leaderboard_${props.config.difficulty || 'normal'}_${props.config.duration || 30}s`
      setDoc(doc(db, colName, userStore.user.uid), {
        uid: userStore.user.uid,
        pseudo: userStore.profile?.pseudo || 'Joueur',
        wpm: finalWpm.value,
        accuracy: accuracy.value,
        date: new Date().toISOString(),
      }).catch(() => {})
    }
  }
  if (ghostInterval) clearInterval(ghostInterval)

  // Save to userStore history
  const submode = props.config?.submode || 'normal'
  saveTypeRushResult(finalWpm.value, accuracy.value, props.config?.duration || 30, props.config?.difficulty || 'normal', submode).catch(() => {})

  // Check record
  const prev = userStore.profile?.bestWpm || 0
  if (finalWpm.value > prev) {
    isNewRecord.value = true
    notifRecord(finalWpm.value)
    // Save to profile
    if (userStore.user) {
      const { doc: fDoc, updateDoc: fUpdate } = { doc, updateDoc }
      fUpdate(fDoc(db, 'users', userStore.user.uid), {
        bestWpm: finalWpm.value
      }).catch(() => {})
    }
  }
  playTypeRushSfx('finish')
  if (finalWpm.value > opFinalWpm.value) notifVictory()
  phase.value = 'results'
}

// ── DUEL LOBBY ──────────────────────────────────────────────────
function genCode() { return Math.random().toString(36).slice(2, 8).toUpperCase() }

async function createLobby() {
  const code = genCode()
  lobbyId.value = code
  isHost.value = true
  mySlot.value = { uid: myUid.value, pseudo: myName.value }

  const wordList = buildWordQueue(40).map(w => w.word)

  await setDoc(doc(db, 'tr_lobbies', code), {
    host: myUid.value,
    hostData: mySlot.value,
    guestData: null,
    status: 'waiting',
    wordList,
    duration: props.config.duration || 30,
    difficulty: props.config.difficulty || 'normal',
    progress: { [myUid.value]: 0 },
    wpm: { [myUid.value]: 0 },
    createdAt: serverTimestamp(),
  })
  subscribeLobby(code)
}

async function joinLobby(code) {
  lobbyId.value = code
  isHost.value = false
  mySlot.value = { uid: myUid.value, pseudo: myName.value }

  await updateDoc(doc(db, 'tr_lobbies', code), {
    guestData: mySlot.value,
    status: 'starting',
    [`progress.${myUid.value}`]: 0,
    [`wpm.${myUid.value}`]: 0,
  })
  subscribeLobby(code)
}

function subscribeLobby(code) {
  unsubLobby = onSnapshot(doc(db, 'tr_lobbies', code), snap => {
    if (!snap.exists()) { emit('back-to-menu'); return }
    const d = snap.data()

    if (isHost.value && d.guestData) {
      opponentSlot.value = d.guestData
      opponentName.value = d.guestData.pseudo
    } else if (!isHost.value && d.hostData) {
      opponentSlot.value = d.hostData
      opponentName.value = d.hostData.pseudo
    }

    if (d.status === 'starting' && !lobbyReady.value) {
      lobbyReady.value = true
      startDuelCountdown(d)
    }

    if (d.status === 'playing' && phase.value !== 'game') {
      startDuelGame(d)
    }

    if (phase.value === 'game') {
      // Sync opponent progress
      const opUid = Object.keys(d.progress || {}).find(k => k !== myUid.value)
      if (opUid) {
        opWordsCorrect.value = d.progress[opUid] || 0
        opWpm.value = d.wpm?.[opUid] || 0
      }
      if (d.status === 'done') {
        endDuelGame(d)
      }
    }
  })
}

function startDuelCountdown(lobbyData) {
  countdown.value = 3
  countdownInt = setInterval(() => {
    playTypeRushSfx('countdown')
    countdown.value--
    if (countdown.value <= 0) {
      clearInterval(countdownInt)
      if (isHost.value) {
        updateDoc(doc(db, 'tr_lobbies', lobbyId.value), { status: 'playing' })
      }
    }
  }, 1000)
}

function startDuelGame(lobbyData) {
  phase.value = 'game'
  // Use shared word list from host
  const sharedWords = lobbyData.wordList || []
  const dur = lobbyData.duration || 30
  timeLeft.value = dur
  totalWordsInRound.value = Math.ceil(dur * 1.5)
  wordsCorrect.value = 0
  totalAttempts.value = 0
  streak.value = 0
  prevWords.value = []

  // Rebuild queue from shared word list
  wordQueue.value = sharedWords.map(word => {
    const found = WORD_DB.find(w => w.word === word)
    return found || { word, hint: '' }
  })
  advanceWord()
  startTime = Date.now()
  playTypeRushSfx('go')
  nextTick(() => inputRef.value?.focus())

  timerInterval = setInterval(() => {
    timeLeft.value--
    if (timeLeft.value <= 3 && timeLeft.value > 0) playTypeRushSfx('countdown')
    if (timeLeft.value <= 0) {
      clearInterval(timerInterval)
      const elapsed = (Date.now() - startTime) / 60000
      finalWpm.value = elapsed > 0 ? Math.round(wordsCorrect.value / elapsed) : 0
      updateDoc(doc(db, 'tr_lobbies', lobbyId.value), {
        [`finalWpm.${myUid.value}`]: finalWpm.value,
        status: 'done',
      }).catch(() => {})
    }
  }, 1000)
}

function endDuelGame(d) {
  clearInterval(timerInterval)
  const elapsed = (Date.now() - startTime) / 60000
  finalWpm.value = elapsed > 0 ? Math.round(wordsCorrect.value / elapsed) : 0
  const opUid = Object.keys(d.finalWpm || {}).find(k => k !== myUid.value)
  opFinalWpm.value = opUid ? (d.finalWpm[opUid] || 0) : opWpm.value
  playTypeRushSfx('finish')
  if (finalWpm.value > opFinalWpm.value) notifVictory()
  phase.value = 'results'
}

async function leaveLobby() {
  if (unsubLobby) unsubLobby()
  if (isHost.value) await deleteDoc(doc(db, 'tr_lobbies', lobbyId.value)).catch(() => {})
  emit('back-to-menu')
}

function retry() {
  if (isSolo.value) {
    phase.value = 'game'
    startSoloGame()
  } else {
    emit('back-to-menu')
  }
}

// ── LETTER CLASS ─────────────────────────────────────────────────
function getLetterClass(i) {
  const typed = typedWord.value.toUpperCase()
  if (i >= typed.length) return ''
  return typed[i] === currentWord.value[i] ? 'typed-correct' : 'typed-wrong'
}

// ── BACKGROUND ───────────────────────────────────────────────────
function initBg() {
  const canvas = bgCanvas.value
  if (!canvas) return
  const ctx = canvas.getContext('2d')
  canvas.width = window.innerWidth
  canvas.height = window.innerHeight

  const cols = Math.floor(canvas.width / 18)
  const drops = Array(cols).fill(0).map(() => Math.random() * canvas.height / 18)
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('')

  function draw() {
    ctx.fillStyle = 'rgba(0,8,0,0.05)'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.font = '12px monospace'
    drops.forEach((y, i) => {
      const ch = chars[Math.floor(Math.random() * chars.length)]
      const bright = Math.random() > 0.96
      ctx.fillStyle = bright ? '#aaff44cc' : '#22660044'
      ctx.fillText(ch, i * 18, y * 18)
      if (y * 18 > canvas.height && Math.random() > 0.975) drops[i] = 0
      drops[i] += 0.35
    })
    animFrame = requestAnimationFrame(draw)
  }
  draw()
}
</script>

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=Share+Tech+Mono&display=swap');

.tr-game-app {
  position: relative; width: 100vw; min-height: 100vh;
  background: #000800; font-family: 'Share Tech Mono', monospace;
  overflow: hidden; color: #aaff44; outline: none;
}
.tr-bg-canvas { position: fixed; inset: 0; pointer-events: none; z-index: 0; }

/* ══ LOBBY ══ */
.tr-lobby-screen { position: relative; z-index: 10; min-height: 100vh; display: flex; align-items: center; justify-content: center; }
.tr-lobby-box {
  width: min(460px, 94vw); background: #000d00;
  border: 1px solid #44ff0044; box-shadow: 0 0 40px #44ff0015; padding: 32px 28px;
}
.tr-lb-title { text-align: center; font-size: 1rem; color: #aaff44; letter-spacing: 4px; margin-bottom: 28px; border-bottom: 1px solid #44ff0022; padding-bottom: 16px; }
.tr-lb-code-label { font-size: 0.65rem; color: #44ff0055; letter-spacing: 3px; text-align: center; margin-bottom: 8px; }
.tr-lb-code { text-align: center; font-size: 2.2rem; letter-spacing: 12px; color: #aaff44; text-shadow: 0 0 20px #aaff4466; margin-bottom: 20px; }
.tr-lb-status { text-align: center; font-size: 0.75rem; color: #44ff0077; letter-spacing: 2px; margin-bottom: 24px; }
.tr-players-row { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 24px; }
.tr-player-slot { flex: 1; background: #000800; border: 1px solid #44ff0022; padding: 12px; display: flex; flex-direction: column; align-items: center; gap: 4px; transition: border-color 0.3s; }
.tr-player-slot.filled { border-color: #aaff4466; }
.tr-slot-name { font-size: 0.78rem; color: #aaff44; letter-spacing: 1px; }
.tr-slot-ready { font-size: 0.6rem; color: #44ff88; }
.tr-vs { font-size: 1.1rem; color: #44ff0033; }
.tr-btn-leave { width: 100%; padding: 10px; background: none; border: 1px solid #ff220033; color: #ff220066; font-family: 'Share Tech Mono', monospace; font-size: 0.8rem; cursor: pointer; transition: all 0.2s; }
.tr-btn-leave:hover { border-color: #ff2200; color: #ff2200; }

.tr-lb-countdown { text-align: center; padding: 20px; }
.tr-cd-text { font-size: 1rem; color: #aaff44; letter-spacing: 3px; margin-bottom: 16px; }
.tr-cd-num { font-size: 5rem; color: #44ff00; text-shadow: 0 0 30px #44ff00; line-height: 1; }
.tr-cd-sub { font-size: 0.7rem; color: #44ff0055; letter-spacing: 2px; margin-top: 12px; }

/* ══ HEADER ══ */
.tr-game-screen { position: relative; z-index: 10; min-height: 100vh; display: flex; flex-direction: column; }
.tr-header {
  display: flex; align-items: center; justify-content: space-between;
  padding: 12px 20px; border-bottom: 1px solid #44ff0022;
  background: rgba(0,8,0,0.9); position: sticky; top: 0; z-index: 20;
}
.tr-header-left { display: flex; align-items: center; gap: 10px; }
.tr-mode-badge { font-size: 0.72rem; padding: 3px 8px; border: 1px solid #aaff4433; color: #aaff4488; letter-spacing: 2px; }
.tr-diff-badge { font-size: 0.65rem; color: #44ff0055; letter-spacing: 2px; }

.tr-timer { font-size: 2rem; color: #aaff44; letter-spacing: 4px; text-shadow: 0 0 15px #aaff4444; transition: color 0.3s; }
.tr-timer.danger { color: #ff4400; text-shadow: 0 0 15px #ff4400; animation: blink 0.5s infinite; }
.tr-timer.boost  { color: #44ff88; }
@keyframes blink { 0%,100%{opacity:1} 50%{opacity:0.3} }

.tr-wpm-live { font-size: 1rem; color: #aaff4488; letter-spacing: 3px; }

/* ══ SOLO AREA ══ */
.tr-solo-area, .tr-duel-area {
  flex: 1; display: flex; flex-direction: column;
  align-items: center; padding: 20px 16px; gap: 16px;
  max-width: 700px; width: 100%; margin: 0 auto;
}

.tr-stats-row { display: flex; gap: 24px; justify-content: center; }
.tr-stat { display: flex; flex-direction: column; align-items: center; gap: 2px; }
.tr-stat-val { font-size: 1.6rem; color: #aaff44; letter-spacing: 2px; line-height: 1; }
.tr-stat-label { font-size: 0.6rem; color: #44ff0055; letter-spacing: 2px; }
.tr-acc { &.acc-perfect { color: #44ff88; } &.acc-good { color: #aaff44; } &.acc-ok { color: #ffcc44; } &.acc-bad { color: #ff4400; } }
.tr-best { color: #ffcc44; }

/* Word area */
.tr-word-area { width: 100%; display: flex; flex-direction: column; align-items: center; gap: 14px; }

.tr-prev-words { display: flex; gap: 10px; flex-wrap: wrap; justify-content: center; min-height: 28px; }
.tr-prev-word { font-size: 0.9rem; letter-spacing: 1px; opacity: 0.5; }
.tr-prev-word.correct { color: #44ff88; }
.tr-prev-word.wrong   { color: #ff4400; text-decoration: line-through; }

.tr-current-word-wrap { text-align: center; }
.tr-current-word {
  font-size: clamp(2rem, 6vw, 3.5rem); letter-spacing: 6px;
  color: #44ff0033; text-shadow: 0 0 30px #44ff0022;
  display: flex; gap: 2px; justify-content: center;
}
.tr-letter { transition: color 0.05s; }
.tr-letter.typed-correct { color: #aaff44; text-shadow: 0 0 10px #aaff4466; }
.tr-letter.typed-wrong   { color: #ff4400; text-shadow: 0 0 10px #ff440066; }
.tr-word-hint { font-size: 0.7rem; color: #44ff0044; letter-spacing: 2px; margin-top: 6px; }

.tr-next-words { display: flex; gap: 14px; flex-wrap: wrap; justify-content: center; }
.tr-next-word { font-size: 0.9rem; color: #44ff0044; letter-spacing: 1px; }

/* Input */
.tr-input-wrap { width: 100%; max-width: 480px; display: flex; flex-direction: column; gap: 6px; }
.tr-input {
  width: 100%; background: #000d00; border: 2px solid #44ff0044;
  color: #aaff44; font-family: 'Share Tech Mono', monospace;
  font-size: 1.4rem; padding: 14px 18px; letter-spacing: 4px; text-align: center;
  text-transform: uppercase; outline: none; transition: border-color 0.15s;
}
.tr-input:focus { border-color: #aaff4488; box-shadow: 0 0 20px #aaff4411; }
.tr-input.typing-wrong { border-color: #ff440033; }
.tr-input.correct { border-color: #44ff88; background: #001a00; animation: flash-green 0.15s; }
.tr-input.wrong   { border-color: #ff4400;  background: #1a0000; animation: flash-red 0.2s; }
@keyframes flash-green { 0%{background:#002200} 100%{background:#000d00} }
@keyframes flash-red   { 0%{background:#220000} 100%{background:#000d00} }
.tr-input-hint { font-size: 0.62rem; color: #44ff0033; letter-spacing: 2px; text-align: center; }

/* Progress */
.tr-progress-wrap { width: 100%; display: flex; align-items: center; gap: 12px; }
.tr-progress-bar { flex: 1; height: 4px; background: #44ff0011; position: relative; }
.tr-progress-fill { height: 100%; background: linear-gradient(90deg, #44ff00, #aaff44); box-shadow: 0 0 8px #aaff4466; transition: width 0.3s; }
.tr-progress-label { font-size: 0.65rem; color: #44ff0055; white-space: nowrap; }

/* ══ DUEL ══ */
.tr-duel-area { gap: 12px; }
.tr-duel-opponent, .tr-duel-me { width: 100%; }
.tr-duel-label { font-size: 0.65rem; letter-spacing: 2px; margin-bottom: 4px; }
.tr-duel-opponent .tr-duel-label { color: #ff6b0077; }
.tr-duel-me .tr-duel-label { color: #aaff4477; }
.tr-duel-track { height: 12px; background: #44ff0011; border: 1px solid #44ff0022; position: relative; display: flex; align-items: center; }
.tr-duel-fill { height: 100%; transition: width 0.4s; }
.tr-duel-fill.me { background: linear-gradient(90deg, #44ff00, #aaff44); box-shadow: 0 0 8px #aaff4433; }
.tr-duel-fill.op { background: linear-gradient(90deg, #ff6b00, #ff9944); box-shadow: 0 0 8px #ff6b0033; }
.tr-duel-wpm { position: absolute; right: 8px; font-size: 0.6rem; color: #44ff0077; }

/* ══ RESULTS ══ */
.tr-results-screen { position: relative; z-index: 10; min-height: 100vh; display: flex; align-items: center; justify-content: center; }
.tr-results-box { width: min(500px, 94vw); background: #000d00; border: 1px solid #aaff4433; padding: 32px 28px; box-shadow: 0 0 40px #aaff4410; }
.tr-res-title { text-align: center; font-size: 1rem; color: #aaff44; letter-spacing: 4px; margin-bottom: 24px; border-bottom: 1px solid #44ff0022; padding-bottom: 16px; }

.tr-res-wpm { text-align: center; margin-bottom: 8px; }
.tr-res-wpm-val { font-size: 5rem; color: #aaff44; text-shadow: 0 0 30px #aaff4466; line-height: 1; }
.tr-res-wpm-unit { font-size: 0.9rem; color: #44ff0055; letter-spacing: 3px; margin-left: 8px; }

.tr-res-grade { text-align: center; font-size: 1rem; letter-spacing: 2px; margin-bottom: 24px; }
.grade-s { color: #ff44ff; text-shadow: 0 0 20px #ff44ff66; }
.grade-a { color: #44ffff; text-shadow: 0 0 20px #44ffff66; }
.grade-b { color: #aaff44; text-shadow: 0 0 15px #aaff4466; }
.grade-c { color: #ffcc44; }
.grade-d { color: #ff6644; }

.tr-res-stats { display: flex; gap: 16px; justify-content: center; flex-wrap: wrap; margin-bottom: 20px; }
.tr-rs { display: flex; flex-direction: column; align-items: center; gap: 2px; }
.tr-rs-val { font-size: 1.4rem; color: #aaff44; }
.tr-rs-label { font-size: 0.6rem; color: #44ff0055; letter-spacing: 1px; }
.tr-acc { color: #44ff88; }

.tr-new-record { text-align: center; color: #ffcc44; font-size: 0.85rem; letter-spacing: 3px; margin-bottom: 16px; animation: pulse-record 1s infinite; }
@keyframes pulse-record { 0%,100%{opacity:1} 50%{opacity:0.4} }

.tr-duel-winner { text-align: center; font-size: 1.5rem; letter-spacing: 3px; margin-bottom: 20px; }
.tr-win  { color: #aaff44; text-shadow: 0 0 20px #aaff4466; }
.tr-lose { color: #ff4400; }
.tr-draw { color: #ffcc44; }

.tr-duel-res-scores { display: flex; align-items: center; justify-content: space-around; margin-bottom: 24px; gap: 8px; }
.tr-drs { flex: 1; text-align: center; background: #000800; border: 1px solid #44ff0022; padding: 14px; display: flex; flex-direction: column; gap: 4px; transition: border-color 0.3s; }
.tr-drs.winner { border-color: #aaff4466; }
.tr-drs-name { font-size: 0.72rem; color: #aaff4488; }
.tr-drs-wpm  { font-size: 2.2rem; color: #aaff44; line-height: 1; text-shadow: 0 0 15px #aaff4444; }
.tr-drs-unit { font-size: 0.62rem; color: #44ff0055; }
.tr-drs-sep  { font-size: 1rem; color: #44ff0033; }

.tr-res-actions { display: flex; gap: 12px; }
.tr-btn-menu, .tr-btn-retry {
  flex: 1; padding: 12px;
  font-family: 'Share Tech Mono', monospace; font-size: 0.82rem; letter-spacing: 2px;
  cursor: pointer; transition: all 0.2s;
  clip-path: polygon(8px 0%,100% 0%,calc(100% - 8px) 100%,0% 100%);
}
.tr-btn-menu  { background: rgba(100,255,0,0.08); border: 1px solid #44ff0033; color: #aaff44; }
.tr-btn-retry { background: rgba(100,255,0,0.14); border: 1px solid #aaff4455; color: #aaff44; }
.tr-btn-menu:hover  { background: rgba(100,255,0,0.18); }
.tr-btn-retry:hover { background: rgba(100,255,0,0.28); box-shadow: 0 0 20px #aaff4422; }

.tr-pulse { animation: pulse 1.2s ease-in-out infinite; display: inline-block; }
@keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.2} }

/* Marathon & Ghost */
.tr-lives-row { display: flex; align-items: center; gap: 10px; }
.tr-life { font-size: 1.2rem; color: #44ff88; transition: color 0.3s; }
.tr-life.lost { color: #ff440033; }
.tr-marathon-label { font-size: 0.65rem; color: #44ff0055; letter-spacing: 3px; }

.tr-ghost-bar { width: 100%; display: flex; align-items: center; gap: 10px; }
.tr-ghost-label { font-size: 0.65rem; color: #ffffff44; letter-spacing: 1px; width: 60px; }
.tr-ghost-track { flex: 1; height: 8px; background: #44ff0011; position: relative; border: 1px solid #44ff0011; }
.tr-ghost-fill { position: absolute; top: 0; left: 0; height: 100%; background: rgba(255,255,255,0.2); transition: width 0.2s; }
.tr-my-fill { position: absolute; top: 0; left: 0; height: 100%; background: linear-gradient(90deg, #44ff00, #aaff44); box-shadow: 0 0 6px #aaff4466; transition: width 0.3s; }
.tr-ghost-wpm { font-size: 0.65rem; color: #ffffff33; width: 50px; text-align: right; }


/* ── GAME AESTHETICS ── */
/* Streak multiplier glow */
.tr-stat-val {
  transition: text-shadow 0.3s;
}
/* Input glow on focus */
.tr-input:focus {
  box-shadow: 0 0 0 1px #aaff4422, 0 0 30px #aaff4411;
}
/* Current word: bigger pop on correct */
.tr-current-word {
  transition: transform 0.1s;
}
/* Header gradient bar */
.tr-header::after {
  content: '';
  position: absolute; bottom: 0; left: 0; right: 0; height: 1px;
  background: linear-gradient(90deg, transparent, #44ff0033, #aaff4466, #44ff0033, transparent);
}
.tr-header { position: relative; }

/* Results WPM — big impact */
.tr-res-wpm-val {
  animation: wpm-reveal 0.5s ease-out;
}
@keyframes wpm-reveal {
  from { transform: scale(0.7); opacity: 0; }
  to   { transform: scale(1);   opacity: 1; }
}

/* Duel tracks: rounded ends */
.tr-duel-track { border-radius: 2px; }
.tr-duel-fill { border-radius: 2px; }

/* Ghost bar subtle */
.tr-ghost-bar {
  background: rgba(255,255,255,0.02);
  border: 1px solid rgba(255,255,255,0.05);
  padding: 6px 10px; border-radius: 2px;
}
</style>
