<template>
  <div class="inline-game" @click="focusKb">
    <input ref="keyTrap" class="key-trap" @keydown="onKeyDown" />

    <div class="game-body">
      <!-- LEFT clues -->
      <div class="clues-panel">
        <div class="clues-title">// HORIZONTAL</div>
        <div v-for="c in hClues" :key="c.id" class="clue"
          :class="{ solved: c.solved, active: c.wIdx === activeWid }"
          @click="goClue(c.wIdx)">
          <span class="cn">{{ c.id }}.</span> {{ c.hint }}
        </div>
      </div>

      <!-- GRID -->
      <div class="grid-wrap">
        <div class="grid" :style="{ gridTemplateColumns: 'repeat(12, 1fr)' }">
          <div v-for="(cell, idx) in grid" :key="idx" class="cell"
            :class="{
              black: cell.isBlack, active: activeCell === idx,
              hi: hiCells.includes(idx), ok: cell.correct && cell.locked,
              err: cell.input && !cell.correct
            }"
            @click="clickCell(idx)">
            <span v-if="cell.isFirst && cell.clueNumber" class="cnum">{{ cell.clueNumber }}</span>
            <span v-if="!cell.isBlack" class="cletter">{{ cell.input }}</span>
          </div>
        </div>
      </div>

      <!-- RIGHT clues -->
      <div class="clues-panel">
        <div class="clues-title">// VERTICAL</div>
        <div v-for="c in vClues" :key="c.id" class="clue"
          :class="{ solved: c.solved, active: c.wIdx === activeWid }"
          @click="goClue(c.wIdx)">
          <span class="cn">{{ c.id }}.</span> {{ c.hint }}
        </div>
      </div>
    </div>

    <!-- SECRET BAR -->
    <div class="secret-bar" @click.stop>

      <div class="secret-row">
        <span class="sl">MOT SECRET :</span>
        <div v-for="(l,i) in secLetters" :key="i" class="scell" :class="{ found: l.found }">
          {{ l.found ? l.char : '_' }}
        </div>
        <span class="sec-prog">{{ revealedCount }}/{{ Math.ceil(secretWord.length / 2) }}</span>
      </div>
      <div class="guess-row" @click.stop>
        <input v-model="guess" class="guess-in" placeholder="Deviner le mot secret..."
          maxlength="20" @keyup.enter="checkGuess" />
        <button class="guess-btn" @click="checkGuess">&#10003;</button>
      </div>
    </div>

    <!-- MOBILE KB -->
    <div v-if="isMobile && activeCell >= 0" class="vkb">
      <div v-for="(row, r) in kbRows" :key="r" class="vkb-row">
        <button v-for="k in row" :key="k" class="vkb-key"
          :class="{ wide: k==='&#9003;' || k==='&#8594;' }"
          @touchstart.prevent="vKey(k)" @mousedown.prevent="vKey(k)">{{ k }}</button>
      </div>
    </div>

    <Transition name="fade">
      <div v-if="flashMsg" class="flash">{{ flashMsg }}</div>
    </Transition>
  </div>
</template>

<script setup>
import { playSfx } from './audioEngine.js'
import { ref, computed, onMounted, watch, nextTick } from 'vue'

const props = defineProps({
  wordDatabase: { type: Array, required: true },
  config: { type: Object, default: () => ({}) },
  gridSeed: { type: Number, default: 0 },
})
const emit = defineEmits(['grid-done'])

const GS = 12
const TOTAL_WORDS = 10
const keyTrap = ref(null)
const grid = ref([])
const words = ref([])
const activeCell = ref(-1)
const activeWid = ref(-1)
const activeDir = ref('horizontal')
const hiCells = ref([])
const guess = ref('')
const flashMsg = ref('')
const secretWord = ref('')
const isMobile = ref(false)

const kbRows = [
  ['A','Z','E','R','T','Y','U','I','O','P'],
  ['Q','S','D','F','G','H','J','K','L','M'],
  ['W','X','C','V','B','N','\u232b','\u2192'],
]

