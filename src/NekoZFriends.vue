<template>
  <Teleport to="body">
    <Transition name="fr-slide">
      <div v-if="show" class="fr-panel">
        <div class="fr-header">
          <span class="fr-title">// AMIS</span>
          <span class="fr-online-count">{{ onlineFriends }} en ligne</span>
          <button class="fr-close" @click="emit('close')">✕</button>
        </div>

        <!-- Add friend -->
        <div class="fr-add-section">
          <div class="fr-add-row">
            <input
              v-model="searchPseudo"
              class="fr-input"
              placeholder="PSEUDO..."
              @keyup.enter="searchUser"
              maxlength="24"
            />
            <button class="fr-btn-search" @click="searchUser" :disabled="!searchPseudo.trim()">
              🔍
            </button>
          </div>
          <!-- Search result -->
          <div v-if="searchResult" class="fr-search-result">
            <span class="fr-sr-avatar">{{ searchResult.avatar || '◈' }}</span>
            <span class="fr-sr-pseudo">{{ searchResult.pseudo }}</span>
            <button class="fr-btn-add" @click="addFriend(searchResult)" :disabled="alreadyFriend(searchResult.uid)">
              {{ alreadyFriend(searchResult.uid) ? '✓ AMI' : '+ AJOUTER' }}
            </button>
          </div>
          <div v-if="searchError" class="fr-search-error">{{ searchError }}</div>
        </div>

        <!-- Friend list -->
        <div class="fr-list">
          <div v-if="friends.length === 0" class="fr-empty">
            Aucun ami pour l'instant.<br>Recherche un pseudo pour commencer.
          </div>

          <div
            v-for="f in sortedFriends"
            :key="f.uid"
            class="fr-item"
            :class="{ online: f.online }"
          >
            <span class="fr-avatar">{{ f.avatar || '◈' }}</span>
            <div class="fr-info">
              <span class="fr-pseudo">{{ f.pseudo }}</span>
              <span class="fr-status">
                <span class="fr-dot" :class="{ online: f.online }"></span>
                {{ f.online ? 'En ligne' : 'Hors ligne' }}
                <span v-if="f.currentGame" class="fr-game">· {{ f.currentGame }}</span>
              </span>
            </div>
            <div class="fr-actions">
              <button class="fr-btn-profile" @click="emit('view-profile', f.uid)" title="Voir profil">◈</button>
              <button class="fr-btn-remove" @click="removeFriend(f.uid)" title="Retirer">✕</button>
            </div>
          </div>
        </div>

      </div>
    </Transition>

    <!-- Backdrop -->
    <Transition name="fr-fade">
      <div v-if="show" class="fr-backdrop" @click="emit('close')"></div>
    </Transition>
  </Teleport>
</template>

<script setup>
import { ref, computed, watch, onUnmounted } from 'vue'
import { db } from './firebase.js'
import { doc, getDoc, updateDoc, onSnapshot, arrayUnion, arrayRemove, collection, query, where, getDocs } from 'firebase/firestore'
import { userStore } from './userStore.js'

const props = defineProps({ show: Boolean })
const emit = defineEmits(['close', 'view-profile'])

const searchPseudo = ref('')
const searchResult = ref(null)
const searchError  = ref('')
const friends      = ref([])
let unsubFriends   = []

const onlineFriends = computed(() => friends.value.filter(f => f.online).length)
const sortedFriends = computed(() => [...friends.value].sort((a, b) => (b.online ? 1 : 0) - (a.online ? 1 : 0)))

watch(() => props.show, v => {
  if (v) loadFriends()
  else    cleanupSubs()
})

async function loadFriends() {
  if (!userStore.user) return
  const snap = await getDoc(doc(db, 'users', userStore.user.uid))
  const data = snap.data()
  const friendUids = data?.friends || []

  friends.value = []
  cleanupSubs()

  for (const uid of friendUids) {
    const unsub = onSnapshot(doc(db, 'users', uid), (s) => {
      if (!s.exists()) return
      const d = s.data()
      const existing = friends.value.findIndex(f => f.uid === uid)
      const entry = { uid, pseudo: d.pseudo, avatar: d.avatar, online: d.online || false, currentGame: d.currentGame || null }
      if (existing >= 0) friends.value[existing] = entry
      else friends.value.push(entry)
    })
    unsubFriends.push(unsub)
  }
}

function cleanupSubs() {
  unsubFriends.forEach(u => u())
  unsubFriends = []
}

onUnmounted(cleanupSubs)

async function searchUser() {
  searchError.value = ''
  searchResult.value = null
  const pseudo = searchPseudo.value.trim()
  if (!pseudo) return

  try {
    const q = query(collection(db, 'users'), where('pseudo', '==', pseudo))
    const snap = await getDocs(q)
    if (snap.empty) { searchError.value = 'Pseudo introuvable'; return }
    const d = snap.docs[0]
    if (d.id === userStore.user?.uid) { searchError.value = 'C\'est toi !'; return }
    searchResult.value = { uid: d.id, ...d.data() }
  } catch(e) {
    searchError.value = 'Erreur de recherche'
  }
}

async function addFriend(user) {
  if (!userStore.user) return
  await updateDoc(doc(db, 'users', userStore.user.uid), {
    friends: arrayUnion(user.uid)
  })
  loadFriends()
}

