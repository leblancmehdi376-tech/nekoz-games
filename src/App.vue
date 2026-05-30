<template>
  <div id="app">
    <NekoZSplash v-if="showSplash" @done="showSplash = false" />
    <NekoZNotif ref="notifRef" />

    <!-- Unified NavBar — shown on all menu screens -->
    <NekoZNavBar
      v-if="!showSplash && scene === 'menu'"
      :active-game="activeGame"
      :online-friends="onlineFriends"
      @switch-game="switchGame"
      @show-profile="showProfile = true"
      @show-friends="showFriends = true"
      @show-leaderboard="showLeaderboard = true"
    />

    <Transition name="scene" mode="out-in">

      <!-- ══ NEKOZ CROSSPLAY ══ -->
      <NekoZMenu
        v-if="activeGame === 'crossplay' && scene === 'menu'"
        key="cp-menu"
        :open-account="showProfile"
        @account-opened="showProfile = false"
        @start-game="onStartGame"
        @start-multi="onStartMulti"
        @switch-game="switchGame"
      />
      <NekoZCrossPlay
        v-else-if="activeGame === 'crossplay' && scene === 'game'"
        key="cp-game"
        :config="gameConfig"
        @back-to-menu="scene = 'menu'"
      />
      <NekoZMulti
        v-else-if="activeGame === 'crossplay' && scene === 'multi'"
        key="cp-multi"
        :config="gameConfig"
        @back-to-menu="scene = 'menu'"
      />

      <!-- ══ NEKOZ WORDMIND ══ -->
      <NekoZWordMindMenu
        v-else-if="activeGame === 'wordmind' && scene === 'menu'"
        key="wm-menu"
        @switch-game="switchGame"
        @start-quickplay="cfg => { gameConfig = { ...cfg, mode:'quickplay' }; scene='game' }"
        @start-private="cfg  => { gameConfig = { ...cfg, mode:'create'   }; scene='game' }"
        @join-private="cfg   => { gameConfig = { ...cfg, mode:'join'     }; scene='game' }"
      />
      <NekoZWordMind
        v-else-if="activeGame === 'wordmind' && scene === 'game'"
        key="wm-game"
        :config="gameConfig"
        @back-to-menu="scene = 'menu'"
      />

      <!-- ══ NEKOZ TYPERUSH ══ -->
      <NekoZTypeRushMenu
        v-else-if="activeGame === 'typerush' && scene === 'menu'"
        key="tr-menu"
        @switch-game="switchGame"
        @start-solo="cfg => { gameConfig = { ...cfg, mode:'solo' }; scene='game' }"
        @start-duel="cfg => { gameConfig = cfg; scene='game' }"
      />
      <NekoZTypeRush
        v-else-if="activeGame === 'typerush' && scene === 'game'"
        key="tr-game"
        :config="gameConfig"
        @back-to-menu="scene = 'menu'"
      />

      <!-- ══ NEKOZ SHIFT ══ -->
      <NekoZShiftMenu
        v-else-if="activeGame === 'shift' && scene === 'menu'"
        key="sk-menu"
        @switch-game="switchGame"
        @show-profile="showProfile = true"
        @show-friends="showFriends = true"
        @start-solo="cfg => { gameConfig = { ...cfg }; scene = 'game' }"
      />
      <NekoZShift
        v-else-if="activeGame === 'shift' && scene === 'game'"
        key="sk-game"
        :config="gameConfig"
        @back-to-menu="scene = 'menu'"
      />

    </Transition>
    <!-- Global overlays -->
    <NekoZUnifiedLeaderboard
      :show="showLeaderboard"
      @close="showLeaderboard = false"
    />

    <NekoZFriends
      :show="showFriends"
      @close="showFriends = false"
      @view-profile="uid => { profileUid = uid; showPubProfile = true }"
    />
    <NekoZPublicProfile
      :show="showPubProfile"
      :uid="profileUid"
      @close="showPubProfile = false"
    />

  </div>
