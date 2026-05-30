<template>
  <Transition name="auth-slide">
    <div v-if="show" class="auth-overlay" @click.self="$emit('close')">
      <div class="auth-panel">

        <!-- HEADER -->
        <div class="auth-header">
          <div class="auth-logo">⬡ NEKOZ<span class="logo-z">Z</span></div>
          <button class="auth-close" @click="$emit('close')">✕</button>
        </div>

        <!-- TABS -->
        <div class="auth-tabs">
          <button class="tab-btn" :class="{ active: mode === 'login' }" @click="mode = 'login'; clearError()">
            CONNEXION
          </button>
          <button class="tab-btn" :class="{ active: mode === 'register' }" @click="mode = 'register'; clearError()">
            CRÉER UN COMPTE
          </button>
        </div>

        <!-- FORM -->
        <div class="auth-form">

          <!-- PSEUDO (register only) -->
          <div v-if="mode === 'register'" class="field">
            <label class="field-label">// PSEUDO</label>
            <input
              v-model="pseudo"
              class="field-input"
              type="text"
              placeholder="NekozPlayer"
              maxlength="20"
              @keyup.enter="submit"
            />
          </div>

          <!-- EMAIL -->
          <div class="field">
            <label class="field-label">// EMAIL</label>
            <input
              v-model="email"
              class="field-input"
              type="email"
              placeholder="joueur@email.com"
              @keyup.enter="submit"
            />
          </div>

          <!-- PASSWORD -->
          <div class="field">
            <label class="field-label">// MOT DE PASSE</label>
            <div class="pw-wrap">
              <input
                v-model="password"
                class="field-input"
                :type="showPw ? 'text' : 'password'"
                placeholder="••••••••"
                @keyup.enter="submit"
              />
              <button class="pw-toggle" @click="showPw = !showPw">
                {{ showPw ? '🙈' : '👁' }}
              </button>
            </div>
          </div>

          <!-- ERROR -->
          <Transition name="err-fade">
            <div v-if="error" class="auth-error">⚠ {{ error }}</div>
          </Transition>

          <!-- AVATAR PICKER (register only) -->
          <div v-if="mode === 'register'" class="field">
            <label class="field-label">// AVATAR</label>
            <div class="auth-avatar-grid">
              <div v-for="av in AVATARS.slice(0, 8)" :key="av.id"
                class="auth-avatar-opt"
                :class="{ selected: selectedAvatar === av.id }"
                @click="selectedAvatar = av.id"
              >
                <img :src="avatarSvgToDataUri(av.svg)" class="auth-avatar-img" :alt="av.label"/>
              </div>
            </div>
          </div>

          <!-- SUBMIT -->
          <button class="auth-submit" :disabled="loading" @click="submit">
            <span v-if="loading" class="spinner">⟳</span>
            <span v-else>{{ mode === 'login' ? '▶ SE CONNECTER' : '▶ CRÉER LE COMPTE' }}</span>
          </button>

        </div>

        <!-- FOOTER -->
        <div class="auth-footer">
          {{ mode === 'login' ? 'Pas encore de compte ?' : 'Déjà inscrit ?' }}
          <button class="switch-link" @click="mode = mode === 'login' ? 'register' : 'login'; clearError()">
            {{ mode === 'login' ? 'Créer un compte →' : 'Se connecter →' }}
          </button>
        </div>

      </div>
    </div>
  </Transition>
</template>

<script setup>
import { ref } from 'vue'
import { login, register } from './userStore.js'
import { AVATARS, avatarSvgToDataUri } from './avatars.js'

const props = defineProps({ show: Boolean })
const emit = defineEmits(['close', 'success'])

const mode = ref('login')
const selectedAvatar = ref('cyber_cat')
const email = ref('')
const password = ref('')
const pseudo = ref('')
const showPw = ref(false)
const loading = ref(false)
const error = ref('')

function clearError() { error.value = '' }

async function submit() {
  error.value = ''
  if (!email.value || !password.value) {
    error.value = 'Remplis tous les champs.'
    return
  }
  if (mode.value === 'register' && !pseudo.value.trim()) {
    error.value = 'Choisis un pseudo.'
    return
  }
  loading.value = true
  const res = mode.value === 'login'
    ? await login(email.value, password.value)
    : await register(email.value, password.value, pseudo.value.trim())
  loading.value = false
  if (res.ok) {
    emit('success')
    emit('close')
  } else {
    error.value = res.error
  }
}
</script>

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=Orbitron:wght@700;900&family=Share+Tech+Mono&display=swap');

.auth-overlay {
  position: fixed; inset: 0; z-index: 1000;
  background: rgba(0,0,0,0.85);
  display: flex; align-items: center; justify-content: center;
  backdrop-filter: blur(4px);
}

.auth-panel {
  width: min(420px, 92vw);
  background: #000d1a;
  border: 1px solid #00f2ff44;
  border-radius: 4px;
  padding: 0;
  font-family: 'Share Tech Mono', monospace;
  box-shadow: 0 0 40px #00f2ff22, 0 0 80px #00000088;
  overflow: hidden;
}

