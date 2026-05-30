<template>
  <div class="sk-game-app">
    <canvas ref="bgCanvas" class="sk-bg-canvas"></canvas>
    <div class="sk-petals-wrap" aria-hidden="true">
      <div v-for="p in petals" :key="p.id" class="sk-petal" :style="p.style">🌸</div>
    </div>

    <!-- ══ RESULTS ══ -->
    <div v-if="phase === 'results'" class="sk-results-screen">
      <div class="sk-res-box">
        <div class="sk-res-title">// FIN DE PARTIE //</div>
        <div class="sk-res-emoji">{{ finalEmoji }}</div>
        <div class="sk-res-score">{{ score }}</div>
        <div class="sk-res-score-label">POINTS</div>
        <div class="sk-res-grade" :class="gradeClass">{{ grade }}</div>
        <div class="sk-res-stats">
          <div class="sk-rs"><span class="sk-rs-v">{{ correctCount }}</span><span class="sk-rs-l">Bonnes réponses</span></div>
          <div class="sk-rs"><span class="sk-rs-v">{{ bestStreak }}</span><span class="sk-rs-l">Meilleur streak</span></div>
          <div class="sk-rs"><span class="sk-rs-v">{{ totalRounds }}</span><span class="sk-rs-l">Questions</span></div>
          <div class="sk-rs"><span class="sk-rs-v">{{ Math.round(correctCount / totalRounds * 100) }}%</span><span class="sk-rs-l">Précision</span></div>
        </div>
        <div v-if="isNewRecord" class="sk-new-record">🌸 NOUVEAU RECORD PERSONNEL !</div>
        <div class="sk-res-actions">
          <button class="sk-btn-action" @click="emit('back-to-menu')">← MENU</button>
          <button class="sk-btn-action sk-btn-retry" @click="startGame">↺ REJOUER</button>
        </div>
      </div>
    </div>

    <!-- ══ GAME ══ -->
    <div v-else-if="phase === 'game'" class="sk-game-screen">

      <!-- Header -->
      <div class="sk-game-header">
        <div class="sk-hdr-left">
          <span class="sk-q-counter">{{ questionIdx + 1 }}/{{ totalRounds }}</span>
          <div class="sk-streak-row" v-if="streak > 1">
            <span class="sk-streak">🔥 x{{ streak }}</span>
          </div>
        </div>
        <div class="sk-hdr-center">
          <div class="sk-timer-ring">
            <svg viewBox="0 0 40 40" class="sk-timer-svg">
              <circle cx="20" cy="20" r="17" fill="none" stroke="#ff80b015" stroke-width="3"/>
              <circle cx="20" cy="20" r="17" fill="none" stroke="#ff80b0" stroke-width="3"
                stroke-dasharray="106.8" :stroke-dashoffset="timerDashOffset"
                stroke-linecap="round" transform="rotate(-90 20 20)"
                :class="{ 'timer-danger': questionTimer <= 3 }"
              />
            </svg>
            <span class="sk-timer-num" :class="{ danger: questionTimer <= 3 }">{{ questionTimer }}</span>
          </div>
        </div>
        <div class="sk-hdr-right">
          <span class="sk-score-live">{{ score }} pts</span>
        </div>
      </div>

      <!-- Question -->
      <div class="sk-question-area" v-if="currentPair">

        <!-- Stat label -->
        <div class="sk-stat-label">
          <span class="sk-stat-icon">{{ statIcon }}</span>
          <span>{{ currentPair.left.detail }}</span>
        </div>

        <!-- The two cards -->
        <div class="sk-cards-wrap">

          <!-- LEFT card -->
          <div class="sk-card" :class="leftCardClass">
            <div class="sk-card-emoji">{{ currentPair.left.image }}</div>
            <div class="sk-card-name">{{ currentPair.left.name }}</div>
            <div class="sk-card-value revealed">
              {{ formatValue(currentPair.left.value, currentPair.left.stat) }}
            </div>
            <div class="sk-card-cat">{{ catLabel(currentPair.left.category) }}</div>
          </div>

          <!-- VS -->
          <div class="sk-vs-col">
            <div class="sk-vs-badge">VS</div>
            <div class="sk-vs-arrows" v-if="!answered">
              <button class="sk-arrow-btn sk-higher" @click="guess('higher')">
                <span>▲</span>
                <span class="sk-arrow-label">PLUS</span>
              </button>
              <button class="sk-arrow-btn sk-lower" @click="guess('lower')">
                <span>▼</span>
                <span class="sk-arrow-label">MOINS</span>
              </button>
            </div>
            <div class="sk-result-badge" v-else :class="lastCorrect ? 'correct' : 'wrong'">
              {{ lastCorrect ? '✓' : '✗' }}
            </div>
          </div>

          <!-- RIGHT card -->
          <div class="sk-card" :class="rightCardClass">
            <div class="sk-card-emoji">{{ currentPair.right.image }}</div>
            <div class="sk-card-name">{{ currentPair.right.name }}</div>
            <div class="sk-card-value" :class="{ revealed: answered }">
              <span v-if="answered">{{ formatValue(currentPair.right.value, currentPair.right.stat) }}</span>
              <span v-else class="sk-hidden-val">???</span>
            </div>
            <div class="sk-card-cat">{{ catLabel(currentPair.right.category) }}</div>
          </div>

        </div>

        <!-- Feedback message -->
        <Transition name="sk-pop">
          <div v-if="feedbackMsg" class="sk-feedback" :class="lastCorrect ? 'correct' : 'wrong'">
            {{ feedbackMsg }}
          </div>
        </Transition>

        <!-- Next button -->
        <button v-if="answered" class="sk-btn-next" @click="nextQuestion">
          {{ questionIdx + 1 >= totalRounds ? 'RÉSULTATS 🌸' : 'SUIVANT ▶' }}
        </button>

      </div>

    </div>

  </div>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount, nextTick } from 'vue'
