import { reactive } from 'vue'
import { auth, db } from './firebase.js'
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  updateProfile,
} from 'firebase/auth'
import {
  doc, setDoc, getDoc, updateDoc, collection,
  query, orderBy, limit, getDocs, serverTimestamp,
} from 'firebase/firestore'

// ── GLOBAL REACTIVE STATE ──────────────────────────────────────
export const userStore = reactive({
  user: null,          // Firebase Auth user
  profile: null,       // Firestore profile { pseudo, bestTime, gamesPlayed, ... }
  loading: true,       // true while auth state resolves
  error: null,
})

// ── INIT — listen to auth changes ─────────────────────────────
onAuthStateChanged(auth, async (firebaseUser) => {
  if (firebaseUser) {
    userStore.user = firebaseUser
    await loadProfile(firebaseUser.uid)
  } else {
    userStore.user = null
    userStore.profile = null
  }
  userStore.loading = false
})

// ── LOAD PROFILE ──────────────────────────────────────────────
async function loadProfile(uid) {
  try {
    const snap = await getDoc(doc(db, 'users', uid))
    if (snap.exists()) {
      userStore.profile = snap.data()
    }
  } catch (e) {
    console.error('loadProfile error', e)
  }
}

// ── REGISTER ──────────────────────────────────────────────────
export async function register(email, password, pseudo, avatarId = 'cyber_cat') {
  userStore.error = null
  try {
    const cred = await createUserWithEmailAndPassword(auth, email, password)
    await updateProfile(cred.user, { displayName: pseudo })
    const profile = {
      pseudo,
      email,
      avatarId,
      bestTime: null,
      gamesPlayed: 0,
      history: [],
      createdAt: serverTimestamp(),
    }
    await setDoc(doc(db, 'users', cred.user.uid), profile)
    userStore.profile = profile
    return { ok: true }
  } catch (e) {
    userStore.error = firebaseErrorMsg(e.code)
    return { ok: false, error: userStore.error }
  }
}

// ── LOGIN ─────────────────────────────────────────────────────
export async function login(email, password) {
  userStore.error = null
  try {
    await signInWithEmailAndPassword(auth, email, password)
    return { ok: true }
  } catch (e) {
    userStore.error = firebaseErrorMsg(e.code)
    return { ok: false, error: userStore.error }
  }
}

// ── LOGOUT ────────────────────────────────────────────────────
export async function logout() {
  // Mark offline before sign out
  if (userStore.user) {
    await updateDoc(doc(db, 'users', userStore.user.uid), { online: false }).catch(() => {})
  }
  await signOut(auth)
}

// ── SAVE GAME RESULT ──────────────────────────────────────────
// Call this when a full game (3 grids) is completed
export async function saveGameResult(totalSeconds, gridTimes, rating, difficulty = 'normal', gameType = 'crossplay', submode = null) {
  if (!userStore.user || !userStore.profile) return
  const uid = userStore.user.uid
  const ref = doc(db, 'users', uid)

  const newEntry = {
    date: new Date().toISOString(),
    totalSeconds: totalSeconds || 0,
    gridTimes: (gridTimes || []).filter(t => t != null && !isNaN(t)),
    rating: rating || null,
    difficulty: difficulty || 'normal',
    gameType: gameType || 'crossplay',
    submode: submode || null,
  }

  // Keep last 20 games in history — guard against corrupt data
  const existingHistory = Array.isArray(userStore.profile.history) ? userStore.profile.history : []
  const history = [...existingHistory, newEntry].slice(-20)
  const gamesPlayed = (userStore.profile.gamesPlayed || 0) + 1

  // Per-difficulty best time
  const diffKey = 'bestTime_' + difficulty
  const prevBest = userStore.profile[diffKey] ?? null
  const newBest = prevBest === null ? totalSeconds : Math.min(prevBest, totalSeconds)

  // Global best time (any difficulty)
  const bestTime = (userStore.profile.bestTime == null)
    ? totalSeconds
    : Math.min(Number(userStore.profile.bestTime) || Infinity, totalSeconds)

  const updates = { history, gamesPlayed, bestTime, [diffKey]: newBest }
  await updateDoc(ref, updates)

  // Update difficulty-specific leaderboard
  const lbCollection = 'leaderboard_' + difficulty
  await setDoc(doc(db, lbCollection, uid), {
    pseudo: userStore.profile.pseudo,
    avatarId: userStore.profile.avatarId || 'cyber_cat',
    bestTime: newBest,
    gamesPlayed,
    difficulty,
    updatedAt: serverTimestamp(),
  })

  // Also update global leaderboard
  await setDoc(doc(db, 'leaderboard', uid), {
    pseudo: userStore.profile.pseudo,
    avatarId: userStore.profile.avatarId || 'cyber_cat',
    bestTime,
    gamesPlayed,
    isPatreon: userStore.profile.isPatreon || false,
    updatedAt: serverTimestamp(),
  })

  // ── ELO calculation ──
  const secretFound = rating?.secretFound || false
  const { gained, breakdown } = calcEloGain(totalSeconds, difficulty, secretFound, userStore.profile.elo || 0)
  const newElo = (userStore.profile.elo || 0) + gained
  const newRank = getRank(newElo)

  const eloUpdates = { elo: newElo, rank: newRank.id }
  await updateDoc(ref, eloUpdates)

  // Update ELO leaderboard
  await setDoc(doc(db, 'elo_leaderboard', uid), {
    pseudo: userStore.profile.pseudo,
    avatarId: userStore.profile.avatarId || 'cyber_cat',
    elo: newElo,
    rank: newRank.id,
    gamesPlayed,
    updatedAt: serverTimestamp(),
  })

  userStore.profile = { ...userStore.profile, ...updates, ...eloUpdates }

  return { eloGained: gained, newElo, newRank, breakdown }
}

