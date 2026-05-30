// ══════════════════════════════════════════════════════
//  NEKOZ ELO SYSTEM
// ══════════════════════════════════════════════════════

export const RANKS = [
  { id: 'ghost',       label: 'GHOST',       min: 0,     icon: '👻', color: '#7a8a9a', glow: 'rgba(122,138,154,0.4)' },
  { id: 'bronze',      label: 'BRONZE',      min: 500,   icon: '🥉', color: '#cd7f32', glow: 'rgba(205,127,50,0.4)'  },
  { id: 'silver',      label: 'SILVER',      min: 1200,  icon: '🥈', color: '#c0c0c0', glow: 'rgba(192,192,192,0.4)' },
  { id: 'gold',        label: 'GOLD',        min: 2500,  icon: '🥇', color: '#ffd700', glow: 'rgba(255,215,0,0.4)'   },
  { id: 'diamond',     label: 'DIAMOND',     min: 5000,  icon: '💎', color: '#00f2ff', glow: 'rgba(0,242,255,0.4)'   },
  { id: 'nekoz_elite', label: 'NEKOZ ELITE', min: 10000, icon: '⚡', color: '#ff00ff', glow: 'rgba(255,0,255,0.5)'   },
]

/**
 * Get rank object from ELO points
 */
export function getRank(elo = 0) {
  for (let i = RANKS.length - 1; i >= 0; i--) {
    if (elo >= RANKS[i].min) return RANKS[i]
  }
  return RANKS[0]
}

/**
 * Get next rank (or null if max rank)
 */
export function getNextRank(elo = 0) {
  const current = getRank(elo)
  const idx = RANKS.findIndex(r => r.id === current.id)
  return idx < RANKS.length - 1 ? RANKS[idx + 1] : null
}

/**
 * Progress toward next rank (0–1)
 */
export function getRankProgress(elo = 0) {
  const current = getRank(elo)
  const next = getNextRank(elo)
  if (!next) return 1
  return Math.min(1, (elo - current.min) / (next.min - current.min))
}

/**
 * Calculate ELO gain for a completed game
 * @param {number} totalSeconds - time to complete
 * @param {string} difficulty   - easy/normal/hard/hell
 * @param {boolean} secretFound - did player find the secret word
 * @param {number} currentElo   - player's current ELO
 * @returns {{ gained: number, breakdown: object }}
 */
export function calcEloGain(totalSeconds, difficulty, secretFound = false, currentElo = 0) {
  // Base points per difficulty
  const basePoints = { easy: 30, normal: 60, hard: 100, hell: 150 }[difficulty] || 60

  // Timer par difficulté (en secondes)
  const maxTime = { easy: 2700, normal: 1800, hard: 1200, hell: 600 }[difficulty] || 1800

  // Speed bonus: 0.5x (slow) → 2x (very fast)
  const timeRatio = Math.max(0, 1 - (totalSeconds / maxTime))
  const speedMultiplier = 0.5 + timeRatio * 1.5  // 0.5 → 2.0

  // Secret word bonus
  const secretBonus = secretFound ? Math.round(basePoints * 0.3) : 0

  // Anti-inflation: diminishing returns at high ELO
  const eloMultiplier = currentElo < 1000 ? 1.0
    : currentElo < 3000 ? 0.85
    : currentElo < 6000 ? 0.7
    : 0.5

  const gained = Math.max(5, Math.round(basePoints * speedMultiplier * eloMultiplier) + secretBonus)

  return {
    gained,
    breakdown: {
      base: basePoints,
      speedMultiplier: speedMultiplier.toFixed(2),
      secretBonus,
      eloMultiplier: eloMultiplier.toFixed(2),
    }
  }
}

/**
 * Calculate ELO loss for a failed/timeout game
 */
export function calcEloLoss(difficulty, currentElo = 0) {
  const baseLoss = { easy: 5, normal: 15, hard: 25, hell: 40 }[difficulty] || 15
  // Can't go below 0
  return Math.min(currentElo, baseLoss)
}

/**
 * Format ELO for display: 1234 → "1 234"
 */
export function fmtElo(elo = 0) {
  return Math.floor(elo).toLocaleString('fr-FR')
}