import { userStore } from './userStore.js'
import { playShiftSfx } from './shiftAudio.js'
import SHIFT_DATA from './nekoz-shift-data.json'
import { notifRecord } from './notifStore.js'
import { db } from './firebase.js'
import { doc, setDoc, updateDoc, getDoc } from 'firebase/firestore'

const props = defineProps({ config: { type: Object, default: () => ({}) } })
const emit  = defineEmits(['back-to-menu'])

// ── STATE ────────────────────────────────────────────────────
const bgCanvas    = ref(null)
const petals      = ref([])
const phase       = ref('game')

const totalRounds = 10
const questionIdx = ref(0)
const score       = ref(0)
const streak      = ref(0)
const bestStreak  = ref(0)
const correctCount = ref(0)
const answered    = ref(false)
const lastCorrect = ref(false)
const feedbackMsg = ref('')
const questionTimer = ref(10)
const isNewRecord = ref(false)

let timerInterval = null
let animFrame = null
let usedPairs = new Set()
let shuffledData = []

const currentPair = ref(null)
const leftCardClass  = ref('')
const rightCardClass = ref('')

// ── COMPUTED ─────────────────────────────────────────────────
const timerDashOffset = computed(() => {
  const pct = questionTimer.value / 10
  return 106.8 * (1 - pct)
})

const statIcon = computed(() => {
  if (!currentPair.value) return '📊'
  const stat = currentPair.value.left.stat
  const icons = { metacritic: '🎮', episodes: '📺', mal_score: '⭐', sales_M: '💰' }
  return icons[stat] || '📊'
})

const grade = computed(() => {
  const pct = correctCount.value / totalRounds
  if (pct >= 0.9) return '🌸 MAÎTRE DU SHIFT'
  if (pct >= 0.7) return '⛩ EXPERT'
  if (pct >= 0.5) return '🎋 SOLIDE'
  if (pct >= 0.3) return '🍃 EN APPRENTISSAGE'
  return '🌱 DÉBUTANT'
})

const gradeClass = computed(() => {
  const pct = correctCount.value / totalRounds
  if (pct >= 0.9) return 'grade-s'
  if (pct >= 0.7) return 'grade-a'
  if (pct >= 0.5) return 'grade-b'
  return 'grade-c'
})

const finalEmoji = computed(() => {
  const pct = correctCount.value / totalRounds
  if (pct >= 0.9) return '🌸'
  if (pct >= 0.7) return '⛩'
  if (pct >= 0.5) return '🎋'
  return '🌱'
})

// ── INIT ─────────────────────────────────────────────────────
onMounted(() => {
  initBg()
  spawnPetals()
  startGame()
})