// ── FETCH LEADERBOARD ─────────────────────────────────────────
export async function fetchLeaderboard(n = 20, difficulty = null) {
  try {
    // difficulty=null → global leaderboard, difficulty='easy'/'normal'/'hard'/'hell' → specific
    const collName = difficulty ? 'leaderboard_' + difficulty : 'leaderboard'
    const q = query(
      collection(db, collName),
      orderBy('bestTime', 'asc'),
      limit(n)
    )
    const snap = await getDocs(q)
    return snap.docs.map((d, i) => ({ rank: i + 1, uid: d.id, ...d.data() }))
  } catch (e) {
    console.error('fetchLeaderboard error', e)
    return []
  }
}

// ── UPDATE AVATAR ─────────────────────────────────────────────
export async function fetchEloLeaderboard(n = 20) {
  try {
    const q = query(
      collection(db, 'elo_leaderboard'),
      orderBy('elo', 'desc'),
      limit(n)
    )
    const snap = await getDocs(q)
    return snap.docs.map((d, i) => ({ rank: i + 1, uid: d.id, ...d.data() }))
  } catch (e) {
    console.error('fetchEloLeaderboard error', e)
    return []
  }
}

export async function setPatreonStatus(status) {
  if (!userStore.user || !userStore.profile) return
  const uid = userStore.user.uid
  const updates = {
    isPatreon: status,
    patronSince: status ? new Date().toISOString() : null,
  }
  await updateDoc(doc(db, 'users', uid), updates)
  userStore.profile = { ...userStore.profile, ...updates }
}

export async function updateAvatar(avatarId) {
  if (!userStore.user || !userStore.profile) return { ok: false }
  // Guard patron-only avatars
  const PATRON_IDS = ['gold_cat','holo_dragon','neon_fox','crystal_wolf','plasma_phoenix','void_entity']
  if (PATRON_IDS.includes(avatarId) && !userStore.profile.isPatreon) {
    return { ok: false, error: 'Avatar réservé aux Patrons' }
  }
  try {
    const uid = userStore.user.uid
    await updateDoc(doc(db, 'users', uid), { avatarId })
    await setDoc(doc(db, 'leaderboard', uid), { avatarId }, { merge: true })
    userStore.profile = { ...userStore.profile, avatarId }
    return { ok: true }
  } catch (e) {
    return { ok: false, error: e.message }
  }
}

// ── ERROR MESSAGES (FR) ───────────────────────────────────────
function firebaseErrorMsg(code) {
  const map = {
    'auth/email-already-in-use':   'Cette adresse email est déjà utilisée.',
    'auth/invalid-email':          'Adresse email invalide.',
    'auth/weak-password':          'Mot de passe trop faible (min. 6 caractères).',
    'auth/user-not-found':         'Aucun compte trouvé avec cet email.',
    'auth/wrong-password':         'Mot de passe incorrect.',
    'auth/too-many-requests':      'Trop de tentatives. Réessaie dans quelques minutes.',
    'auth/network-request-failed': 'Erreur réseau. Vérifie ta connexion.',
    'auth/invalid-credential':     'Email ou mot de passe incorrect.',
  }
  return map[code] || `Erreur : ${code}`
}

// ── SAVE WORDMIND RESULT ──────────────────────────────────────────────────────
export async function saveWordMindResult(myScore, opScore, rounds) {
  if (!userStore.user || !userStore.profile) return
  const uid = userStore.user.uid
  const newEntry = {
    date: new Date().toISOString(),
    gameType: 'wordmind',
    submode: 'duel',
    myScore: myScore || 0,
    opScore: opScore || 0,
    won: (myScore || 0) > (opScore || 0),
    rounds: rounds || [],
  }
  const existingHistory = Array.isArray(userStore.profile.history) ? userStore.profile.history : []
  const history = [...existingHistory, newEntry].slice(-20)
  const gamesPlayed = (userStore.profile.gamesPlayed || 0) + 1
  await updateDoc(doc(db, 'users', uid), { history, gamesPlayed })
  userStore.profile = { ...userStore.profile, history, gamesPlayed }
}

// ── SAVE TYPERUSH RESULT ──────────────────────────────────────────────────────
export async function saveTypeRushResult(wpm, accuracy, duration, difficulty, submode = 'normal') {
  if (!userStore.user || !userStore.profile) return
  const uid = userStore.user.uid
  const newEntry = {
    date: new Date().toISOString(),
    gameType: 'typerush',
    submode: submode || 'normal',
    wpm: wpm || 0,
    accuracy: accuracy || 0,
    duration: duration || 30,
    difficulty: difficulty || 'normal',
  }
  const existingHistory = Array.isArray(userStore.profile.history) ? userStore.profile.history : []
  const history = [...existingHistory, newEntry].slice(-20)
  const gamesPlayed = (userStore.profile.gamesPlayed || 0) + 1
  const bestWpm = Math.max(userStore.profile.bestWpm || 0, wpm || 0)
  await updateDoc(doc(db, 'users', uid), { history, gamesPlayed, bestWpm })
  // Always save to leaderboard — keep best score per difficulty+duration
  const colName = `tr_leaderboard_${difficulty}_${duration}s`
  await setDoc(doc(db, colName, uid), {
    uid,
    pseudo: userStore.profile.pseudo || 'Joueur',
    wpm: Math.max(wpm || 0, userStore.profile.bestWpm || 0),
    accuracy,
    date: new Date().toISOString(),
    difficulty,
    duration,
  }).catch(() => {})
  userStore.profile = { ...userStore.profile, history, gamesPlayed, bestWpm }
}
