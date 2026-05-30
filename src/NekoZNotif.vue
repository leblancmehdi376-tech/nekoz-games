<template>
  <Teleport to="body">
    <div class="notif-container">
      <TransitionGroup name="notif-slide">
        <div
          v-for="n in notifications"
          :key="n.id"
          class="notif"
          :class="[n.type, n.leaving ? 'leaving' : '']"
          @click="dismiss(n.id)"
        >
          <span class="notif-icon">{{ n.icon }}</span>
          <div class="notif-body">
            <span class="notif-title">{{ n.title }}</span>
            <span v-if="n.sub" class="notif-sub">{{ n.sub }}</span>
          </div>
          <div class="notif-bar">
            <div class="notif-bar-fill" :style="{ animationDuration: n.duration + 'ms' }"></div>
          </div>
        </div>
      </TransitionGroup>
    </div>
  </Teleport>
</template>

<script setup>
import { ref } from 'vue'

const notifications = ref([])
let idCounter = 0

function push(notif) {
  const id = ++idCounter
  const n = {
    id,
    icon: notif.icon || '◈',
    title: notif.title || '',
    sub: notif.sub || '',
    type: notif.type || 'info',   // info | success | warning | rank | record
    duration: notif.duration || 4000,
    leaving: false,
  }
  notifications.value.push(n)
  setTimeout(() => dismiss(id), n.duration)
}

function dismiss(id) {
  const n = notifications.value.find(x => x.id === id)
  if (!n) return
  n.leaving = true
  setTimeout(() => {
    notifications.value = notifications.value.filter(x => x.id !== id)
  }, 350)
}

// Expose push so parent can call it
defineExpose({ push })
</script>

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=Share+Tech+Mono&display=swap');

.notif-container {
  position: fixed; top: 20px; right: 20px; z-index: 9000;
  display: flex; flex-direction: column; gap: 10px;
  pointer-events: none;
  width: min(320px, 90vw);
}

.notif {
  background: #000d1a; border-left: 3px solid currentColor;
  padding: 12px 14px 16px; position: relative; overflow: hidden;
  display: flex; align-items: flex-start; gap: 12px;
  pointer-events: all; cursor: pointer;
  font-family: 'Share Tech Mono', monospace;
  box-shadow: 0 4px 24px rgba(0,0,0,0.5);
  clip-path: polygon(0 0, 100% 0, calc(100% - 8px) 100%, 0 100%);
}
.notif.info    { color: #00f2ff; background: #000d1a; border-color: #00f2ff66; }
.notif.success { color: #44ff88; background: #001a0d; border-color: #44ff8866; }
.notif.warning { color: #ffcc44; background: #1a1000; border-color: #ffcc4466; }
.notif.rank    { color: #ff00ff; background: #0d001a; border-color: #ff00ff66; }
.notif.record  { color: #ffcc44; background: #1a1000; border-color: #ffcc44; box-shadow: 0 0 20px #ffcc4422; }

.notif-icon { font-size: 1.3rem; flex-shrink: 0; margin-top: 1px; }
.notif-body { flex: 1; display: flex; flex-direction: column; gap: 3px; }
.notif-title { font-size: 0.8rem; letter-spacing: 1px; color: inherit; }
.notif-sub { font-size: 0.65rem; color: currentColor; opacity: 0.6; letter-spacing: 1px; }

/* Progress bar */
.notif-bar {
  position: absolute; bottom: 0; left: 0; right: 0; height: 2px;
  background: rgba(255,255,255,0.05);
}
.notif-bar-fill {
  height: 100%; background: currentColor; opacity: 0.4;
  animation: shrink linear forwards;
}
@keyframes shrink { from { width: 100%; } to { width: 0%; } }

/* Transitions */
.notif-slide-enter-active { transition: all 0.3s ease; }
.notif-slide-leave-active  { transition: all 0.3s ease; }
.notif-slide-enter-from { opacity: 0; transform: translateX(40px); }
.notif-slide-leave-to   { opacity: 0; transform: translateX(40px); }
.notif.leaving { opacity: 0; transform: translateX(40px); transition: all 0.3s ease; }
</style>
