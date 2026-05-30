<template>
  <div class="nekoz-app" :class="['theme-' + (props.config?.theme || 'cyber')]">
    <canvas ref="matrixCanvas" class="matrix-bg"></canvas>
    <div class="scanlines"></div>

    <!-- Victory Overlay -->
    <Transition name="overlay">
      <div v-if="gridCompleted" class="victory-overlay">

        <!-- ── FINAL SCORE SCREEN (after grid 3) ── -->
        <div v-if="gameFinished" class="victory-panel final-panel">
          <div class="final-title">// SYSTEM_NEKOZ: COMPLETE //</div>
          <div class="final-subtitle">TOUTES LES GRILLES NEUTRALISÉES</div>

          <div class="score-grid">
            <div v-for="(t, i) in gridTimes" :key="i" class="score-row">
              <span class="score-label">GRILLE {{ i + 1 }}</span>
              <div class="score-bar-wrap">
                <div class="score-bar" :style="{ width: Math.min(100, (t / (30*60)) * 100) + '%' }"></div>
              </div>
              <span class="score-time">{{ Math.floor(t/60).toString().padStart(2,'0') }}:{{ (t%60).toString().padStart(2,'0') }}</span>
            </div>
          </div>

          <div class="score-divider"></div>

          <div class="score-total-row">
            <span class="score-total-label">TEMPS TOTAL</span>
            <span class="score-total-time">{{ formattedTotal }}</span>
          </div>

          <div class="score-rating" :style="{ color: scoreRating.color, borderColor: scoreRating.color, boxShadow: `0 0 20px ${scoreRating.color}44` }">
            {{ scoreRating.label }}
          </div>

          <!-- ELO GAIN BLOCK -->
          <div v-if="eloGained > 0" class="elo-gain-block">
            <div class="elo-gain-title">// ELO GAGNÉ //</div>
            <div class="elo-gain-amount">+{{ eloGained }}</div>
            <div v-if="eloNewRank" class="elo-gain-rank"
              :style="{ color: eloNewRank.color, textShadow: '0 0 10px ' + eloNewRank.glow }">
              {{ eloNewRank.icon }} {{ eloNewRank.label }}
            </div>
            <div class="elo-gain-total">{{ fmtElo(eloNewTotal) }} ELO</div>
          </div>

          <div class="final-secret">MOT SECRETS: <span class="secret-reveal">{{ secretWord }}</span></div>

          <button class="btn-next btn-finish" @click="restartGame">↺ NOUVELLE PARTIE</button>
        </div>

        <!-- ── GRID COMPLETE SCREEN (grids 1 & 2) ── -->
        <div v-else class="victory-panel">
          <div class="victory-glitch">GRILLE {{ currentGrid }} COMPLÉTÉE</div>
          <div class="victory-sub">NIVEAU {{ currentGrid }}/3 NEUTRALISÉ</div>

          <div class="inter-times">
            <div class="grid-time-row">
              <span class="gt-label">⏱ TEMPS GRILLE {{ currentGrid }}</span>
              <span class="gt-value">{{ gridTimes[gridTimes.length-1] ? (Math.floor(gridTimes[gridTimes.length-1]/60).toString().padStart(2,'0') + ':' + (gridTimes[gridTimes.length-1]%60).toString().padStart(2,'0')) : '—' }}</span>
            </div>
            <div class="grid-time-row total-row">
              <span class="gt-label">⬡ CHRONO GLOBAL</span>
              <span class="gt-value gt-total">{{ formattedTotal }}</span>
            </div>
          </div>

          <div class="victory-secret">MOT SECRET: <span class="secret-reveal">{{ secretWord }}</span></div>
          <button class="btn-next" @click="nextGrid"><span>▶ GRILLE SUIVANTE</span></button>
        </div>

      </div>
    </Transition>

    <!-- HUD -->
    <header class="hud">
      <div class="hud-left">
        <button class="hud-back" @click="emit('back-to-menu')">◀ MENU</button>
        <span class="hud-label">SYSTEM_NEKOZ:</span>
        <span class="hud-grid">GRILLE {{ currentGrid }}/3</span>
      </div>
      <div class="hud-center">
        <span class="hud-title">⬡ NEKOZ CROSSPLAY ⬡</span>
      </div>
      <div class="hud-right">
        <span class="hud-label">CHRONO:</span>
        <span class="hud-timer" :class="{ 'timer-warning': timeLeft < 300, 'timer-critical': timeLeft < 60 }">
          {{ formattedTime }}
        </span>
      </div>
    </header>

    <!-- Game -->
    <div v-if="!gridReady" class="loading-grid">⟳ GÉNÉRATION DE LA GRILLE...</div>
    <main v-else class="game-area">
      <aside class="clues-panel">
        <div class="clues-title">// HORIZONTAL</div>
        <ul class="clues-list">
          <li
            v-for="clue in horizontalClues" :key="clue.id"
            class="clue-item"
            :class="{ 'clue-solved': clue.solved, 'clue-active': clue.wordIdx === activeWordId }"
            @click="goToClue(clue.wordIdx)"
          >
            <span class="clue-num">{{ clue.id }}.</span>
            <span class="clue-text">{{ clue.hint }}</span>
          </li>
        </ul>
      </aside>

      <section class="grid-container">
        <div class="grid" :style="{ gridTemplateColumns: `repeat(${GRID_SIZE}, 1fr)` }">
          <div
            v-for="(cell, idx) in grid"
            :key="idx"
            class="cell"
            :class="{
              'cell-black': cell.isBlack,
              'cell-first': cell.isFirst && !cell.isBlack,
              'cell-active': activeCell === idx && !cell.locked,
              'cell-highlighted': highlightedCells.includes(idx) && activeCell !== idx && !cell.locked,
              'cell-locked': cell.locked,
            }"
            @mousedown.prevent="handleCellClick(idx)" @touchstart.prevent="handleCellClick(idx)"
          >
            <span v-if="cell.clueNumber && !cell.isBlack" class="cell-number">{{ cell.clueNumber }}</span>
            <span v-if="activeCell === idx" class="cell-pulse"></span>
            <span v-if="!cell.isBlack" class="cell-letter">{{ cell.input }}</span>
          </div>
        </div>

        <!-- Secret Word Bar -->
        <div class="secret-bar">
          <div class="secret-top">
            <span class="secret-label">// MOT_SECRET:</span>
            <div class="secret-letters" :class="{ 'secret-hot': revealedSecretCount >= Math.ceil((secretWord?.length ?? 5) / 2) }">
              <div v-for="(letter, i) in secretLetters" :key="i" class="secret-letter" :class="{ 'secret-found': letter.found }">
                {{ letter.found ? letter.char : '_' }}
              </div>
            </div>
            <span class="secret-progress">{{ revealedSecretCount }}/{{ secretWord?.length ?? 5 }}</span>
            <span v-if="revealedSecretCount >= Math.ceil((secretWord?.length ?? 5) / 2)" class="secret-hint-badge">⚡ DEVINE !</span>
          </div>
          <div class="secret-input-area">
            <span class="secret-label">GUESS:</span>
            <input
              v-model="secretGuess"
              class="secret-guess-input"
              :placeholder="'_'.repeat(secretLetters.length)"
              maxlength="20"
              @keydown.enter="checkSecretGuess"
            />
            <button class="btn-guess" @click="checkSecretGuess">⏎ VALIDER</button>
          </div>
        </div>
      </section>

      <aside class="clues-panel">
        <div class="clues-title">// VERTICAL</div>
        <ul class="clues-list">
          <li
            v-for="clue in verticalClues" :key="clue.id"
            class="clue-item"
            :class="{ 'clue-solved': clue.solved, 'clue-active': clue.wordIdx === activeWordId }"
            @click="goToClue(clue.wordIdx)"
          >
            <span class="clue-num">{{ clue.id }}.</span>
            <span class="clue-text">{{ clue.hint }}</span>
          </li>
        </ul>
      </aside>
    </main>

    <!-- Invisible keyboard trap -->
    <input ref="keyTrap" class="key-trap" @keydown="onKeyTrap" />

    <!-- ── CLAVIER VIRTUEL MOBILE ── -->
    <Transition name="kb-slide">
      <div v-if="activeCell >= 0 && isMobile" class="virtual-keyboard">
        <div class="kb-word-hint" v-if="activeWordId >= 0">
          <span class="kb-clue-num">{{ placedWords[activeWordId]?.clueNumber }}.</span>
          <span class="kb-clue-dir">{{ placedWords[activeWordId]?.direction === 'horizontal' ? '→' : '↓' }}</span>
          <span class="kb-clue-text">{{ placedWords[activeWordId]?.hint }}</span>
        </div>
        <div class="kb-row" v-for="row in kbRows" :key="row[0]">
          <button
            v-for="k in row" :key="k"
            class="kb-key"
            :class="{ 'kb-wide': k === '⌫' || k === '→' }"
            @touchstart.prevent="onVirtualKey(k)"
            @mousedown.prevent="onVirtualKey(k)"
          >{{ k }}</button>
        </div>
        <button class="kb-close" @touchstart.prevent="activeCell = -1" @mousedown.prevent="activeCell = -1">✕ FERMER</button>
      </div>
    </Transition>

    <Transition name="fade">
      <div v-if="errorMsg" class="error-flash">{{ errorMsg }}</div>
    </Transition>
  </div>