async function removeFriend(uid) {
  if (!userStore.user) return
  await updateDoc(doc(db, 'users', userStore.user.uid), {
    friends: arrayRemove(uid)
  })
  friends.value = friends.value.filter(f => f.uid !== uid)
}

function alreadyFriend(uid) {
  return friends.value.some(f => f.uid === uid)
}
</script>

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=Share+Tech+Mono&display=swap');

.fr-panel {
  position: fixed; right: 0; top: 0; bottom: 0;
  width: min(320px, 92vw); background: #000d1a;
  border-left: 1px solid #00f2ff22; z-index: 500;
  display: flex; flex-direction: column;
  font-family: 'Share Tech Mono', monospace;
  box-shadow: -4px 0 40px #00f2ff10;
}
.fr-header {
  display: flex; align-items: center; gap: 8px;
  padding: 18px 16px 14px; border-bottom: 1px solid #00f2ff11;
}
.fr-title { font-size: 0.82rem; color: #00f2ff; letter-spacing: 3px; flex: 1; }
.fr-online-count { font-size: 0.62rem; color: #44ff8877; letter-spacing: 1px; }
.fr-close { background: none; border: 1px solid #00f2ff22; color: #00f2ff55; width: 26px; height: 26px; cursor: pointer; font-size: 0.75rem; transition: all 0.2s; }
.fr-close:hover { border-color: #00f2ff; color: #00f2ff; }

.fr-add-section { padding: 14px 16px; border-bottom: 1px solid #00f2ff11; }
.fr-add-row { display: flex; gap: 8px; }
.fr-input {
  flex: 1; background: #000814; border: 1px solid #00f2ff22;
  color: #00f2ff; font-family: 'Share Tech Mono', monospace;
  font-size: 0.8rem; padding: 8px 12px; letter-spacing: 1px;
  text-transform: uppercase;
}
.fr-input::placeholder { color: #00f2ff33; }
.fr-btn-search {
  background: rgba(0,242,255,0.1); border: 1px solid #00f2ff33;
  color: #00f2ff; padding: 8px 12px; cursor: pointer; font-size: 0.9rem; transition: all 0.2s;
}
.fr-btn-search:hover { background: rgba(0,242,255,0.2); }

.fr-search-result {
  display: flex; align-items: center; gap: 10px;
  margin-top: 10px; padding: 8px 10px; background: #001a2a; border: 1px solid #00f2ff22;
}
.fr-sr-avatar { font-size: 1.1rem; }
.fr-sr-pseudo { flex: 1; font-size: 0.78rem; color: #00f2ff99; }
.fr-btn-add {
  background: rgba(0,242,255,0.1); border: 1px solid #00f2ff33;
  color: #00f2ff; font-family: 'Share Tech Mono', monospace;
  font-size: 0.68rem; padding: 5px 10px; cursor: pointer; letter-spacing: 1px; transition: all 0.2s;
}
.fr-btn-add:hover:not(:disabled) { background: rgba(0,242,255,0.25); }
.fr-btn-add:disabled { color: #44ff8888; border-color: #44ff8833; }
.fr-search-error { font-size: 0.68rem; color: #ff440077; margin-top: 6px; letter-spacing: 1px; }

.fr-list { flex: 1; overflow-y: auto; padding: 8px 0; }
.fr-empty { padding: 24px 16px; font-size: 0.72rem; color: #00f2ff33; text-align: center; line-height: 2; letter-spacing: 1px; }

.fr-item {
  display: flex; align-items: center; gap: 10px;
  padding: 10px 16px; border-bottom: 1px solid #00f2ff08;
  transition: background 0.2s;
}
.fr-item:hover { background: rgba(0,242,255,0.04); }
.fr-item.online { border-left: 2px solid #44ff8844; }

.fr-avatar { font-size: 1.2rem; flex-shrink: 0; }
.fr-info { flex: 1; display: flex; flex-direction: column; gap: 3px; }
.fr-pseudo { font-size: 0.78rem; color: #00f2ffaa; letter-spacing: 1px; }
.fr-status { font-size: 0.62rem; color: #00f2ff33; display: flex; align-items: center; gap: 5px; }
.fr-dot { width: 5px; height: 5px; border-radius: 50%; background: #333; flex-shrink: 0; }
.fr-dot.online { background: #44ff88; box-shadow: 0 0 5px #44ff88; }
.fr-game { color: #ffcc4455; }

.fr-actions { display: flex; gap: 6px; }
.fr-btn-profile, .fr-btn-remove {
  background: none; border: 1px solid #00f2ff11; color: #00f2ff33;
  width: 24px; height: 24px; cursor: pointer; font-size: 0.65rem; transition: all 0.2s;
}
.fr-btn-profile:hover { border-color: #00f2ff44; color: #00f2ff77; }
.fr-btn-remove:hover   { border-color: #ff440044; color: #ff4400aa; }

.fr-backdrop { position: fixed; inset: 0; z-index: 499; background: rgba(0,0,0,0.3); }

.fr-slide-enter-active, .fr-slide-leave-active { transition: transform 0.3s ease; }
.fr-slide-enter-from, .fr-slide-leave-to { transform: translateX(100%); }
.fr-fade-enter-active, .fr-fade-leave-active { transition: opacity 0.3s; }
.fr-fade-enter-from, .fr-fade-leave-to { opacity: 0; }
</style>
