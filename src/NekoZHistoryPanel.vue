<template>
  <div class="hist-panel">
    <div class="hist-title">// HISTORIQUE RÉCENT</div>

    <div v-if="!entries || entries.length === 0" class="hist-empty">
      Aucune partie enregistrée.
    </div>

    <div
      v-for="(h, i) in sortedEntries"
      :key="i"
      class="hist-row"
      :class="h.gameType || 'crossplay'"
    >
      <!-- Left: game badge -->
      <div class="hist-badge" :class="h.gameType || 'crossplay'">
        <span class="hist-badge-icon">{{ gameIcon(h) }}</span>
        <span class="hist-badge-label">{{ gameName(h) }}</span>
      </div>

      <!-- Center: main stat -->
      <div class="hist-stat">
        <span class="hist-stat-val">{{ mainStat(h) }}</span>
        <span class="hist-stat-sub">{{ subStat(h) }}</span>
      </div>

      <!-- Right: date + result -->
      <div class="hist-right">
        <span class="hist-result" :class="resultClass(h)">{{ resultLabel(h) }}</span>
        <span class="hist-date">{{ fmtDate(h.date) }}</span>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  entries: { type: Array, default: () => [] },
  maxItems: { type: Number, default: 8 },
})

const sortedEntries = computed(() =>
  [...(props.entries || [])]
    .filter(h => h && h.date)
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .slice(0, props.maxItems)
)

function gameIcon(h) {
  const t = h.gameType || 'crossplay'
  return { crossplay: '✦', wordmind: '◈', typerush: '▶', shift: '🌸' }[t] || '◈'
}

function gameName(h) {
  const t = h.gameType || 'crossplay'
  const base = { crossplay: 'CROSSPLAY', wordmind: 'WORDMIND', typerush: 'TYPERUSH', shift: 'SHIFT' }[t] || t.toUpperCase()
  const sub = h.submode || h.difficulty
  const subMap = {
    marathon: 'MARATHON', ghost: 'GHOST', duel: 'DUEL',
    facile: 'FACILE', normal: 'NORMAL', difficile: 'DIFFICILE', extreme: 'EXTREME',
    easy: 'EASY', hard: 'HARD', hell: 'HELL',
  }
  const subLabel = subMap[sub] || (sub ? sub.toUpperCase() : null)
  return subLabel ? `${base} · ${subLabel}` : base
}

function mainStat(h) {
  const t = h.gameType || 'crossplay'
  if (t === 'typerush') return `${h.wpm || 0} WPM`
  if (t === 'wordmind') return `${h.myScore ?? '?'} pts`
  if (t === 'shift')    return `${h.score || 0} pts`
  // crossplay: format totalSeconds
  const s = h.totalSeconds
  if (s == null || isNaN(Number(s))) return '—'
  const sec = Number(s)
  const m = Math.floor(sec / 60).toString().padStart(2, '0')
  const ss = (sec % 60).toString().padStart(2, '0')
  return `${m}:${ss}`
}

function subStat(h) {
  const t = h.gameType || 'crossplay'
  if (t === 'typerush')  return `${h.accuracy || 0}% · ${h.duration || 30}s`
  if (t === 'wordmind')  return `vs ${h.opScore ?? '?'} pts`
  if (t === 'shift')     return `${h.correct || 0}/${h.total || 10} bonnes rép.`
  if (t === 'crossplay') return h.difficulty ? h.difficulty.toUpperCase() : ''
  return ''
}

function resultLabel(h) {
  const t = h.gameType || 'crossplay'
  if (t === 'typerush') {
    const wpm = h.wpm || 0
    if (wpm >= 80) return 'S'
    if (wpm >= 60) return 'A'
    if (wpm >= 40) return 'B'
    if (wpm >= 25) return 'C'
    return 'D'
  }
  if (t === 'wordmind') return h.won ? 'WIN' : 'LOSE'
  // crossplay rating
  return h.rating?.label?.split('—')[0]?.trim() || '—'
}

function resultClass(h) {
  const t = h.gameType || 'crossplay'
  if (t === 'wordmind') return h.won ? 'result-win' : 'result-lose'
  const lbl = resultLabel(h)
  if (['S', 'A', 'WIN'].includes(lbl)) return 'result-win'
  if (['D', 'LOSE'].includes(lbl)) return 'result-lose'
  return 'result-mid'
}

function fmtDate(iso) {
  if (!iso) return ''
  try {
    const d = new Date(iso)
    return `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`
  } catch { return '' }
}
</script>

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=Share+Tech+Mono&display=swap');

.hist-panel { font-family: 'Share Tech Mono', monospace; }

.hist-title {
  font-size: 0.62rem; color: #ffffff33; letter-spacing: 3px;
  margin-bottom: 10px;
}
.hist-empty { font-size: 0.7rem; color: #ffffff22; text-align: center; padding: 16px 0; }

.hist-row {
  display: flex; align-items: center; gap: 10px;
  padding: 8px 0; border-bottom: 1px solid #ffffff06;
  transition: background 0.15s;
}
.hist-row:last-child { border-bottom: none; }

/* Badge */
.hist-badge {
  display: flex; align-items: center; gap: 5px;
  padding: 3px 7px;
  font-size: 0.6rem; letter-spacing: 1px;
  flex-shrink: 0; min-width: 120px;
  border: 1px solid currentColor;
}
.hist-badge.crossplay { color: #00f2ff44; border-color: #00f2ff15; }
.hist-badge.wordmind  { color: #ff994444; border-color: #ff994415; }
.hist-badge.typerush  { color: #aaff4444; border-color: #aaff4415; }
.hist-badge-icon { font-size: 0.65rem; }
.hist-badge-label { font-size: 0.55rem; }

/* Stat */
.hist-stat { flex: 1; display: flex; flex-direction: column; gap: 2px; }
.hist-stat-val { font-size: 0.85rem; color: #ffffffbb; letter-spacing: 1px; }
.hist-stat-sub { font-size: 0.58rem; color: #ffffff33; }

/* Right */
.hist-right { display: flex; flex-direction: column; align-items: flex-end; gap: 2px; }
.hist-result { font-size: 0.65rem; letter-spacing: 1px; font-weight: bold; }
.result-win  { color: #44ff88; }
.result-lose { color: #ff4444; }
.result-mid  { color: #ffcc44; }
.hist-date { font-size: 0.55rem; color: #ffffff22; }
.hist-badge.shift { color: #ff80b044; border-color: #ff80b015; }
</style>
