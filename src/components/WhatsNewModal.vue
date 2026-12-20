<template>
  <Teleport to="body">
    <div class="whatsnew-overlay" @click.self="closeModal">
      <div class="whatsnew-card" role="dialog" aria-modal="true" aria-labelledby="whatsnew-title">
        <div class="whatsnew-header">
          <div class="whatsnew-title-wrap">
            <span class="whatsnew-sparkle">✨</span>
            <div>
              <div class="whatsnew-badge-row">
                <span class="whatsnew-version">Versión {{ latest.version }}</span>
                <span class="whatsnew-date">{{ latest.date }}</span>
              </div>
              <h2 id="whatsnew-title" class="whatsnew-title">¡App actualizada!</h2>
            </div>
          </div>
          <button type="button" class="whatsnew-close" @click="closeModal" aria-label="Cerrar">✕</button>
        </div>

        <p class="whatsnew-subtitle">{{ latest.title }}</p>

        <ul class="whatsnew-list">
          <li v-for="(item, idx) in latest.highlights" :key="idx" class="whatsnew-item">
            {{ item }}
          </li>
        </ul>

        <!-- Versiones anteriores (desplegable opcional) -->
        <div v-if="olderReleases.length > 0" class="whatsnew-history">
          <button type="button" class="history-toggle" @click="showHistory = !showHistory">
            {{ showHistory ? '▾ Ocultar versiones anteriores' : '▸ Ver versiones anteriores' }}
          </button>

          <div v-if="showHistory" class="history-list">
            <div v-for="rel in olderReleases" :key="rel.version" class="history-entry">
              <div class="history-entry-header">
                <strong>v{{ rel.version }}</strong> — {{ rel.title }}
                <span class="history-date">({{ rel.date }})</span>
              </div>
              <ul class="history-bullets">
                <li v-for="(h, i) in rel.highlights" :key="i">{{ h }}</li>
              </ul>
            </div>
          </div>
        </div>

        <div class="whatsnew-footer">
          <button type="button" class="btn-primary whatsnew-ok-btn" @click="closeModal">
            ¡Entendido!
          </button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';
import { CHANGELOG, getLatestRelease, markUpdateAsSeen } from '../lib/changelog';

const emit = defineEmits<{
  (e: 'close'): void;
}>();

const latest = computed(() => getLatestRelease());
const olderReleases = computed(() => CHANGELOG.slice(1));
const showHistory = ref(false);

function closeModal() {
  markUpdateAsSeen();
  emit('close');
}
</script>

<style scoped>
.whatsnew-overlay {
  position: fixed;
  inset: 0;
  z-index: 1350;
  background: rgba(0, 0, 0, 0.78);
  backdrop-filter: blur(6px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1rem;
  animation: fade-in 0.2s ease-out;
}

.whatsnew-card {
  width: 100%;
  max-width: 520px;
  max-height: 88vh;
  overflow-y: auto;
  background: var(--color-bg-secondary);
  border: 1px solid var(--color-border);
  border-radius: 18px;
  padding: 1.5rem;
  box-shadow: 0 24px 64px rgba(0, 0, 0, 0.6);
}

.whatsnew-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 1rem;
  margin-bottom: 0.75rem;
}

.whatsnew-title-wrap {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.whatsnew-sparkle {
  font-size: 1.85rem;
  line-height: 1;
}

.whatsnew-badge-row {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin-bottom: 0.2rem;
}

.whatsnew-version {
  font-size: 0.7rem;
  font-weight: 700;
  padding: 0.15rem 0.55rem;
  border-radius: 9999px;
  background: rgba(124, 58, 237, 0.22);
  border: 1px solid rgba(124, 58, 237, 0.45);
  color: #c4b5fd;
}

.whatsnew-date {
  font-size: 0.72rem;
  color: var(--color-text-muted);
}

.whatsnew-title {
  font-size: 1.25rem;
  font-weight: 800;
  margin: 0;
  color: var(--color-text-primary);
}

.whatsnew-close {
  background: none;
  border: none;
  color: var(--color-text-muted);
  font-size: 1.15rem;
  cursor: pointer;
  padding: 0.2rem 0.4rem;
  border-radius: 6px;
}

.whatsnew-close:hover {
  color: var(--color-text-primary);
  background: var(--color-bg-card);
}

.whatsnew-subtitle {
  font-size: 0.9rem;
  color: var(--color-text-secondary);
  margin: 0 0 1rem;
}

.whatsnew-list {
  list-style: none;
  padding: 0;
  margin: 0 0 1.15rem;
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
}

.whatsnew-item {
  font-size: 0.86rem;
  line-height: 1.45;
  color: var(--color-text-primary);
  background: var(--color-bg-card);
  border: 1px solid var(--color-border);
  border-radius: 10px;
  padding: 0.65rem 0.85rem;
}

.whatsnew-history {
  margin-bottom: 1.15rem;
}

.history-toggle {
  background: none;
  border: none;
  color: var(--color-accent-cyan);
  font-size: 0.8rem;
  font-weight: 600;
  cursor: pointer;
  padding: 0.25rem 0;
  font-family: var(--font-family-base);
}

.history-list {
  margin-top: 0.6rem;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.history-entry {
  padding: 0.75rem 0.9rem;
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.02);
  border: 1px solid var(--color-border);
}

.history-entry-header {
  font-size: 0.82rem;
  color: var(--color-text-primary);
  margin-bottom: 0.4rem;
}

.history-date {
  color: var(--color-text-muted);
  font-size: 0.74rem;
}

.history-bullets {
  margin: 0;
  padding-left: 1.1rem;
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  font-size: 0.78rem;
  color: var(--color-text-secondary);
}

.whatsnew-footer {
  display: flex;
  justify-content: flex-end;
}

.whatsnew-ok-btn {
  width: 100%;
  padding: 0.65rem 1.25rem;
  font-weight: 700;
}
</style>