</template>

<script setup>
import { playSfx, startMusic, stopMusic } from './audioEngine.js'
import { ref, computed, onMounted, onBeforeUnmount, nextTick } from 'vue'
import { saveGameResult, userStore } from './userStore.js'
import { getRank, fmtElo } from './eloSystem.js'
import WORD_DATABASE from './nekoz-words.json'

const emit = defineEmits(['back-to-menu'])

const props = defineProps({
  config: {
    type: Object,
    default: () => ({
      difficulty: 'normal',
      categories: ['gaming', 'tech', 'geek', 'console', 'games', 'pokemon'],
      theme: 'cyber',
      sfx: true,
      music: false,
    })
  }
})

const GRID_SIZE = 12
const WORDS_PER_GRID = 10

const TIMER_DURATION = computed(() => {
  const map = { easy: 45 * 60, normal: 30 * 60, hard: 20 * 60, hell: 10 * 60 }
  return map[props.config?.difficulty] ?? 30 * 60
})


// ── STATE ──────────────────────────────────────────────────────
const matrixCanvas = ref(null)
const keyTrap = ref(null)
const grid = ref([])
const placedWords = ref([])
const activeCell = ref(-1)
const activeWordId = ref(-1)
const activeDirection = ref('horizontal')
const highlightedCells = ref([])
const currentGrid = ref(1)
const gridCompleted = ref(false)
const gameFinished = ref(false)
const gridTimes = ref([])        // seconds spent per grid
const secretGuess = ref('')
const errorMsg = ref('')
const timeLeft = ref(0)      // remaining time (counts down)
const totalElapsedMs = ref(0)  // global elapsed time across all grids
let globalTimerInterval = null // single global timer
let timerInterval = null
let matrixInterval = null

const isMobile = ref(false)
const kbRows = [
  ['A','Z','E','R','T','Y','U','I','O','P'],
  ['Q','S','D','F','G','H','J','K','L','M'],
  ['W','X','C','V','B','N','⌫','→'],
]

// ── COMPUTED ───────────────────────────────────────────────────
const gridReady = computed(() => grid.value.some(c => !c.isBlack))

const formattedTime = computed(() => {
  const m = Math.floor(timeLeft.value / 60).toString().padStart(2, '0')
  const s = (timeLeft.value % 60).toString().padStart(2, '0')
  return `${m}:${s}`
})
const horizontalClues = computed(() =>
  placedWords.value
    .map((w, i) => ({ ...w, wordIdx: i }))
    .filter(w => w.direction === 'horizontal' && w.clueNumber > 0)
    .map(w => ({ id: w.clueNumber, hint: w.hint || '—', solved: w.solved, wordIdx: w.wordIdx }))
    .sort((a, b) => a.id - b.id)
)
const verticalClues = computed(() =>
  placedWords.value
    .map((w, i) => ({ ...w, wordIdx: i }))
    .filter(w => w.direction === 'vertical' && w.clueNumber > 0)
    .map(w => ({ id: w.clueNumber, hint: w.hint || '—', solved: w.solved, wordIdx: w.wordIdx }))
    .sort((a, b) => a.id - b.id)
)
const secretWord = ref('')        // chosen from DB, letters = first letters of placed words
const secretLetterOrder = ref([]) // shuffled reveal order [0..4]
const revealedSecretCount = computed(() => {
  // 1 lettre révélée par mot résolu, max 50% du mot secret
  const solved = placedWords.value.filter(w => w.solved).length
  const maxReveal = Math.ceil(secretWord.value.length / 2)
  // Scale: each solved word reveals a fraction of the secret
  const perWord = secretWord.value.length / WORDS_PER_GRID
  const revealed = Math.floor(solved * perWord)
  return Math.min(revealed, maxReveal)
})

const totalElapsed = computed(() => gridTimes.value.reduce((a, b) => a + b, 0))

const formattedTotal = computed(() => {
  const t = totalElapsedMs.value
  const m = Math.floor(t / 60).toString().padStart(2, '0')
  const s = (t % 60).toString().padStart(2, '0')
  return `${m}:${s}`
})

const scoreRating = computed(() => {
  const t = totalElapsed.value
  if (t < 10 * 60) return { label: 'S — CYBER GENIUS',   color: '#ff0055' }
  if (t < 18 * 60) return { label: 'A — ELITE HACKER',   color: '#00f2ff' }
  if (t < 24 * 60) return { label: 'B — GRID MASTER',    color: '#00ffaa' }
  if (t < 28 * 60) return { label: 'C — DECENT RUN',     color: '#ffaa00' }
  return              { label: 'D — KEEP TRAINING',  color: '#888' }
})
// secretLetters: shows letters in the SHUFFLED reveal order
// Each slot is revealed when enough words are solved
const secretLetters = computed(() => {
  const word = secretWord.value
  if (!word) return []
  const order = secretLetterOrder.value  // e.g. [2,0,4,1,3] for a 5-letter word
  const revealed = revealedSecretCount.value
  // Build display: N slots in WORD ORDER, revealed based on shuffled order
  return word.split('').map((ch, posInWord) => {
    // Is this position revealed yet?
    // posInWord is revealed if it appears in order[0..revealed-1]
    const revealedPositions = order.slice(0, revealed)
    return {
      char: ch,
      found: revealedPositions.includes(posInWord),
    }
  })
})

// ── MATRIX RAIN ────────────────────────────────────────────────
function initMatrix() {
  const canvas = matrixCanvas.value
  if (!canvas) return
  const ctx = canvas.getContext('2d')
  canvas.width = window.innerWidth
  canvas.height = window.innerHeight
  const cols = Math.floor(canvas.width / 20)
  const drops = Array(cols).fill(1)
  const chars = 'アイウエオカキクケコサシスセソタチツテトナニヌネノ0123456789ABCDEF<>/\\|[]{}=+-*'
  function draw() {
    ctx.fillStyle = 'rgba(0,8,20,0.05)'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.fillStyle = 'rgba(0,242,255,0.07)'
    ctx.font = '14px monospace'
    drops.forEach((y, i) => {
      ctx.fillText(chars[Math.floor(Math.random() * chars.length)], i * 20, y * 20)
      if (y * 20 > canvas.height && Math.random() > 0.975) drops[i] = 0
      drops[i]++
    })
  }
  matrixInterval = setInterval(draw, 60)
}