</template>

<script setup>
import { ref, watch, onMounted, computed } from 'vue'
import { userStore } from './userStore.js'
import NekoZSplash from './NekoZSplash.vue'
import NekoZNotif from './NekoZNotif.vue'
import { notif } from './notifStore.js'
import { startMusic, stopMusic } from './audioEngine.js'
import { startWarmMusic, stopWarmMusic } from './warmAudioEngine.js'
import { startTypeRushMusic, stopTypeRushMusic } from './typeRushAudio.js'
import { startShiftMusic, stopShiftMusic } from './shiftAudio.js'
import NekoZMenu from './NekoZMenu.vue'
import NekoZCrossPlay from './NekoZCrossPlay.vue'
import NekoZMulti from './NekoZMulti.vue'
import NekoZWordMindMenu from './NekoZWordMindMenu.vue'
import NekoZWordMind from './NekoZWordMind.vue'
import NekoZTypeRushMenu from './NekoZTypeRushMenu.vue'
import NekoZTypeRush from './NekoZTypeRush.vue'
import NekoZNavBar from './NekoZNavBar.vue'
import NekoZUnifiedLeaderboard from './NekoZUnifiedLeaderboard.vue'
import NekoZShiftMenu from './NekoZShiftMenu.vue'
import NekoZShift from './NekoZShift.vue'
import NekoZFriends from './NekoZFriends.vue'
import NekoZPublicProfile from './NekoZPublicProfile.vue'

const showSplash     = ref(true)
const onlineFriends  = ref(0)
const notifRef    = ref(null)
const activeGame  = ref('crossplay')
const scene       = ref('menu')
const gameConfig  = ref({})
const showProfile    = ref(false)
const showFriends    = ref(false)
const showLeaderboard = ref(false)
const profileUid     = ref(null)
const myUid          = computed(() => userStore.user?.uid)
const showPubProfile = ref(false)

function onStartGame(config)  { gameConfig.value = config; scene.value = 'game' }
function onStartMulti(config) { gameConfig.value = config; scene.value = 'multi' }

onMounted(() => {
  notif.onPush(n => notifRef.value?.push(n))
})

function switchGame(game) {
  // Stop all music before switching
  stopMusic()
  stopWarmMusic()
  stopTypeRushMusic()
  stopShiftMusic()
  activeGame.value = game
  scene.value = 'menu'
}

// Restart correct music when menu changes
watch(showProfile, (v) => {
  if (v && activeGame.value !== 'crossplay') {
    // For WordMind/TypeRush: open public profile with own uid
    profileUid.value = userStore.user?.uid
    showPubProfile.value = true
    showProfile.value = false
  }
})

watch(scene, (sc, prevSc) => {
  // Auto-refresh leaderboard data when returning to menu after game
  if (sc === 'menu' && prevSc !== 'menu') {
    // Signal leaderboard to refresh on next open
    showLeaderboard.value = false  // force close to reset state
  }
})

watch([activeGame, scene], ([game, sc]) => {
  stopMusic()
  stopWarmMusic()
  stopTypeRushMusic()
  stopShiftMusic()
  if (sc !== 'menu') return
  if (game === 'crossplay') startMusic(true)
  else if (game === 'wordmind') startWarmMusic()
  else if (game === 'typerush') startTypeRushMusic()
  else if (game === 'shift') startShiftMusic()
}, { immediate: false })
</script>

<style>
* { box-sizing: border-box; margin: 0; padding: 0; }
html, body, #app { width: 100%; min-height: 100vh; background: #000814; }
.scene-enter-active, .scene-leave-active { transition: opacity 0.4s ease, transform 0.4s ease; }
.scene-enter-from { opacity: 0; transform: scale(1.02); }
.scene-leave-to   { opacity: 0; transform: scale(0.98); }
.tr-placeholder { width:100vw; min-height:100vh; background:#000800; display:flex; align-items:center; justify-content:center; }
</style>
