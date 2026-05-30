// ── NEKOZ NOTIFICATION BUS ───────────────────────────────────────────────────
// Usage: import { notif } from './notifStore.js'
//        notif.push({ type: 'rank', title: '⚡ RANK UP !', sub: 'Tu es maintenant SILVER' })

import { ref } from 'vue'

const _handlers = []

export const notif = {
  push(options) {
    _handlers.forEach(h => h(options))
  },
  onPush(handler) {
    _handlers.push(handler)
    return () => {
      const i = _handlers.indexOf(handler)
      if (i >= 0) _handlers.splice(i, 1)
    }
  }
}

// Preset helpers
export function notifRankUp(oldRank, newRank) {
  notif.push({
    type: 'rank',
    icon: newRank.icon,
    title: `RANK UP — ${newRank.id.toUpperCase().replace('_', ' ')}`,
    sub: `${oldRank.icon} ${oldRank.id} → ${newRank.icon} ${newRank.id}`,
    duration: 5000,
  })
}

export function notifRecord(wpm) {
  notif.push({
    type: 'record',
    icon: '⚡',
    title: 'NOUVEAU RECORD PERSONNEL',
    sub: `${wpm} WPM — meilleure performance`,
    duration: 5000,
  })
}

export function notifElo(gained, newTotal, newRankName) {
  notif.push({
    type: 'success',
    icon: '✦',
    title: `+${gained} ELO`,
    sub: `Total : ${newTotal} pts${newRankName ? ' · ' + newRankName : ''}`,
    duration: 4000,
  })
}

export function notifVictory() {
  notif.push({
    type: 'success',
    icon: '🏆',
    title: 'VICTOIRE !',
    sub: 'Bien joué, continue comme ça',
    duration: 4000,
  })
}

export function notifError(msg) {
  notif.push({
    type: 'warning',
    icon: '⚠',
    title: msg || 'Une erreur est survenue',
    duration: 3500,
  })
}