// ── GRID GENERATION ────────────────────────────────────────────
function shuffle(arr) {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

function makeEmptyGrid() {
  return Array.from({ length: GRID_SIZE * GRID_SIZE }, () => ({
    letter: '', input: '', isBlack: true, isFirst: false,
    clueNumber: null, correct: false, locked: false, wordIds: [],
  }))
}

function canPlace(g, word, row, col, dir) {
  const len = word.length
  if (dir === 'horizontal') {
    if (col + len > GRID_SIZE) return false
    // No word immediately before/after
    if (col > 0 && !g[row * GRID_SIZE + col - 1].isBlack) return false
    if (col + len < GRID_SIZE && !g[row * GRID_SIZE + col + len].isBlack) return false
    let intersections = 0
    for (let i = 0; i < len; i++) {
      const idx = row * GRID_SIZE + col + i
      const c = g[idx]
      if (!c.isBlack) {
        // Shared cell must match letter
        if (c.letter !== word[i]) return false
        intersections++
      } else {
        // Empty cell: neighbors above/below must be black (no parallel word touching)
        if (row > 0 && !g[(row - 1) * GRID_SIZE + col + i].isBlack) return false
        if (row < GRID_SIZE - 1 && !g[(row + 1) * GRID_SIZE + col + i].isBlack) return false
      }
    }
    // Must intersect at least one existing word (no floating words)
    if (intersections === 0 && g.some(c => !c.isBlack)) return false
  } else {
    if (row + len > GRID_SIZE) return false
    if (row > 0 && !g[(row - 1) * GRID_SIZE + col].isBlack) return false
    if (row + len < GRID_SIZE && !g[(row + len) * GRID_SIZE + col].isBlack) return false
    let intersections = 0
    for (let i = 0; i < len; i++) {
      const idx = (row + i) * GRID_SIZE + col
      const c = g[idx]
      if (!c.isBlack) {
        if (c.letter !== word[i]) return false
        intersections++
      } else {
        // Empty cell: neighbors left/right must be black
        if (col > 0 && !g[(row + i) * GRID_SIZE + col - 1].isBlack) return false
        if (col < GRID_SIZE - 1 && !g[(row + i) * GRID_SIZE + col + 1].isBlack) return false
      }
    }
    if (intersections === 0 && g.some(c => !c.isBlack)) return false
  }
  return true
}

function placeWord(g, word, row, col, dir, wid) {
  for (let i = 0; i < word.length; i++) {
    const idx = dir === 'horizontal' ? row * GRID_SIZE + col + i : (row + i) * GRID_SIZE + col
    g[idx].isBlack = false
    g[idx].letter = word[i]
    if (!g[idx].wordIds.includes(wid)) g[idx].wordIds.push(wid)
  }
}



function makeLetterOrder(len) {
  // Generate a random permutation of [0..len-1] — the reveal order
  const arr = Array.from({ length: len }, (_, i) => i)
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}

function buildCrossword(wordList) {
  // Place wordList into a grid, return {g, placed} or null
  const g = makeEmptyGrid()
  const placed = []
  const fw = wordList[0]
  const fc = Math.floor((GRID_SIZE - fw.word.length) / 2)
  const fr = Math.floor(GRID_SIZE / 2)
  if (fc < 0) return null
  placeWord(g, fw.word, fr, fc, 'horizontal', 0)
  placed.push({ id: 0, word: fw.word, hint: fw.hint, row: fr, col: fc, direction: 'horizontal', startIdx: fr * GRID_SIZE + fc, clueNumber: 1, solved: false })

  for (let wi = 1; wi < wordList.length; wi++) {
    const { word, hint } = wordList[wi]
    const options = []
    for (const pw of placed) {
      for (let pi = 0; pi < pw.word.length; pi++) {
        for (let wi2 = 0; wi2 < word.length; wi2++) {
          if (pw.word[pi] !== word[wi2]) continue
          const dir = pw.direction === 'horizontal' ? 'vertical' : 'horizontal'
          const row = Math.floor(dir === 'vertical' ? pw.row - wi2 : pw.row + pi)
          const col = Math.floor(dir === 'vertical' ? pw.col + pi : pw.col - wi2)
          if (row < 0 || col < 0) continue
          if (canPlace(g, word, row, col, dir)) options.push({ row, col, dir })
        }
      }
    }
    if (options.length === 0) continue  // skip unplaceable words
    const opt = options[Math.floor(Math.random() * options.length)]
    const wid = placed.length
    placeWord(g, word, opt.row, opt.col, opt.dir, wid)
    placed.push({ id: wid, word, hint, row: opt.row, col: opt.col, direction: opt.dir, startIdx: opt.row * GRID_SIZE + opt.col, clueNumber: 0, solved: false })
  }
  return { g, placed }
}

function generateGrid() {
  const cats = props.config?.categories
  const diff = props.config?.difficulty || 'normal'
  // Word length range per difficulty
  const lengthRange = {
    easy:   { min: 3, max: 5 },
    normal: { min: 4, max: 7 },
    hard:   { min: 5, max: 9 },
    hell:   { min: 6, max: 12 },
  }[diff] || { min: 4, max: 7 }

  // Word difficulty per game difficulty
  const wordDiffs = {
    easy:   ['facile'],
    normal: ['facile', 'normal'],
    hard:   ['normal', 'difficile'],
    hell:   ['difficile', 'extreme'],
  }[diff] || ['facile', 'normal']

  // Safety: only allow pure uppercase alpha words
  const validDB = WORD_DATABASE.filter(w => w.word && /^[A-Z]+$/.test(w.word))
  const basePool = (cats && cats.length)
    ? validDB.filter(w => cats.includes(w.category))
    : validDB
  // Filter by word difficulty (with length as fallback if no difficulty field)
  const filteredPool = basePool.filter(w => {
    if (w.difficulty) return wordDiffs.includes(w.difficulty)
    return w.word.length >= lengthRange.min && w.word.length <= lengthRange.max
  })
  const db = filteredPool.length >= 15 ? filteredPool : (basePool.length >= 10 ? basePool : WORD_DATABASE)

  // ── Build crossword with 10 normal words ──
  let finalGrid = null
  for (let attempt = 0; attempt < 20 && !finalGrid; attempt++) {
    const selected = shuffle(db).slice(0, WORDS_PER_GRID + 5)  // extra candidates in case some can't place
    const result = buildCrossword(selected)
    if (result && result.placed.length >= WORDS_PER_GRID) {
      // Trim to exactly WORDS_PER_GRID and deduplicate
      const seen = new Set()
      const deduped = result.placed.filter(pw => {
        const key = pw.startIdx + '_' + pw.direction
        if (seen.has(key)) return false
        seen.add(key); return true
      }).slice(0, WORDS_PER_GRID)

      deduped.sort((a, b) => a.startIdx - b.startIdx)
      deduped.forEach((pw, i) => {
        pw.clueNumber = i + 1
        result.g[pw.startIdx].clueNumber = i + 1
        result.g[pw.startIdx].isFirst = true
      })
      // Erase ghost cells: cells that only belong to words NOT in deduped
      const keptIds = new Set(deduped.map(pw => pw.id))
      result.g.forEach(cell => {
        if (!cell.isBlack) {
          const keptWordIds = cell.wordIds.filter(id => keptIds.has(id))
          if (keptWordIds.length === 0) {
            // This cell only belongs to removed words → make it black/empty
            cell.isBlack = true
            cell.letter = ''
            cell.wordIds = []
            cell.clueNumber = null
            cell.isFirst = false
          } else {
            cell.wordIds = keptWordIds
          }
        }
      })
      finalGrid = { g: result.g, placed: deduped }
    }
  }

  if (!finalGrid) {
    // Last resort fallback — take whatever we got
    const selected = shuffle(db).slice(0, WORDS_PER_GRID)
    const result = buildCrossword(selected)
    const placed = result?.placed || []
    placed.sort((a, b) => a.startIdx - b.startIdx)
    placed.forEach((pw, i) => {
      pw.clueNumber = i + 1
      if (result?.g) {
        result.g[pw.startIdx].clueNumber = i + 1
        result.g[pw.startIdx].isFirst = true
      }
    })
    finalGrid = { g: result?.g || makeEmptyGrid(), placed }
  }

  grid.value = finalGrid.g
  placedWords.value = finalGrid.placed

  // ── Pick 1 secret word — totally separate from the grid ──
  const usedWords = new Set(finalGrid.placed.map(p => p.word))
  const secretPool = shuffle(
    WORD_DATABASE.filter(w => {
      const l = w.word.length
      return l >= 5 && l <= 8 && !usedWords.has(w.word)
    })
  )
  const secret = secretPool[0]
  secretWord.value = secret ? secret.word : 'NEKOZ'
  secretLetterOrder.value = makeLetterOrder(secretWord.value.length)
}

// ── CELL SELECTION ─────────────────────────────────────────────
function findWordId(cellIdx, dir) {
  // Find the index in placedWords array matching direction
  return placedWords.value.findIndex(w => {
    if (w.direction !== dir) return false
    const cells = getWordCells(w)
    return cells.includes(cellIdx)
  })
}

function getWordCells(w) {
  return Array.from({ length: w.word.length }, (_, i) =>
    w.direction === 'horizontal' ? w.row * GRID_SIZE + w.col + i : (w.row + i) * GRID_SIZE + w.col
  )
}

function handleCellClick(idx) {
  const cell = grid.value[idx]
  if (cell.isBlack) return
  // Locked cells: highlight word but don't set as active typing cell

  if (activeCell.value === idx) {
    // Toggle direction if cell belongs to two words
    const wH = findWordId(idx, 'horizontal')
    const wV = findWordId(idx, 'vertical')
    if (wH >= 0 && wV >= 0) {
      const newDir = activeDirection.value === 'horizontal' ? 'vertical' : 'horizontal'
      activeDirection.value = newDir
      activeWordId.value = newDir === 'horizontal' ? wH : wV
    }
  } else {
    activeCell.value = idx
    // Pick word in current direction, or fall back
    let wid = findWordId(idx, activeDirection.value)
    if (wid < 0) {
      const other = activeDirection.value === 'horizontal' ? 'vertical' : 'horizontal'
      wid = findWordId(idx, other)
      if (wid >= 0) activeDirection.value = other
    }
    activeWordId.value = wid
  }

  highlightCurrentWord(idx)
  nextTick(() => keyTrap.value?.focus())
}

function highlightCurrentWord(idx) {
  const wid = activeWordId.value
  if (wid < 0) { highlightedCells.value = []; return }
  const w = placedWords.value[wid]
  if (!w) { highlightedCells.value = []; return }
  highlightedCells.value = getWordCells(w)
}

// ── KEYBOARD (single hidden trap) ─────────────────────────────
function onKeyTrap(event) {
  const idx = activeCell.value
  if (idx < 0) return
  const key = event.key

  if (['ArrowRight','ArrowLeft','ArrowDown','ArrowUp'].includes(key)) {
    event.preventDefault()
    if (key === 'ArrowRight')      { activeDirection.value = 'horizontal'; syncWordId(idx); advanceCursor(idx,  1) }
    else if (key === 'ArrowLeft')  { activeDirection.value = 'horizontal'; syncWordId(idx); advanceCursor(idx, -1) }
    else if (key === 'ArrowDown')  { activeDirection.value = 'vertical';   syncWordId(idx); advanceCursor(idx,  1) }
    else if (key === 'ArrowUp')    { activeDirection.value = 'vertical';   syncWordId(idx); advanceCursor(idx, -1) }
    return
  }

  if (key === 'Backspace') {
    event.preventDefault()
    if (grid.value[idx].locked) {
      // Can't erase locked cells — just move back
      advanceCursor(idx, -1)
    } else if (grid.value[idx].input) {
      grid.value[idx].input = ''
      grid.value[idx].correct = false
    } else {
      advanceCursor(idx, -1)
    }
    return
  }

  if (key === 'Tab') {
    event.preventDefault()
    jumpToNextWord()
    return
  }

  if (/^[a-zA-ZÀ-ÿ]$/.test(key)) {
    event.preventDefault()
    const letter = key.toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    if (grid.value[idx].locked) { advanceCursor(idx, 1); return }
    grid.value[idx].input = letter
    grid.value[idx].correct = letter === grid.value[idx].letter
    playSfx('key', props.config?.sfx ?? true)
    checkWords()
    advanceCursor(idx, 1)
  }
}

// Re-sync activeWordId when direction changes via arrows
function syncWordId(idx) {
  const wid = findWordId(idx, activeDirection.value)
  if (wid >= 0) activeWordId.value = wid
}

// Advance cursor strictly within the active word
function advanceCursor(fromIdx, delta) {
  const wid = activeWordId.value
  if (wid < 0) return
  const w = placedWords.value[wid]
  if (!w) return
  const wordCells = getWordCells(w)
  const pos = wordCells.indexOf(fromIdx)
  if (pos < 0) return
  const nextPos = pos + delta
  if (nextPos >= 0 && nextPos < wordCells.length) {
    activeCell.value = wordCells[nextPos]
    // activeWordId stays the same — we're still in the same word
    highlightCurrentWord(wordCells[nextPos])
    nextTick(() => keyTrap.value?.focus())
  }
  // If out of bounds: stay on last/first cell (don't jump to another word)
}

function jumpToNextWord() {
  const wid = activeWordId.value
  if (wid < 0) return
  const nwid = (wid + 1) % placedWords.value.length
  const nw = placedWords.value[nwid]
  activeWordId.value = nwid
  activeDirection.value = nw.direction
  activeCell.value = nw.startIdx
  highlightCurrentWord(nw.startIdx)
  nextTick(() => keyTrap.value?.focus())
}

function goToClue(wordIdx) {
  const w = placedWords.value[wordIdx]
  if (!w) return
  activeWordId.value = wordIdx
  activeDirection.value = w.direction
  activeCell.value = w.startIdx
  highlightCurrentWord(w.startIdx)
  nextTick(() => keyTrap.value?.focus())
}

function onVirtualKey(k) {
  const idx = activeCell.value
  if (idx < 0) return
  if (k === '⌫') {
    if (grid.value[idx].locked) {
      advanceCursor(idx, -1)  // locked: juste reculer
    } else if (grid.value[idx].input) {
      grid.value[idx].input = ''
      grid.value[idx].correct = false
    } else { advanceCursor(idx, -1) }
  } else if (k === '→') {
    jumpToNextWord()
  } else {
    if (grid.value[idx].locked) { advanceCursor(idx, 1); return }
    grid.value[idx].input = k
    grid.value[idx].correct = k === grid.value[idx].letter
    playSfx('key', props.config?.sfx ?? true)
    checkWords()
    advanceCursor(idx, 1)
  }
}

// ── VALIDATION ─────────────────────────────────────────────────
function checkWords() {
  placedWords.value.forEach(pw => {
    const cells = Array.from({ length: pw.word.length }, (_, i) =>
      pw.direction === 'horizontal'
        ? pw.row * GRID_SIZE + pw.col + i
        : (pw.row + i) * GRID_SIZE + pw.col
    )
    const allCorrect = cells.every(idx => idx >= 0 && idx < grid.value.length && grid.value[idx]?.correct)
    if (allCorrect && !pw.solved) {
      pw.solved = true
      playSfx('word', props.config?.sfx ?? true)
      // Lock all cells of this word
      cells.forEach(idx => {
        if (idx >= 0 && idx < grid.value.length && grid.value[idx]) grid.value[idx].locked = true
      })
      // If active cell is now locked, jump to next word
      if (grid.value[activeCell.value]?.locked) {
        const nextWid = placedWords.value.findIndex((w, i) => i !== activeWordId.value && !w.solved)
        if (nextWid >= 0) {
          const nw = placedWords.value[nextWid]
          activeWordId.value = nextWid
          activeDirection.value = nw.direction
          activeCell.value = nw.startIdx
          highlightCurrentWord(nw.startIdx)
        }
      }
    }
  })
  // Victory if ALL grid words solved (secret word is a bonus/alternative path)
  if (placedWords.value.length > 0 && placedWords.value.every(pw => pw.solved)) triggerVictory()
}

function checkSecretGuess() {
  if (!secretGuess.value) return
  if (secretGuess.value.toUpperCase() === secretWord.value) {
    triggerVictory()
  } else {
    playSfx('error', props.config?.sfx ?? true)
    showError('❌ MOT SECRET INCORRECT — RÉESSAYEZ')
    secretGuess.value = ''
  }
}

async function triggerVictory() {
  clearInterval(timerInterval)
  const elapsed = TIMER_DURATION.value - timeLeft.value
  gridTimes.value.push(elapsed)
  playSfx('victory', props.config?.sfx ?? true)
  if (currentGrid.value >= 3) {
    clearInterval(globalTimerInterval)
    gameFinished.value = true
    gridCompleted.value = true  // show screen immediately, don't wait for save
    playSfx('finish', props.config?.sfx ?? true)
    if (userStore.user) {
      try {
        const eloResult = await saveGameResult(totalElapsedMs.value, [...gridTimes.value], scoreRating.value, props.config?.difficulty || 'normal', 'crossplay', null)
        if (eloResult) {
          eloGained.value = eloResult.eloGained
          eloNewTotal.value = eloResult.newElo
          eloNewRank.value = eloResult.newRank
          eloBreakdown.value = eloResult.breakdown
          // Notifications
          if (eloResult.eloGained > 0) notifElo(eloResult.eloGained, eloResult.newElo, eloResult.newRank?.id)
          if (eloResult.rankChanged) notifRankUp(eloResult.oldRank, eloResult.newRank)
        }
      } catch (e) {
        console.error('saveGameResult error:', e)
      }
    }
  } else {
    gridCompleted.value = true
  }
}

function showError(msg) {
  errorMsg.value = msg
  setTimeout(() => { errorMsg.value = '' }, 2500)
}

// ── PROGRESSION ────────────────────────────────────────────────
function nextGrid() {
  currentGrid.value++
  gridCompleted.value = false
  secretGuess.value = ''
  activeCell.value = -1
  activeWordId.value = -1
  highlightedCells.value = []
  // Don't reset global timer — just reset the per-grid countdown
  clearInterval(timerInterval)
  timeLeft.value = TIMER_DURATION.value
  timerInterval = setInterval(() => {
    if (timeLeft.value > 0) {
      timeLeft.value--
    } else {
      clearInterval(timerInterval)
      playSfx('gameover', props.config?.sfx ?? true)
      showError('⏰ TEMPS ÉCOULÉ — GAME OVER')
    }
  }, 1000)
  generateGrid()
}

function restartGame() {
  clearInterval(timerInterval)
  clearInterval(globalTimerInterval)
  currentGrid.value = 1
  gridCompleted.value = false
  gameFinished.value = false
  gridTimes.value = []
  secretGuess.value = ''
  activeCell.value = -1
  activeWordId.value = -1
  highlightedCells.value = []
  totalElapsedMs.value = 0
  timeLeft.value = TIMER_DURATION.value
  secretWord.value = ''
  secretLetterOrder.value = []
  generateGrid()
  startTimer()
}

// ── SOUND EFFECTS ──────────────────────────────────────────────
// audio → audioEngine.js

function applyTheme() {
  const theme = props.config?.theme || 'cyber'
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

function startTimer() {
  // Start global timer once (only on first grid)
  if (currentGrid.value === 1) {
    clearInterval(globalTimerInterval)
    totalElapsedMs.value = 0
    globalTimerInterval = setInterval(() => {
      totalElapsedMs.value++
    }, 1000)
  }
  // Countdown per grid
  clearInterval(timerInterval)
  timeLeft.value = TIMER_DURATION.value
  timerInterval = setInterval(() => {
    if (timeLeft.value > 0) {
      timeLeft.value--
    } else {
      clearInterval(timerInterval)
      playSfx('gameover', props.config?.sfx ?? true)
      showError('⏰ TEMPS ÉCOULÉ — GAME OVER')
    }
  }, 1000)
}

onMounted(() => {
  isMobile.value = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || window.innerWidth < 768
  window.addEventListener('resize', () => {
    isMobile.value = window.innerWidth < 768
  })
  applyTheme()
  timeLeft.value = TIMER_DURATION.value
  try { generateGrid() } catch(e) { console.error('generateGrid crash:', e) }
  startTimer()
  initMatrix()
  window.addEventListener('resize', () => {
    if (matrixCanvas.value) {
      matrixCanvas.value.width = window.innerWidth
      matrixCanvas.value.height = window.innerHeight
    }
  })
})

onBeforeUnmount(() => {
  clearInterval(timerInterval)
  clearInterval(globalTimerInterval)
  clearInterval(matrixInterval)
})
</script>

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=Share+Tech+Mono&family=Orbitron:wght@400;700;900&display=swap');

* { box-sizing: border-box; margin: 0; padding: 0; }

.nekoz-app {
  position: relative; min-height: 100vh;
  background: var(--bg, #000814); color: var(--accent, #00f2ff);
  font-family: 'Share Tech Mono', monospace;
  overflow: hidden; display: flex; flex-direction: column;
  user-select: none;
}

.matrix-bg {
  position: fixed; top: 0; left: 0; width: 100%; height: 100%;
  pointer-events: none; z-index: 0; opacity: 0.6;
}
.scanlines {
  position: fixed; top: 0; left: 0; width: 100%; height: 100%;
  pointer-events: none; z-index: 1;
  background: repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(0,242,255,0.015) 2px, rgba(0,242,255,0.015) 4px);
}

/* Invisible keyboard focus trap */
.key-trap {
  position: fixed; top: -9999px; left: -9999px;
  opacity: 0; width: 1px; height: 1px; pointer-events: none;
}

/* ── HUD ── */
.loading-grid {
  display: flex; align-items: center; justify-content: center;
  flex: 1; font-family: 'Orbitron', sans-serif; font-size: 1.2rem;
  color: #00f2ff; letter-spacing: 4px; animation: blink 1s infinite;
}
.hud {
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
.hud-title {
  font-family: 'Orbitron', sans-serif; font-size: 18px; font-weight: 900;
  color: var(--accent, #00f2ff); text-shadow: 0 0 20px #00f2ff, 0 0 40px rgba(0,242,255,0.4); letter-spacing: 3px;
}
.hud-timer {
  font-family: 'Orbitron', sans-serif; font-size: 20px; font-weight: 700;
  color: #00ffaa; text-shadow: 0 0 10px #00ffaa; letter-spacing: 2px; transition: color 0.3s;
}
.timer-warning { color: #ffaa00; text-shadow: 0 0 10px #ffaa00; }
.timer-critical { color: #ff0055; text-shadow: 0 0 10px #ff0055; animation: blink 0.5s infinite; }
@keyframes blink { 0%,100%{opacity:1} 50%{opacity:0.3} }

/* ── GAME AREA ── */
.game-area {
  position: relative; z-index: 10;
  display: flex; flex: 1; gap: 16px; padding: 16px; overflow: hidden;
}

/* ── CLUES ── */
.clues-panel {
  width: 220px; flex-shrink: 0;
  background: rgba(0,8,20,0.85); border: 1px solid rgba(0,242,255,0.2);
  border-radius: 4px; padding: 14px; overflow-y: auto; backdrop-filter: blur(4px);
}
.clues-title {
  font-size: 13px; color: #00ffaa; letter-spacing: 2px;
  margin-bottom: 12px; border-bottom: 1px solid rgba(0,255,170,0.3); padding-bottom: 8px;
  font-family: 'Orbitron', sans-serif;
}
.clues-list { list-style: none; }
.clue-item {
  display: flex; gap: 8px; margin-bottom: 10px;
  font-size: 13px; line-height: 1.5;
  cursor: pointer; padding: 6px 8px; border-radius: 3px;
  border: 1px solid transparent;
  transition: all 0.2s;
}
.clue-item:hover {
  background: rgba(0,242,255,0.07);
  border-color: rgba(0,242,255,0.2);
}
.clue-active {
  background: rgba(0,242,255,0.1) !important;
  border-color: rgba(0,242,255,0.4) !important;
  box-shadow: 0 0 8px rgba(0,242,255,0.15);
}
.clue-num { color: #ff0055; flex-shrink: 0; font-size: 14px; font-weight: bold; min-width: 22px; }
.clue-text { color: rgba(0,242,255,0.9); }
.clue-solved .clue-num { text-decoration: line-through; color: rgba(0,255,170,0.35); }
.clue-solved .clue-text { text-decoration: line-through; color: rgba(0,242,255,0.2); }
.clue-active.clue-solved .clue-num, .clue-active.clue-solved .clue-text { color: rgba(0,242,255,0.2); }

/* ── GRID CONTAINER ── */
.grid-container { flex: 1; display: flex; flex-direction: column; align-items: center; gap: 12px; overflow: hidden; }
.grid {
  display: grid; gap: 2px;
  background: rgba(0,242,255,0.12);
  border: 2px solid rgba(0,242,255,0.4);
  padding: 4px; border-radius: 4px;
  box-shadow: 0 0 30px rgba(0,242,255,0.12), inset 0 0 30px rgba(0,8,20,0.5);
}

/* ── CELLS ── */
.cell {
  position: relative; width: 38px; height: 38px;
  background: #001220; cursor: pointer;
  display: flex; align-items: center; justify-content: center;
  transition: background 0.12s, border-color 0.12s, box-shadow 0.12s;
  border: 1px solid rgba(0,242,255,0.08);
  overflow: visible;
}
.cell-black { background: #000814 !important; cursor: default; border-color: rgba(0,242,255,0.03); }
.cell-highlighted { background: rgba(0,242,255,0.1); border-color: rgba(0,242,255,0.18); }

/* ★ Active cell — strong cyan frame + inner glow */
.cell-active {
  background: rgba(0,242,255,0.2) !important;
  border: 2px solid #00f2ff !important;
  box-shadow:
    0 0 0 1px rgba(0,242,255,0.4),
    0 0 14px rgba(0,242,255,0.55),
    inset 0 0 12px rgba(0,242,255,0.18) !important;
  z-index: 3;
}

/* ★ Pulse ring radiating from active cell */
.cell-pulse {
  position: absolute; inset: -3px;
  border: 2px solid rgba(0,242,255,0.9);
  pointer-events: none; z-index: 4;
  animation: pulse-ring 1.4s ease-out infinite;
}
@keyframes pulse-ring {
  0%   { opacity: 0.9; transform: scale(1); }
  100% { opacity: 0;   transform: scale(1.55); }
}

.cell-first { border-color: rgba(255,0,85,0.65) !important; box-shadow: 0 0 8px rgba(255,0,85,0.3), inset 0 0 6px rgba(255,0,85,0.08) !important; }
.cell-active.cell-first { border-color: #00f2ff !important; }

.cell-locked {
  background: rgba(0,255,170,0.1) !important;
  border-color: rgba(0,255,170,0.5) !important;
  box-shadow: 0 0 8px rgba(0,255,170,0.25), inset 0 0 8px rgba(0,255,170,0.08) !important;
  cursor: default !important;
  animation: lock-flash 0.5s ease-out;
}
.cell-locked .cell-letter {
  color: #00ffaa !important;
  text-shadow: 0 0 10px rgba(0,255,170,0.8), 0 0 20px rgba(0,255,170,0.4) !important;
}
@keyframes lock-flash {
  0%   { background: rgba(0,255,170,0.45); box-shadow: 0 0 20px rgba(0,255,170,0.9); }
  100% { background: rgba(0,255,170,0.1);  box-shadow: 0 0 8px rgba(0,255,170,0.25); }
}

.cell-number {
  position: absolute; top: 2px; left: 3px;
  font-size: 8px; color: rgba(0,242,255,0.55);
  pointer-events: none; line-height: 1; z-index: 2;
}
.cell-letter {
  font-family: 'Orbitron', sans-serif; font-size: 15px; font-weight: 700;
  color: var(--accent, #00f2ff); text-transform: uppercase; pointer-events: none;
  line-height: 1; margin-top: 4px;
  transition: color 0.2s;
}

/* ── SECRET BAR ── */
.secret-bar {
  width: 100%; background: rgba(0,8,20,0.9);
  border: 1px solid rgba(255,0,85,0.4); border-radius: 4px;
  padding: 10px 16px; display: flex; flex-direction: column; gap: 8px;
  box-shadow: 0 0 20px rgba(255,0,85,0.1);
}
.secret-top { display: flex; align-items: center; gap: 14px; flex-wrap: wrap; }
.secret-label { font-size: 11px; color: #ff0055; letter-spacing: 2px; text-shadow: 0 0 8px rgba(255,0,85,0.4); white-space: nowrap; }
.secret-letters { display: flex; gap: 5px; flex-wrap: wrap; }
.secret-letter {
  width: 28px; height: 28px; border: 1px solid rgba(255,0,85,0.3);
  display: flex; align-items: center; justify-content: center;
  font-family: 'Orbitron', sans-serif; font-size: 14px; font-weight: 700;
  color: rgba(255,0,85,0.2); background: rgba(255,0,85,0.03); transition: all 0.35s;
}
.secret-found { color: #ff0055; background: rgba(255,0,85,0.12); box-shadow: 0 0 10px rgba(255,0,85,0.35); text-shadow: 0 0 8px #ff0055; }
.secret-input-area { display: flex; align-items: center; gap: 10px; }
.secret-guess-input {
  flex: 1; background: rgba(0,242,255,0.05); border: 1px solid rgba(0,242,255,0.3);
  color: var(--accent, #00f2ff); padding: 6px 10px; font-family: 'Share Tech Mono', monospace;
  font-size: 14px; letter-spacing: 4px; text-transform: uppercase; outline: none; transition: border 0.2s;
  user-select: text;
}
.secret-guess-input:focus { border-color: var(--accent, #00f2ff); box-shadow: 0 0 10px rgba(0,242,255,0.2); }
.secret-guess-input::placeholder { color: rgba(0,242,255,0.2); letter-spacing: 6px; }
.btn-guess {
  background: transparent; border: 1px solid #00ffaa; color: #00ffaa;
  padding: 6px 14px; font-family: 'Share Tech Mono', monospace; font-size: 12px;
  cursor: pointer; transition: all 0.2s; letter-spacing: 1px;
}
.btn-guess:hover { background: rgba(0,255,170,0.12); box-shadow: 0 0 12px rgba(0,255,170,0.3); }

/* ── VICTORY ── */
.victory-overlay {
  position: fixed; inset: 0; z-index: 100;
  background: rgba(0,8,20,0.93);
  display: flex; align-items: center; justify-content: center; backdrop-filter: blur(6px);
}
.victory-panel {
  border: 2px solid #00ffaa; background: rgba(0,8,20,0.97);
  padding: 48px 64px; text-align: center;
  box-shadow: 0 0 60px rgba(0,255,170,0.25), inset 0 0 40px rgba(0,255,170,0.04);
  max-width: 500px; width: 90%;
}
.victory-glitch {
  font-family: 'Orbitron', sans-serif; font-size: 28px; font-weight: 900;
  color: #00ffaa; text-shadow: 0 0 20px #00ffaa; letter-spacing: 4px; animation: glitch 2s infinite;
}
@keyframes glitch {
  0%,95%,100% { transform:translate(0); text-shadow:0 0 20px #00ffaa; }
  96% { transform:translate(-3px,1px); text-shadow:-3px 0 #ff0055,3px 0 #00f2ff; }
  97% { transform:translate(3px,-1px); text-shadow:3px 0 #ff0055,-3px 0 #00f2ff; }
  98% { transform:translate(0); }
}
.victory-sub { margin-top: 12px; font-size: 12px; color: rgba(0,255,170,0.6); letter-spacing: 3px; text-transform: uppercase; }
.victory-secret { margin: 16px 0 20px; font-size: 14px; color: #ff0055; letter-spacing: 2px; }

/* grid time on intermediate screens */
.grid-time-row { display: flex; align-items: center; justify-content: center; gap: 12px; margin: 16px 0 4px; }
.gt-label { font-size: 11px; color: rgba(0,242,255,0.5); letter-spacing: 2px; }
.gt-value { font-family: 'Orbitron', sans-serif; font-size: 22px; font-weight: 700; color: var(--accent, #00f2ff); text-shadow: 0 0 12px #00f2ff; }

/* ── FINAL SCORE PANEL ── */
.final-panel { max-width: 520px; }
.final-title {
  font-family: 'Orbitron', sans-serif; font-size: 13px; font-weight: 700;
  color: #00ffaa; letter-spacing: 4px; margin-bottom: 6px;
}
.final-subtitle { font-size: 11px; color: rgba(0,255,170,0.5); letter-spacing: 3px; margin-bottom: 28px; text-transform: uppercase; }

.score-grid { width: 100%; display: flex; flex-direction: column; gap: 10px; margin-bottom: 16px; }
.score-row { display: flex; align-items: center; gap: 12px; }
.score-label { font-size: 11px; color: rgba(0,242,255,0.5); letter-spacing: 1px; width: 68px; flex-shrink: 0; text-align: left; }
.score-bar-wrap { flex: 1; height: 6px; background: rgba(0,242,255,0.08); border-radius: 3px; overflow: hidden; }
.score-bar { height: 100%; background: linear-gradient(90deg, #00ffaa, #00f2ff); border-radius: 3px; transition: width 0.8s ease; }
.score-time { font-family: 'Orbitron', sans-serif; font-size: 13px; font-weight: 700; color: var(--accent, #00f2ff); width: 54px; text-align: right; flex-shrink: 0; }

.score-divider { width: 100%; height: 1px; background: linear-gradient(90deg, transparent, rgba(0,242,255,0.3), transparent); margin: 12px 0; }

.score-total-row { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; padding: 0 4px; }
.score-total-label { font-size: 12px; color: rgba(0,242,255,0.6); letter-spacing: 2px; text-transform: uppercase; }
.score-total-time { font-family: 'Orbitron', sans-serif; font-size: 28px; font-weight: 900; color: var(--accent, #00f2ff); text-shadow: 0 0 16px #00f2ff; }

.score-rating {
  display: inline-block; padding: 10px 28px; margin: 0 auto 20px;
  font-family: 'Orbitron', sans-serif; font-size: 16px; font-weight: 900;
  letter-spacing: 3px; border: 2px solid; border-radius: 2px;
  animation: glitch 2s infinite;
}
.final-secret { font-size: 12px; color: rgba(255,0,85,0.7); letter-spacing: 2px; margin-bottom: 24px; }
.secret-reveal { font-family: 'Orbitron', sans-serif; font-size: 20px; font-weight: 700; color: #ff0055; text-shadow: 0 0 15px #ff0055; margin-left: 8px; }
.btn-next {
  margin-top: 8px; background: transparent; border: 2px solid #00ffaa; color: #00ffaa;
  padding: 14px 32px; font-family: 'Orbitron', sans-serif; font-size: 14px; font-weight: 700;
  letter-spacing: 3px; cursor: pointer; transition: all 0.2s; text-transform: uppercase;
}
.btn-next:hover { background: rgba(0,255,170,0.12); box-shadow: 0 0 30px rgba(0,255,170,0.3); transform: translateY(-2px); }
.btn-finish { border-color: #ff0055; color: #ff0055; }
.btn-finish:hover { background: rgba(255,0,85,0.1); box-shadow: 0 0 30px rgba(255,0,85,0.3); }

/* ── ERROR ── */
.error-flash {
  position: fixed; bottom: 24px; left: 50%; transform: translateX(-50%);
  z-index: 50; background: rgba(255,0,85,0.1); border: 1px solid #ff0055;
  color: #ff0055; padding: 10px 24px; font-size: 13px; letter-spacing: 2px;
  box-shadow: 0 0 20px rgba(255,0,85,0.2); backdrop-filter: blur(4px);
}

/* ── TRANSITIONS ── */
.overlay-enter-active, .overlay-leave-active { transition: opacity 0.4s ease; }
.overlay-enter-from, .overlay-leave-to { opacity: 0; }
.fade-enter-active, .fade-leave-active { transition: opacity 0.3s; }
.fade-enter-from, .fade-leave-to { opacity: 0; }

/* ── SCROLLBAR ── */
::-webkit-scrollbar { width: 4px; }
::-webkit-scrollbar-track { background: var(--bg, #000814); }
::-webkit-scrollbar-thumb { background: rgba(0,242,255,0.3); }

/* ══════════════════════════════════
   MOBILE LAYOUT  (< 768px)
══════════════════════════════════ */
@media (max-width: 767px) {

  .nekoz-app { overflow: auto; min-height: 100dvh; }

  /* HUD compact */
  .hud { padding: 8px 12px; }
  .hud-title { font-size: 12px; letter-spacing: 1px; }
  .hud-label { display: none; }
  .hud-grid { font-size: 13px; }
  .hud-timer { font-size: 16px; }
  .hud-back { font-size: 10px; padding: 3px 7px; }

  /* Game area: vertical stack */
  .game-area {
    flex-direction: column;
    padding: 8px;
    gap: 8px;
    overflow: visible;
    padding-bottom: 280px; /* room for virtual keyboard */
  }

  /* Clues panels become horizontal scrollable tabs */
  .clues-panel {
    width: 100%;
    max-height: 130px;
    overflow-y: auto;
    padding: 10px;
  }
  .clues-list {
    display: flex; flex-wrap: wrap; gap: 4px;
  }
  .clue-item {
    flex-direction: row; margin-bottom: 0;
    padding: 5px 8px; font-size: 11px;
    border: 1px solid rgba(0,242,255,0.15);
    background: rgba(0,242,255,0.03);
    max-width: 100%;
  }
  .clues-title { font-size: 10px; margin-bottom: 8px; }

  /* Grid: fill width, cells smaller */
  .grid-container { flex: none; width: 100%; }
  .grid { width: 100%; }
  .cell {
    width: calc((100vw - 32px) / 12);
    height: calc((100vw - 32px) / 12);
    min-width: 0; min-height: 0;
  }
  .cell-letter { font-size: 11px; margin-top: 2px; }
  .cell-number { font-size: 6px; }

  /* Secret bar compact */
  .secret-bar { padding: 8px 10px; }
  .secret-letter { width: 22px; height: 22px; font-size: 12px; }
  .secret-guess-input { font-size: 12px; padding: 5px 8px; }
  .btn-guess { font-size: 11px; padding: 5px 10px; }
  .secret-label { font-size: 10px; }
}

/* ── VIRTUAL KEYBOARD ── */
.virtual-keyboard {
  position: fixed;
  bottom: 0; left: 0; right: 0;
  z-index: 100;
  background: rgba(0,6,16,0.97);
  border-top: 2px solid rgba(0,242,255,0.3);
  padding: 8px 6px 12px;
  backdrop-filter: blur(20px);
  box-shadow: 0 -10px 40px rgba(0,0,0,0.6);
}

.kb-word-hint {
  display: flex; align-items: center; gap: 8px;
  padding: 0 4px 8px;
  border-bottom: 1px solid rgba(0,242,255,0.1);
  margin-bottom: 8px;
  overflow: hidden;
}
.kb-clue-num { color: #ff0055; font-size: 13px; font-weight: bold; flex-shrink: 0; }
.kb-clue-dir { color: rgba(0,242,255,0.5); font-size: 13px; flex-shrink: 0; }
.kb-clue-text {
  color: rgba(0,242,255,0.75); font-size: 11px;
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}

.kb-row {
  display: flex; justify-content: center;
  gap: 4px; margin-bottom: 4px;
}

.kb-key {
  flex: 1; max-width: 36px;
  height: 42px;
  background: rgba(0,242,255,0.07);
  border: 1px solid rgba(0,242,255,0.2);
  color: var(--accent, #00f2ff);
  font-family: 'Orbitron', sans-serif;
  font-size: 13px; font-weight: 700;
  cursor: pointer;
  border-radius: 3px;
  transition: background 0.1s;
  -webkit-tap-highlight-color: transparent;
  display: flex; align-items: center; justify-content: center;
}
.kb-key:active {
  background: rgba(0,242,255,0.25);
  border-color: var(--accent, #00f2ff);
  box-shadow: 0 0 8px rgba(0,242,255,0.4);
}
.kb-wide { max-width: 54px; font-size: 16px; }

.kb-close {
  display: block; width: 100%;
  margin-top: 6px;
  background: transparent;
  border: 1px solid rgba(255,0,85,0.2);
  color: rgba(255,0,85,0.4);
  font-family: 'Share Tech Mono', monospace;
  font-size: 10px; letter-spacing: 2px;
  padding: 6px; cursor: pointer;
  -webkit-tap-highlight-color: transparent;
}
.kb-close:active { color: #ff0055; border-color: #ff0055; }

/* KB animation */
.kb-slide-enter-active, .kb-slide-leave-active { transition: transform 0.3s cubic-bezier(.4,0,.2,1); }
.kb-slide-enter-from, .kb-slide-leave-to { transform: translateY(100%); }

/* ELO GAIN BLOCK */
.elo-gain-block {
  display: flex; flex-direction: column; align-items: center; gap: 4px;
  background: rgba(0,242,255,0.04); border: 1px solid rgba(0,242,255,0.15);
  padding: 14px 24px; margin: 10px 0; border-radius: 2px;
  animation: eloAppear 0.5s ease 0.3s both;
}
@keyframes eloAppear {
  from { opacity: 0; transform: translateY(12px) scale(0.95); }
  to   { opacity: 1; transform: none; }
}
.elo-gain-title {
  font-size: 9px; letter-spacing: 3px; color: rgba(0,242,255,0.4);
}
.elo-gain-amount {
  font-family: 'Orbitron', sans-serif; font-size: 32px; font-weight: 900;
  color: #00f2ff; text-shadow: 0 0 20px rgba(0,242,255,0.6);
}
.elo-gain-rank {
  font-family: 'Orbitron', sans-serif; font-size: 13px; font-weight: 700;
  letter-spacing: 2px;
}
.elo-gain-total {
  font-size: 11px; color: rgba(255,215,0,0.7); letter-spacing: 2px;
}


/* ── THEME: GOLD ─────────────────────────── */
.theme-gold {
  --nz-primary:   #ffd700;
  --nz-secondary: #ff8c00;
  --nz-bg:        #0a0700;
  --nz-panel-bg:  #140f00;
  --nz-glow:      rgba(255,215,0,0.4);
  --nz-accent:    #ffb300;
}
.theme-gold .hud-title { color: #ffd700; text-shadow: 0 0 20px rgba(255,215,0,0.5); }
.theme-gold .cell-active { border-color: #ffd700; background: rgba(255,215,0,0.12); }
.theme-gold .cell-highlight { background: rgba(255,215,0,0.06); }
.theme-gold .cell-correct { background: rgba(255,215,0,0.2) !important; color: #ffd700 !important; }
.theme-gold .timer-warning { color: #ff8c00; }
.theme-gold .timer-critical { color: #ff4400; }

/* ── THEME: NEON PURPLE ─────────────────── */
.theme-neon_purple {
  --nz-primary:   #cc44ff;
  --nz-secondary: #8800ff;
  --nz-bg:        #05000a;
  --nz-panel-bg:  #0d001a;
  --nz-glow:      rgba(170,0,255,0.4);
  --nz-accent:    #aa00ff;
}
.theme-neon_purple .hud-title { color: #cc44ff; text-shadow: 0 0 20px rgba(170,0,255,0.5); }
.theme-neon_purple .cell-active { border-color: #cc44ff; background: rgba(170,0,255,0.12); }
.theme-neon_purple .cell-highlight { background: rgba(170,0,255,0.06); }
.theme-neon_purple .cell-correct { background: rgba(170,0,255,0.2) !important; color: #cc44ff !important; }
.theme-neon_purple .timer-warning { color: #ff00aa; }
.theme-neon_purple .timer-critical { color: #ff0055; }


.secret-hot { animation: secret-pulse 1s ease-in-out infinite; }
@keyframes secret-pulse {
  0%, 100% { box-shadow: 0 0 0px #ffcc44; }
  50% { box-shadow: 0 0 12px #ffcc4466; }
}
.secret-hint-badge {
  font-size: 0.6rem; color: #ffcc44; letter-spacing: 2px;
  animation: badge-blink 0.8s ease-in-out infinite;
}
@keyframes badge-blink { 0%,100%{opacity:1} 50%{opacity:0.3} }

</style>