onBeforeUnmount(() => {
  clearInterval(timerInterval)
  if (animFrame) cancelAnimationFrame(animFrame)
})

// ── GAME LOGIC ────────────────────────────────────────────────
function startGame() {
  phase.value = 'game'
  questionIdx.value = 0
  score.value = 0
  streak.value = 0
  bestStreak.value = 0
  correctCount.value = 0
  isNewRecord.value = false
  usedPairs.clear()

  // Filter by selected categories
  const cats = props.config?.categories || ['metacritic', 'episodes', 'mal_score', 'sales_M']
  shuffledData = SHIFT_DATA.filter(d => cats.includes(d.stat))
    .sort(() => Math.random() - 0.5)

  loadQuestion()
}

function loadQuestion() {
  answered.value = false
  feedbackMsg.value = ''
  leftCardClass.value = ''
  rightCardClass.value = ''

  // Pick two different items with the SAME stat for fair comparison
  const available = shuffledData.filter((_, i) => !usedPairs.has(i))
  if (available.length < 2) {
    usedPairs.clear()
    shuffledData = [...shuffledData].sort(() => Math.random() - 0.5)
  }

  // Group by stat, pick a random stat group, then pick 2 from that group
  const statGroups = {}
  shuffledData.forEach((item, i) => {
    if (!statGroups[item.stat]) statGroups[item.stat] = []
    statGroups[item.stat].push({ item, i })
  })

  const validStats = Object.entries(statGroups).filter(([, arr]) => arr.length >= 2)
  if (!validStats.length) { endGame(); return }

  const [, group] = validStats[Math.floor(Math.random() * validStats.length)]
  const shuffledGroup = [...group].sort(() => Math.random() - 0.5)
  const left  = shuffledGroup[0]
  const right = shuffledGroup[1]

  // Avoid equal values (boring question)
  if (left.item.value === right.item.value) {
    loadQuestion()
    return
  }

  usedPairs.add(left.i)
  usedPairs.add(right.i)
  currentPair.value = { left: left.item, right: right.item }

  startQuestionTimer()
}

function startQuestionTimer() {
  clearInterval(timerInterval)
  questionTimer.value = 10
  timerInterval = setInterval(() => {
    questionTimer.value--
    if (questionTimer.value <= 3 && questionTimer.value > 0) playShiftSfx('timer_low')
    if (questionTimer.value <= 0) {
      clearInterval(timerInterval)
      // Time's up — count as wrong
      handleAnswer(false, 'TEMPS ÉCOULÉ !')
    }
  }, 1000)
}

function guess(direction) {
  if (answered.value) return
  clearInterval(timerInterval)

  const left  = currentPair.value.left
  const right = currentPair.value.right
  const timeBonus = questionTimer.value  // 0–10 pts speed bonus

  let correct = false
  if (direction === 'higher') correct = right.value > left.value
  else correct = right.value < left.value

  handleAnswer(correct, null, timeBonus)
}

function handleAnswer(correct, msg = null, timeBonus = 0) {
  answered.value = true
  lastCorrect.value = correct

  if (correct) {
    correctCount.value++
    streak.value++
    if (streak.value > bestStreak.value) bestStreak.value = streak.value

    const streakMulti = Math.min(streak.value, 5)
    const pts = 10 + timeBonus + (streakMulti - 1) * 5
    score.value += pts

    leftCardClass.value  = 'card-correct'
    rightCardClass.value = 'card-correct'

    feedbackMsg.value = msg || (streak.value >= 3
      ? `🔥 STREAK x${streak.value}  +${pts} pts`
      : `✓ CORRECT  +${pts} pts`)

    if (streak.value >= 3) playShiftSfx('streak')
    else playShiftSfx('correct')
  } else {
    streak.value = 0
    leftCardClass.value  = 'card-wrong'
    rightCardClass.value = 'card-wrong'
    feedbackMsg.value = msg || '✗ INCORRECT'
    playShiftSfx('wrong')
  }
}

function nextQuestion() {
  feedbackMsg.value = ''
  if (questionIdx.value + 1 >= totalRounds) {
    endGame()
    return
  }
  questionIdx.value++
  loadQuestion()
}