// COMPUTED
const hClues = computed(() =>
  words.value.map((w,i) => ({...w, wIdx:i})).filter(w => w.direction==='horizontal')
    .map(w => ({ id:w.clueNumber, hint:w.hint, solved:w.solved, wIdx:w.wIdx }))
)
const vClues = computed(() =>
  words.value.map((w,i) => ({...w, wIdx:i})).filter(w => w.direction==='vertical')
    .map(w => ({ id:w.clueNumber, hint:w.hint, solved:w.solved, wIdx:w.wIdx }))
)
const secretLetterOrder = ref([])
const revealedCount = computed(() => {
  const solved = words.value.filter(w => w.solved).length
  const maxReveal = Math.ceil(secretWord.value.length / 2)
  const perWord = secretWord.value.length / TOTAL_WORDS
  return Math.min(Math.floor(solved * perWord), maxReveal)
})
const secLetters = computed(() => {
  const word = secretWord.value
  if (!word) return []
  const order = secretLetterOrder.value
  const revealed = revealedCount.value
  const revealedPos = order.slice(0, revealed)
  return word.split('').map((ch, i) => ({
    char: ch,
    found: revealedPos.includes(i),
  }))
})
// anagram removed

// SEEDED SHUFFLE
function shufl(arr, seed) {
  const a = [...arr]; let s = seed || 1
  for (let i = a.length-1; i > 0; i--) {
    s = (s * 1664525 + 1013904223) & 0xffffffff
    const j = Math.abs(s) % (i+1);
    [a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

// GRID
function mkGrid() {
  return Array.from({length:GS*GS}, () => ({
    isBlack:true, letter:'', input:'', correct:false, locked:false, isFirst:false, clueNumber:0, wordIds:[]
  }))
}
function canPlace(g, word, row, col, dir) {
  if (dir === 'horizontal') {
    if (col+word.length > GS) return false
    if (col > 0 && !g[row*GS+col-1].isBlack) return false
    if (col+word.length < GS && !g[row*GS+col+word.length].isBlack) return false
    let ix = 0
    for (let i=0; i<word.length; i++) {
      const c = g[row*GS+col+i]
      if (!c.isBlack) { if (c.letter !== word[i]) return false; ix++ }
      else { if (row>0 && !g[(row-1)*GS+col+i].isBlack) return false; if (row<GS-1 && !g[(row+1)*GS+col+i].isBlack) return false }
    }
    if (ix===0 && g.some(c=>!c.isBlack)) return false
  } else {
    if (row+word.length > GS) return false
    if (row > 0 && !g[(row-1)*GS+col].isBlack) return false
    if (row+word.length < GS && !g[(row+word.length)*GS+col].isBlack) return false
    let ix = 0
    for (let i=0; i<word.length; i++) {
      const c = g[(row+i)*GS+col]
      if (!c.isBlack) { if (c.letter !== word[i]) return false; ix++ }
      else { if (col>0 && !g[(row+i)*GS+col-1].isBlack) return false; if (col<GS-1 && !g[(row+i)*GS+col+1].isBlack) return false }
    }
    if (ix===0 && g.some(c=>!c.isBlack)) return false
  }
  return true
}
function placeW(g, word, row, col, dir, wid) {
  for (let i=0; i<word.length; i++) {
    const idx = dir==='horizontal' ? row*GS+col+i : (row+i)*GS+col
    g[idx].isBlack=false; g[idx].letter=word[i]
    if (!g[idx].wordIds.includes(wid)) g[idx].wordIds.push(wid)
  }
}


function wCells(w) {
  return Array.from({length:w.word.length},(_,i) => w.direction==='horizontal' ? w.row*GS+w.col+i : (w.row+i)*GS+w.col)
}
function findWid(cellIdx, dir) {
  return words.value.findIndex(w => w.direction===dir && wCells(w).includes(cellIdx))
}
function clickCell(idx) {
  const cell = grid.value[idx]; if (cell.isBlack || cell.locked) return
  if (activeCell.value === idx) {
    const wH=findWid(idx,'horizontal'); const wV=findWid(idx,'vertical')
    if (wH>=0&&wV>=0) { const nd=activeDir.value==='horizontal'?'vertical':'horizontal'; activeDir.value=nd; activeWid.value=nd==='horizontal'?wH:wV }
  } else {
    activeCell.value=idx
    let wid=findWid(idx,activeDir.value)
    if (wid<0) { const o=activeDir.value==='horizontal'?'vertical':'horizontal'; wid=findWid(idx,o); if(wid>=0) activeDir.value=o }
    activeWid.value=wid
  }
  hiCells.value = activeWid.value>=0 ? wCells(words.value[activeWid.value]) : []
  focusKb()
}
function goClue(wIdx) {
  const w=words.value[wIdx]; if(!w) return
  activeWid.value=wIdx; activeDir.value=w.direction; activeCell.value=w.startIdx
  hiCells.value=wCells(w); focusKb()
}
function onKeyDown(e) {
  const idx=activeCell.value; if(idx<0) return
  if (e.key==='Backspace') { e.preventDefault(); if(!grid.value[idx].locked&&grid.value[idx].input) { grid.value[idx].input=''; grid.value[idx].correct=false } else move(idx,-1); return }
  if (e.key==='Tab') { e.preventDefault(); nextWord(); return }
  if (/^[a-zA-Z]$/.test(e.key)) { e.preventDefault(); type(e.key.toUpperCase(), idx) }
}
function vKey(k) {
  const idx=activeCell.value; if(idx<0) return
  if (k==='\u232b') { if(!grid.value[idx].locked&&grid.value[idx].input) { grid.value[idx].input=''; grid.value[idx].correct=false } else move(idx,-1) }
  else if (k==='\u2192') nextWord()
  else type(k, idx)
}
function type(k, idx) {
  // Never overwrite a locked (validated) cell
  if (grid.value[idx].locked || grid.value[idx].isBlack) { move(idx,1); return }
  grid.value[idx].input=k; grid.value[idx].correct=k===grid.value[idx].letter
  checkWords(); move(idx,1)
}
function move(fromIdx, delta) {
  const wid=activeWid.value; if(wid<0) return
  const w=words.value[wid]; if(!w) return
  const cells=wCells(w); const pos=cells.indexOf(fromIdx); if(pos<0) return
  const np=pos+delta; if(np>=0&&np<cells.length) { activeCell.value=cells[np]; nextTick(()=>keyTrap.value?.focus()) }
}
function nextWord() {
  const wid=activeWid.value; if(wid<0) return
  const nwid=(wid+1)%words.value.length; const nw=words.value[nwid]
  activeWid.value=nwid; activeDir.value=nw.direction; activeCell.value=nw.startIdx
  hiCells.value=wCells(nw); nextTick(()=>keyTrap.value?.focus())
}
function checkWords() {
  words.value.forEach(pw => {
    if (pw.solved) return  // Already validated, skip
    const cells=wCells(pw)
    if (cells.every(i=>grid.value[i].correct)) {
      pw.solved=true
      cells.forEach(i=>{ grid.value[i].locked=true })
    }
  })
  // Victory when all placed words solved OR secret found
  if (words.value.length > 0 && words.value.every(pw => pw.solved)) win()
}
function checkGuess() {
  if (!guess.value) return
  if (guess.value.toUpperCase()===secretWord.value) win()
  else { flash('MOT SECRET INCORRECT'); guess.value='' }
}
function win() { emit('grid-done') }
function flash(msg) { flashMsg.value=msg; setTimeout(()=>{ flashMsg.value='' }, 2200) }

watch(() => props.gridSeed, () => { buildGrid(); activeCell.value=-1; activeWid.value=-1; hiCells.value=[]; guess.value=''; secretLetterOrder.value=[] })
function focusKb() {
  // Don't steal focus if user is typing in the secret word guess input
  const active = document.activeElement
  if (active && (active.classList.contains('guess-in') || active.tagName === 'INPUT' && active !== keyTrap.value)) return
  keyTrap.value?.focus({ preventScroll: true })
}

onMounted(() => {
  isMobile.value = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || window.innerWidth < 768
  buildGrid(); focusKb()
})

function mkLetterOrder(len) {
  const arr = Array.from({length:len},(_,i)=>i)
  let s = props.gridSeed || Math.floor(Math.random()*999999)
  for (let i=arr.length-1;i>0;i--) {
    s=(s*1664525+1013904223)&0xffffffff
    const j=Math.abs(s)%(i+1);
    [arr[i],arr[j]]=[arr[j],arr[i]]
  }
  return arr
}

function buildCrossword(wordList) {
  const g = mkGrid(); const placed = []
  const fw = wordList[0]
  const fc = Math.floor((GS-fw.word.length)/2); const fr = Math.floor(GS/2)
  if (fc < 0) return null
  placeW(g, fw.word, fr, fc, 'horizontal', 0)
  placed.push({id:0, word:fw.word, hint:fw.hint, row:fr, col:fc, direction:'horizontal', startIdx:fr*GS+fc, clueNumber:1, solved:false})
  for (let wi=1; wi<wordList.length; wi++) {
    const {word, hint} = wordList[wi]; const opts = []
    for (const pw of placed) {
      for (let pi=0; pi<pw.word.length; pi++) {
        for (let wi2=0; wi2<word.length; wi2++) {
          if (pw.word[pi]!==word[wi2]) continue
          const dir = pw.direction==='horizontal'?'vertical':'horizontal'
          const row = dir==='vertical'?pw.row-wi2:pw.row+pi
          const col = dir==='vertical'?pw.col+pi:pw.col-wi2
          if (row<0||col<0) continue
          if (canPlace(g,word,row,col,dir)) opts.push({row,col,dir})
        }
      }
    }
    if (opts.length===0) continue
    const opt = opts[Math.abs(props.gridSeed||1) % opts.length]
    const wid = placed.length
    placeW(g, word, opt.row, opt.col, opt.dir, wid)
    placed.push({id:wid, word, hint, row:opt.row, col:opt.col, direction:opt.dir, startIdx:opt.row*GS+opt.col, clueNumber:0, solved:false})
  }
  return {g, placed}
}

function finalize(g, placed) {
  const seen=new Set()
  const d=placed.filter(pw=>{const k=pw.startIdx+'_'+pw.direction;if(seen.has(k))return false;seen.add(k);return true})
  d.sort((a,b)=>a.startIdx-b.startIdx)
  d.forEach((pw,i)=>{pw.clueNumber=i+1;g[pw.startIdx].clueNumber=i+1;g[pw.startIdx].isFirst=true})
  // Erase ghost cells: cells only belonging to removed words
  const keptIds = new Set(d.map(pw=>pw.id))
  g.forEach(cell => {
    if (!cell.isBlack) {
      const kept = (cell.wordIds||[]).filter(id=>keptIds.has(id))
      if (kept.length === 0) {
        cell.isBlack=true; cell.letter=''; cell.wordIds=[]
        cell.clueNumber=null; cell.isFirst=false
      } else { cell.wordIds=kept }
    }
  })
  return d
}

function buildGrid() {
  const cats = props.config?.categories
  const diff = props.config?.difficulty || 'normal'
  const lr = { easy:{min:3,max:5}, normal:{min:4,max:7}, hard:{min:5,max:9}, hell:{min:6,max:12} }[diff] || {min:4,max:7}
  const wordDiffs = { easy:['facile'], normal:['facile','normal'], hard:['normal','difficile'], hell:['difficile','extreme'] }[diff] || ['facile','normal']
  const basePool = (cats&&cats.length) ? props.wordDatabase.filter(w=>cats.includes(w.category)) : props.wordDatabase
  const filteredPool = basePool.filter(w => w.difficulty ? wordDiffs.includes(w.difficulty) : (w.word.length >= lr.min && w.word.length <= lr.max))
  // Safety: only pure uppercase alpha words
  const validDB = props.wordDatabase.filter(w => w.word && /^[A-Z]+$/.test(w.word))
  const basePool2 = (cats&&cats.length) ? validDB.filter(w=>cats.includes(w.category)) : validDB
  const db = filteredPool.length >= 15 ? filteredPool : (basePool2.length >= 10 ? basePool2 : validDB)

  // ── Build crossword with TOTAL_WORDS normal words ──
  let finalGrid = null
  for (let attempt=0; attempt<20 && !finalGrid; attempt++) {
    const selected = shufl(db, props.gridSeed + attempt).slice(0, TOTAL_WORDS + 5)
    const result = buildCrossword(selected)
    if (result && result.placed.length >= TOTAL_WORDS) {
      const placed = finalize(result.g, result.placed.slice(0, TOTAL_WORDS))
      finalGrid = { g: result.g, placed }
    }
  }
  if (!finalGrid) {
    const selected = shufl(db, props.gridSeed).slice(0, TOTAL_WORDS)
    const result = buildCrossword(selected) || { g: mkGrid(), placed: [] }
    finalGrid = { g: result.g, placed: finalize(result.g, result.placed) }
  }

  grid.value = finalGrid.g
  words.value = finalGrid.placed

  // ── 1 secret word — separate from grid ──
  const usedWords = new Set(finalGrid.placed.map(p=>p.word))
  const secretPool = shufl(
    props.wordDatabase.filter(w => w.word.length>=5 && w.word.length<=8 && !usedWords.has(w.word)),
    props.gridSeed + 9999
  )
  const secret = secretPool[0]
  secretWord.value = secret ? secret.word : 'NEKOZ'
  secretLetterOrder.value = mkLetterOrder(secretWord.value.length)
}
</script>

<style scoped>
.inline-game {
  display: flex; flex-direction: column; height: 100%;
  background: #000814; color: #00f2ff;
  font-family: 'Share Tech Mono', monospace; overflow-y: auto;
}
.key-trap { position: absolute; opacity: 0; width: 1px; height: 1px; pointer-events: none; }
.game-body { display: flex; flex: 1; gap: 0; overflow: hidden; }
.clues-panel {
  width: 200px; min-width: 160px; padding: 12px 10px;
  border-right: 1px solid #00f2ff0a; overflow-y: auto; flex-shrink: 0;
}
.clues-panel:last-child { border-right: none; border-left: 1px solid #00f2ff0a; }
.clues-title { font-size: 0.65rem; letter-spacing: 2px; color: #00f2ff66; margin-bottom: 10px; }
.clue { font-size: 0.75rem; color: #5a7a8a; padding: 5px 0; border-bottom: 1px solid #ffffff06; cursor: pointer; transition: color 0.15s; line-height: 1.5; }
.clue:hover { color: #9bbcc8; }
.clue.active { color: #00f2ff; }
.clue.solved { color: #00ffaa55; text-decoration: line-through; }
.cn { color: #ff4466; }
.grid-wrap { flex: 1; padding: 8px; display: flex; align-items: center; justify-content: center; }
.grid { display: grid; width: 100%; max-width: 420px; aspect-ratio: 1; border: 1px solid #00f2ff1a; }
.cell {
  aspect-ratio: 1; border: 1px solid #00f2ff08;
  display: flex; align-items: center; justify-content: center;
  position: relative; cursor: pointer; transition: background 0.1s;
}
.cell.black { background: #000d1a; cursor: default; }
.cell.active { background: #ffd70033; border-color: #ffd700; }
.cell.hi { background: #00f2ff0d; }
.cell.ok { background: #00ffaa0d; }
.cell.err { background: #ff00550d; }
.cnum { position: absolute; top: 1px; left: 2px; font-size: 0.42rem; color: #00f2ff66; }
.cletter { font-size: clamp(0.48rem, 1.3vw, 0.82rem); font-weight: bold; color: #e0f8ff; }
.secret-bar {
  padding: 10px 16px; border-top: 1px solid rgba(0,242,255,0.15);
  background: rgba(0,8,20,0.6);
  display: flex; flex-direction: column; gap: 8px; flex-shrink: 0;
}
.secret-row { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.sl { font-size: 0.65rem; color: rgba(0,242,255,0.5); letter-spacing: 2px; white-space: nowrap; }
.ach { font-size: 0.75rem; color: #ffd70077; border: 1px dashed #ffd70044; padding: 2px 6px; border-radius: 2px; }
.scell {
  width: 26px; height: 26px; border: 1px solid rgba(0,242,255,0.2);
  display: flex; align-items: center; justify-content: center;
  font-size: 0.75rem; font-weight: bold; color: #2a3a4a; border-radius: 2px;
  transition: all 0.3s;
}
.scell.found { color: #00ffaa; border-color: #00ffaa66; background: rgba(0,255,170,0.08); text-shadow: 0 0 8px #00ffaa; }
.sec-prog { font-size: 0.6rem; color: rgba(0,242,255,0.3); padding-left: 8px; letter-spacing: 1px; }
.guess-row { display: flex; gap: 8px; }
.guess-in {
  flex: 1; background: rgba(0,13,26,0.8); border: 1px solid rgba(0,242,255,0.2);
  color: #e0f8ff; font-family: inherit; font-size: 0.85rem; padding: 7px 12px;
  outline: none; border-radius: 2px; text-transform: uppercase; letter-spacing: 2px;
}
.guess-in:focus { border-color: #00f2ff; box-shadow: 0 0 8px rgba(0,242,255,0.2); }
.guess-btn {
  background: none; border: 1px solid rgba(0,242,255,0.4); color: #00f2ff;
  font-size: 1rem; padding: 0 14px; cursor: pointer; border-radius: 2px;
  transition: all 0.2s; letter-spacing: 1px;
}
.guess-btn:hover { background: #00f2ff; color: #000814; }
.vkb { padding: 6px; display: flex; flex-direction: column; gap: 4px; flex-shrink: 0; }
.vkb-row { display: flex; gap: 3px; justify-content: center; }
.vkb-key { min-width:26px; height:32px; background:#000d1a; border:1px solid #00f2ff1a; color:#7aa; font-family:inherit; font-size:0.65rem; cursor:pointer; border-radius:2px; transition:all 0.1s; padding:0 3px; }
.vkb-key.wide { min-width:44px; }
.flash { position:fixed; bottom:60px; left:50%; transform:translateX(-50%); background:#ff005522; border:1px solid #ff005555; color:#ff4466; padding:7px 16px; font-size:0.7rem; letter-spacing:2px; border-radius:2px; pointer-events:none; }
.fade-enter-active, .fade-leave-active { transition:opacity 0.3s; }
.fade-enter-from, .fade-leave-to { opacity:0; }
</style>