.auth-header {
  display: flex; align-items: center; justify-content: space-between;
  padding: 20px 24px 16px;
  border-bottom: 1px solid #00f2ff22;
  background: #000814;
}
.auth-logo {
  font-family: 'Orbitron', sans-serif;
  font-size: 1.1rem; font-weight: 900;
  color: #ffd700;
  letter-spacing: 4px;
}
.logo-z { color: #00f2ff; }
.auth-close {
  background: none; border: 1px solid #333; color: #666;
  width: 28px; height: 28px; cursor: pointer; border-radius: 2px;
  font-size: 0.8rem; transition: all 0.2s;
}
.auth-close:hover { border-color: #ff0055; color: #ff0055; }

.auth-tabs {
  display: flex;
  border-bottom: 1px solid #00f2ff22;
}
.tab-btn {
  flex: 1; padding: 12px;
  background: none; border: none; cursor: pointer;
  font-family: 'Share Tech Mono', monospace;
  font-size: 0.72rem; letter-spacing: 2px;
  color: #444; transition: all 0.2s;
  border-bottom: 2px solid transparent;
}
.tab-btn:hover { color: #00f2ff88; }
.tab-btn.active {
  color: #00f2ff;
  border-bottom-color: #00f2ff;
  background: #00f2ff08;
}

.auth-form {
  padding: 24px;
  display: flex; flex-direction: column; gap: 16px;
}

.field { display: flex; flex-direction: column; gap: 6px; }
.field-label {
  font-size: 0.65rem; letter-spacing: 2px;
  color: #00f2ff88;
}
.field-input {
  background: #000814;
  border: 1px solid #00f2ff33;
  color: #e0f8ff;
  font-family: 'Share Tech Mono', monospace;
  font-size: 0.9rem;
  padding: 10px 12px;
  border-radius: 2px;
  outline: none;
  transition: border-color 0.2s;
  width: 100%;
}
.field-input:focus { border-color: #00f2ff; box-shadow: 0 0 8px #00f2ff22; }
.field-input::placeholder { color: #334; }

.pw-wrap { position: relative; }
.pw-wrap .field-input { padding-right: 40px; }
.pw-toggle {
  position: absolute; right: 10px; top: 50%; transform: translateY(-50%);
  background: none; border: none; cursor: pointer; font-size: 0.9rem;
  opacity: 0.6; transition: opacity 0.2s;
}
.pw-toggle:hover { opacity: 1; }

.auth-error {
  font-size: 0.72rem; letter-spacing: 1px;
  color: #ff4466;
  background: #ff004411;
  border: 1px solid #ff004433;
  padding: 8px 12px;
  border-radius: 2px;
}

.auth-submit {
  margin-top: 4px;
  background: transparent;
  border: 1px solid #00f2ff;
  color: #00f2ff;
  font-family: 'Share Tech Mono', monospace;
  font-size: 0.8rem; letter-spacing: 3px;
  padding: 13px;
  cursor: pointer;
  border-radius: 2px;
  transition: all 0.2s;
  position: relative; overflow: hidden;
}
.auth-submit:hover:not(:disabled) {
  background: #00f2ff;
  color: #000814;
  box-shadow: 0 0 20px #00f2ff66;
}
.auth-submit:disabled { opacity: 0.5; cursor: not-allowed; }

.spinner {
  display: inline-block;
  animation: spin 0.8s linear infinite;
}
@keyframes spin { to { transform: rotate(360deg); } }

.auth-footer {
  padding: 16px 24px 20px;
  text-align: center;
  font-size: 0.7rem; color: #445;
  border-top: 1px solid #00f2ff11;
}
.switch-link {
  background: none; border: none;
  color: #00f2ff88; font-size: 0.7rem;
  cursor: pointer; font-family: 'Share Tech Mono', monospace;
  text-decoration: underline; margin-left: 6px;
}
.switch-link:hover { color: #00f2ff; }

/* Transitions */
.auth-slide-enter-active, .auth-slide-leave-active { transition: all 0.3s ease; }
.auth-slide-enter-from, .auth-slide-leave-to { opacity: 0; transform: scale(0.95); }
.err-fade-enter-active, .err-fade-leave-active { transition: opacity 0.2s; }
.err-fade-enter-from, .err-fade-leave-to { opacity: 0; }

/* AVATAR PICKER in register */
.auth-avatar-grid {
  display: grid; grid-template-columns: repeat(4, 1fr);
  gap: 8px; padding: 4px 0;
}
.auth-avatar-opt {
  aspect-ratio: 1; border: 2px solid rgba(0,242,255,0.15);
  border-radius: 3px; cursor: pointer; transition: all 0.15s;
  display: flex; align-items: center; justify-content: center;
  padding: 6px; background: rgba(0,8,20,0.5);
}
.auth-avatar-opt:hover { border-color: rgba(255,215,0,0.5); background: rgba(255,215,0,0.06); }
.auth-avatar-opt.selected {
  border-color: #ffd700; background: rgba(255,215,0,0.12);
  box-shadow: 0 0 8px rgba(255,215,0,0.2);
}
.auth-avatar-img { width: 100%; height: 100%; image-rendering: pixelated; object-fit: contain; }
</style>