async function endGame() {
  clearInterval(timerInterval)
  playShiftSfx('finish')
  phase.value = 'results'

  // Save to leaderboard + history
  if (userStore.user && userStore.profile) {
    const uid = userStore.user.uid
    const prev = userStore.profile.bestShiftScore || 0

    // Update history
    const newEntry = {
      date: new Date().toISOString(),
      gameType: 'shift',
      submode: 'solo',
      score: score.value,
      correct: correctCount.value,
      total: totalRounds,
      bestStreak: bestStreak.value,
    }
    const history = [...(userStore.profile.history || []), newEntry].slice(-20)

    const bestShiftScore = Math.max(prev || 0, score.value || 0)
    if ((score.value || 0) > (prev || 0)) isNewRecord.value = true

    // Save profile
    updateDoc(doc(db, 'users', uid), { history, bestShiftScore }).catch(() => {})
    setDoc(doc(db, 'shift_leaderboard', uid), {
      uid,
      pseudo: userStore.profile.pseudo,
      score: bestShiftScore,
      correct: correctCount.value,
      total: totalRounds,
      date: new Date().toISOString(),
    }).catch(() => {})

    if (isNewRecord.value) notifRecord(score.value + ' pts')
    userStore.profile = { ...userStore.profile, history, bestShiftScore }
  }
}

// ── HELPERS ──────────────────────────────────────────────────
function formatValue(val, stat) {
  if (stat === 'mal_score') return val.toFixed(1) + ' / 10'
  if (stat === 'sales_M') return val + ' M'
  if (stat === 'episodes') return val + ' ép.'
  return val + ' / 100'
}

function catLabel(cat) {
  return cat === 'games' ? '🎮 Jeux' : '📺 Anime'
}

// ── BG ───────────────────────────────────────────────────────
function spawnPetals() {
  petals.value = Array.from({ length: 14 }, (_, i) => ({
    id: i,
    style: {
      left: Math.random() * 100 + 'vw',
      animationDuration: (5 + Math.random() * 6) + 's',
      animationDelay: -(Math.random() * 12) + 's',
      fontSize: (0.7 + Math.random() * 0.7) + 'rem',
      opacity: 0.2 + Math.random() * 0.4,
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
    const g = ctx.createRadialGradient(canvas.width/2, canvas.height*.4, 0, canvas.width/2, canvas.height*.4, canvas.width*.65)
    g.addColorStop(0, 'rgba(70,8,35,0.35)')
    g.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.fillStyle = g; ctx.fillRect(0, 0, canvas.width, canvas.height)
    animFrame = requestAnimationFrame(draw)
  }
  draw()
}
</script>

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=Share+Tech+Mono&display=swap');

.sk-game-app {
  position: relative; width: 100vw; min-height: 100vh;
  background: #0d0008; font-family: 'Share Tech Mono', monospace;
  overflow: hidden; color: #ffb7d5;
}
.sk-bg-canvas { position: fixed; inset: 0; pointer-events: none; z-index: 0; }

/* Petals */
.sk-petals-wrap { position: fixed; inset: 0; pointer-events: none; z-index: 1; overflow: hidden; }
.sk-petal { position: absolute; top: -2rem; animation: petal-fall linear infinite; }
@keyframes petal-fall {
  0%   { transform: translateY(-2rem) rotate(0deg); opacity: 0; }
  10%  { opacity: 1; }
  90%  { opacity: 0.5; }
  100% { transform: translateY(105vh) rotate(360deg) translateX(30px); opacity: 0; }
}

/* ══ GAME ══ */
.sk-game-screen { position: relative; z-index: 10; min-height: 100vh; display: flex; flex-direction: column; }

/* Header */
.sk-game-header {
  display: flex; align-items: center; justify-content: space-between;
  padding: 12px 20px; border-bottom: 1px solid #ff80b018;
  background: rgba(13,0,8,0.9); position: sticky; top: 0; z-index: 20;
}
.sk-hdr-left  { display: flex; flex-direction: column; gap: 3px; min-width: 80px; }
.sk-hdr-right { min-width: 80px; text-align: right; }
.sk-q-counter { font-size: 0.8rem; color: #ff80b077; letter-spacing: 2px; }
.sk-streak    { font-size: 0.78rem; color: #ffcc44; letter-spacing: 1px; }
.sk-score-live { font-size: 0.95rem; color: #ffb7d5; letter-spacing: 2px; }

/* Timer ring */
.sk-hdr-center { display: flex; align-items: center; justify-content: center; }
.sk-timer-ring { position: relative; width: 44px; height: 44px; }
.sk-timer-svg  { width: 44px; height: 44px; }
.sk-timer-svg circle { transition: stroke-dashoffset 0.9s linear; }
.timer-danger  { stroke: #ff4466 !important; }
.sk-timer-num  {
  position: absolute; inset: 0; display: flex; align-items: center; justify-content: center;
  font-size: 0.82rem; color: #ff80b0; letter-spacing: 1px;
}
.sk-timer-num.danger { color: #ff4466; animation: blink .5s infinite; }
@keyframes blink { 0%,100%{opacity:1} 50%{opacity:0.3} }

/* Question area */
.sk-question-area {
  flex: 1; display: flex; flex-direction: column;
  align-items: center; padding: 20px 12px; gap: 16px;
  max-width: 700px; width: 100%; margin: 0 auto;
}
.sk-stat-label {
  display: flex; align-items: center; gap: 8px;
  font-size: 0.7rem; color: #ff80b077; letter-spacing: 3px;
  border: 1px solid #ff80b015; padding: 5px 14px;
}

/* Cards */
.sk-cards-wrap {
  display: flex; align-items: stretch; gap: 12px; width: 100%;
}
.sk-card {
  flex: 1; background: rgba(255,128,176,0.05);
  border: 1px solid #ff80b022; padding: 20px 14px;
  display: flex; flex-direction: column; align-items: center; gap: 8px;
  text-align: center; transition: all 0.3s;
  clip-path: polygon(8px 0%,100% 0%,calc(100% - 8px) 100%,0% 100%);
}
.sk-card.card-correct { background: rgba(68,255,136,0.08); border-color: #44ff8855; }
.sk-card.card-wrong   { background: rgba(255,68,68,0.08); border-color: #ff444455; }

.sk-card-emoji { font-size: 1.8rem; }
.sk-card-name  { font-size: 0.82rem; color: #ffb7d5; letter-spacing: 1px; line-height: 1.3; min-height: 32px; display: flex; align-items: center; justify-content: center; }
.sk-card-value { font-size: 1.3rem; color: #ff80b0; letter-spacing: 2px; font-weight: bold; min-height: 28px; }
.sk-card-value.revealed { color: #ffb7d5; text-shadow: 0 0 10px #ff80b066; animation: val-reveal 0.3s ease-out; }
@keyframes val-reveal { from { transform: scale(0.8); opacity: 0; } to { transform: scale(1); opacity: 1; } }
.sk-hidden-val { color: #ff80b033; letter-spacing: 6px; font-size: 1rem; }
.sk-card-cat   { font-size: 0.55rem; color: #ff80b044; letter-spacing: 2px; }

/* VS column */
.sk-vs-col {
  display: flex; flex-direction: column; align-items: center;
  justify-content: center; gap: 10px; flex-shrink: 0; width: 60px;
}
.sk-vs-badge {
  font-size: 0.72rem; color: #ff80b055; border: 1px solid #ff80b022;
  padding: 3px 6px; letter-spacing: 2px;
}
.sk-vs-arrows { display: flex; flex-direction: column; gap: 8px; }
.sk-arrow-btn {
  display: flex; flex-direction: column; align-items: center; gap: 2px;
  background: rgba(255,128,176,0.08); border: 1px solid #ff80b033;
  color: #ffb7d5; cursor: pointer; padding: 8px 10px;
  font-size: 1rem; transition: all 0.15s;
  clip-path: polygon(6px 0%,100% 0%,calc(100% - 6px) 100%,0% 100%);
}
.sk-arrow-btn:hover { background: rgba(255,128,176,0.2); border-color: #ff80b077; transform: scale(1.05); }
.sk-arrow-label { font-size: 0.5rem; letter-spacing: 1px; color: #ff80b077; }

.sk-higher:hover { border-color: #44ff88aa; color: #44ff88; }
.sk-lower:hover  { border-color: #ff4466aa; color: #ff4466; }

.sk-result-badge {
  width: 36px; height: 36px; border-radius: 50%;
  display: flex; align-items: center; justify-content: center;
  font-size: 1.1rem; font-weight: bold; border: 2px solid;
}
.sk-result-badge.correct { color: #44ff88; border-color: #44ff88; background: rgba(68,255,136,0.1); }
.sk-result-badge.wrong   { color: #ff4466; border-color: #ff4466; background: rgba(255,68,102,0.1); }

/* Feedback */
.sk-feedback {
  font-size: 0.82rem; letter-spacing: 2px; padding: 8px 20px;
  border: 1px solid; text-align: center;
}
.sk-feedback.correct { color: #44ff88; border-color: #44ff8844; background: rgba(68,255,136,0.06); }
.sk-feedback.wrong   { color: #ff4466; border-color: #ff446644; background: rgba(255,68,102,0.06); }

/* Next button */
.sk-btn-next {
  padding: 13px 32px; background: rgba(255,128,176,0.1);
  border: 1px solid #ff80b055; color: #ffb7d5;
  font-family: 'Share Tech Mono', monospace; font-size: 0.88rem;
  letter-spacing: 2px; cursor: pointer; transition: all 0.2s;
  clip-path: polygon(10px 0%,100% 0%,calc(100% - 10px) 100%,0% 100%);
}
.sk-btn-next:hover { background: rgba(255,128,176,0.22); box-shadow: 0 0 20px #ff80b022; }

/* ══ RESULTS ══ */
.sk-results-screen {
  position: relative; z-index: 10; min-height: 100vh;
  display: flex; align-items: center; justify-content: center;
}
.sk-res-box {
  width: min(460px,94vw); background: rgba(13,0,8,0.95);
  border: 1px solid #ff80b033; padding: 32px 28px;
  box-shadow: 0 0 60px #ff80b015; text-align: center;
  animation: res-in 0.4s ease-out;
}
@keyframes res-in { from { opacity:0; transform: translateY(20px); } to { opacity:1; transform: translateY(0); } }
.sk-res-title { font-size: 0.82rem; color: #ff80b077; letter-spacing: 4px; margin-bottom: 16px; border-bottom: 1px solid #ff80b015; padding-bottom: 14px; }
.sk-res-emoji { font-size: 3.5rem; margin-bottom: 8px; }
.sk-res-score { font-size: 4rem; color: #ff80b0; text-shadow: 0 0 30px #ff80b066; line-height: 1; }
.sk-res-score-label { font-size: 0.65rem; color: #ff80b055; letter-spacing: 4px; margin-bottom: 16px; }
.sk-res-grade { font-size: 0.88rem; letter-spacing: 2px; margin-bottom: 20px; }
.grade-s { color: #ff80b0; text-shadow: 0 0 15px #ff80b066; }
.grade-a { color: #ffb7d5; }
.grade-b { color: #ffcc44; }
.grade-c { color: #ff6644; }
.sk-res-stats { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 20px; }
.sk-rs { background: rgba(255,128,176,0.05); border: 1px solid #ff80b015; padding: 10px; display: flex; flex-direction: column; gap: 3px; }
.sk-rs-v { font-size: 1.3rem; color: #ff80b0; }
.sk-rs-l { font-size: 0.58rem; color: #ff80b044; letter-spacing: 1px; }
.sk-new-record { font-size: 0.75rem; color: #ffcc44; letter-spacing: 2px; margin-bottom: 16px; animation: pulse-rec 1s infinite; }
@keyframes pulse-rec { 0%,100%{opacity:1} 50%{opacity:0.4} }
.sk-res-actions { display: flex; gap: 12px; }
.sk-btn-action {
  flex: 1; padding: 12px; background: rgba(255,128,176,0.08);
  border: 1px solid #ff80b033; color: #ffb7d5;
  font-family: 'Share Tech Mono', monospace; font-size: 0.8rem;
  letter-spacing: 2px; cursor: pointer; transition: all 0.2s;
  clip-path: polygon(8px 0%,100% 0%,calc(100% - 8px) 100%,0% 100%);
}
.sk-btn-action:hover { background: rgba(255,128,176,0.18); }
.sk-btn-retry { border-color: #ff80b055; }

/* Pop transition */
.sk-pop-enter-active { transition: all 0.25s cubic-bezier(0.34,1.56,0.64,1); }
.sk-pop-enter-from   { opacity: 0; transform: scale(0.8); }
</style>
