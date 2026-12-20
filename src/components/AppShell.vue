<template>
  <div class="app-shell">
    <!-- Banner discreto de copia más reciente en Google Drive -->
    <div v-if="newerDriveBackup" class="drive-sync-banner" role="status">
      <div class="drive-sync-info">
        <span class="drive-sync-icon">☁️</span>
        <span>
          Hay una copia más reciente en Google Drive
          <strong v-if="newerDriveBackup.createdTime">({{ formatSyncDate(newerDriveBackup.createdTime) }})</strong>
        </span>
      </div>
      <div class="drive-sync-actions">
        <button class="drive-sync-btn" @click="syncFromDrive" :disabled="syncingFromDrive">
          {{ syncingFromDrive ? 'Sincronizando...' : 'Sincronizar ahora' }}
        </button>
        <button class="drive-sync-dismiss" @click="newerDriveBackup = null" title="Ocultar aviso" aria-label="Ocultar aviso">
          ✕
        </button>
      </div>
    </div>

    <!-- Selector Global: Videojuegos | Libros -->
    <div class="mode-tabs-container">
      <button
        :class="['mode-tab', { active: activeTab === 'games' }]"
        @click="setTab('games')"
      >
        <span>🎮</span> Videojuegos
      </button>
      <button
        :class="['mode-tab', { active: activeTab === 'books' }]"
        @click="setTab('books')"
      >
        <span>📚</span> Libros
      </button>
    </div>

    <!-- Sección Videojuegos -->
    <template v-if="activeTab === 'games'">
      <section class="section">
        <StatsDashboard
          ref="statsRef"
          @select-status="handleGameStatusSelect"
          @select-format="handleGameFormatSelect"
          @select-platform="handleGamePlatformSelect"
          @select-genre="handleGameGenreSelect"
          @select-year="handleGameYearSelect"
        />
      </section>

      <div class="divider"></div>

      <section ref="gamesSectionRef" class="section">
        <h2 class="section-title"><span>🎮</span> Mi Biblioteca de Videojuegos</h2>
        <LibraryGrid ref="gridRef" />
      </section>
    </template>

    <!-- Sección Libros -->
    <template v-else>
      <section class="section">
        <BookStatsDashboard ref="bookStatsRef" @select-status="handleBookStatusSelect" />
      </section>

      <div class="divider"></div>

      <section ref="booksSectionRef" class="section">
        <h2 class="section-title"><span>📚</span> Mi Biblioteca de Libros</h2>
        <BookGrid ref="bookGridRef" />
      </section>
    </template>

    <!-- Toast de actualización de versión disponible -->
    <div v-if="updateAvailable" class="update-toast">
      <span class="update-toast-text">🚀 Nueva versión disponible</span>
      <button @click="applyUpdate" class="update-toast-btn">Actualizar ahora</button>
    </div>

    <!-- Modal de Novedades al actualizar -->
    <WhatsNewModal v-if="showWhatsNew" @close="showWhatsNew = false" />

    <!-- Botón Volver Arriba -->
    <ScrollToTop />
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue';
import { requestPersistentStorage } from '../lib/localDb';
import { checkNewerDriveBackup, restoreDriveBackupById, type DriveBackupFile } from '../lib/googleDrive';
import { hasUnseenUpdate } from '../lib/changelog';
import LibraryGrid from './LibraryGrid.vue';
import StatsDashboard from './StatsDashboard.vue';
import BookGrid from './BookGrid.vue';
import BookStatsDashboard from './BookStatsDashboard.vue';
import ScrollToTop from './ScrollToTop.vue';
import WhatsNewModal from './WhatsNewModal.vue';

const activeTab = ref<'games' | 'books'>('games');

function setTab(tab: 'games' | 'books') {
  activeTab.value = tab;
  if (typeof localStorage !== 'undefined') {
    localStorage.setItem('library_active_tab', tab);
    window.dispatchEvent(new CustomEvent('active-tab-changed', { detail: tab }));
  }
}

const gridRef = ref<any>(null);
const statsRef = ref<any>(null);
const bookGridRef = ref<any>(null);
const bookStatsRef = ref<any>(null);
const gamesSectionRef = ref<HTMLElement | null>(null);
const booksSectionRef = ref<HTMLElement | null>(null);

function handleGameStatusSelect(status: string) {
  gridRef.value?.setStatusFilter(status);
  gamesSectionRef.value?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function handleGameFormatSelect(format: 'physical' | 'digital' | 'want_physical') {
  gridRef.value?.setFormatFilter(format);
  gamesSectionRef.value?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function handleGamePlatformSelect(platform: string) {
  gridRef.value?.setPlatformFilter(platform);
  gamesSectionRef.value?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function handleGameGenreSelect(genre: string) {
  gridRef.value?.setGenreFilter(genre);
  gamesSectionRef.value?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function handleGameYearSelect(year: string) {
  gridRef.value?.setYearFilter(year);
  gamesSectionRef.value?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function handleBookStatusSelect(status: string) {
  bookGridRef.value?.setStatusFilter(status);
  booksSectionRef.value?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function refreshAll() {
  gridRef.value?.refresh();
  statsRef.value?.refresh();
  bookGridRef.value?.refresh();
  bookStatsRef.value?.refresh();
}

const updateAvailable = ref(false);
const showWhatsNew = ref(false);
const newerDriveBackup = ref<DriveBackupFile | null>(null);
const syncingFromDrive = ref(false);

function formatSyncDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat('es-ES', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

async function syncFromDrive() {
  if (!newerDriveBackup.value || syncingFromDrive.value) return;
  syncingFromDrive.value = true;
  try {
    await restoreDriveBackupById(newerDriveBackup.value);
    newerDriveBackup.value = null;
    refreshAll();
  } catch (err: any) {
    alert('⚠️ No se pudo sincronizar desde Google Drive: ' + (err?.message || 'Inténtalo de nuevo.'));
  } finally {
    syncingFromDrive.value = false;
  }
}

const applyUpdate = () => {
  if (typeof window !== 'undefined') {
    window.location.reload();
  }
};

function handleUpdateAvailable() {
  updateAvailable.value = true;
}

onMounted(() => {
  requestPersistentStorage().catch(() => {});

  if (hasUnseenUpdate()) {
    showWhatsNew.value = true;
  }

  if (typeof localStorage !== 'undefined') {
    const savedTab = localStorage.getItem('library_active_tab');
    if (savedTab === 'books' || savedTab === 'games') {
      setTab(savedTab);
    } else {
      setTab('games');
    }
  }

  window.addEventListener('app-update-available', handleUpdateAvailable);
  window.addEventListener('library-updated', refreshAll);

  // Comprobar silenciosamente si hay una copia más reciente en Google Drive
  checkNewerDriveBackup()
    .then((file) => {
      if (file) newerDriveBackup.value = file;
    })
    .catch(() => {});
});

onUnmounted(() => {
  window.removeEventListener('app-update-available', handleUpdateAvailable);
  window.removeEventListener('library-updated', refreshAll);
});
</script>

<style scoped>
.app-shell {
  width: 100%;
}

.drive-sync-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  flex-wrap: wrap;
  padding: 0.75rem 1.1rem;
  margin-bottom: 1.25rem;
  background: linear-gradient(135deg, rgba(6, 182, 212, 0.12), rgba(124, 58, 237, 0.14));
  border: 1px solid rgba(6, 182, 212, 0.35);
  border-radius: 12px;
  font-size: 0.875rem;
  color: var(--color-text-primary);
  animation: slide-up 0.35s ease-out;
}

.drive-sync-info {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.drive-sync-icon {
  font-size: 1.1rem;
}

.drive-sync-actions {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.drive-sync-btn {
  background: linear-gradient(135deg, var(--color-accent-cyan), var(--color-accent-primary));
  color: #ffffff;
  border: none;
  padding: 0.45rem 0.9rem;
  border-radius: 8px;
  font-size: 0.8rem;
  font-weight: 700;
  cursor: pointer;
  transition: transform 0.15s ease, opacity 0.15s ease;
  font-family: var(--font-family-base);
}

.drive-sync-btn:hover:not(:disabled) {
  transform: translateY(-1px);
}

.drive-sync-btn:disabled {
  opacity: 0.65;
  cursor: wait;
}

.drive-sync-dismiss {
  background: transparent;
  border: none;
  color: var(--color-text-muted);
  cursor: pointer;
  font-size: 0.95rem;
  padding: 0.25rem 0.4rem;
  border-radius: 6px;
}

.drive-sync-dismiss:hover {
  color: var(--color-text-primary);
  background: rgba(255, 255, 255, 0.08);
}

.divider {
  height: 1px;
  background: linear-gradient(90deg, transparent, var(--color-border), transparent);
  margin: 2rem 0;
}

.section {
  padding: 1rem 0;
}

.section-title {
  font-size: 1.5rem;
  font-weight: 700;
  margin-bottom: 1.5rem;
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.mode-tabs-container {
  display: flex;
  justify-content: center;
  gap: 0.5rem;
  margin-bottom: 1.5rem;
  background: var(--color-bg-secondary);
  padding: 0.375rem;
  border-radius: 9999px;
  border: 1px solid var(--color-border);
  max-width: 320px;
  margin-left: auto;
  margin-right: auto;
}

.mode-tab {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  padding: 0.55rem 1.25rem;
  border-radius: 9999px;
  border: none;
  background: transparent;
  color: var(--color-text-secondary);
  font-weight: 600;
  font-size: 0.95rem;
  cursor: pointer;
  transition: all 0.25s ease;
  font-family: var(--font-family-base);
}

.mode-tab:hover {
  color: var(--color-text-primary);
}

.mode-tab.active {
  background: var(--color-accent-primary);
  color: white;
  box-shadow: 0 4px 12px rgba(109, 40, 217, 0.3);
}

.update-toast {
  position: fixed;
  bottom: 1.5rem;
  right: 1.5rem;
  z-index: 9999;
  background: var(--color-bg-secondary);
  border: 1px solid var(--color-accent-primary);
  border-radius: 12px;
  padding: 0.75rem 1.25rem;
  display: flex;
  align-items: center;
  gap: 1rem;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.6), 0 0 20px var(--color-accent-glow);
  animation: slide-up 0.4s ease-out;
}

.update-toast-text {
  font-size: 0.9rem;
  font-weight: 600;
  color: var(--color-text-primary);
}

.update-toast-btn {
  background: linear-gradient(135deg, var(--color-accent-primary), var(--color-accent-secondary));
  color: white;
  border: none;
  padding: 0.4rem 0.85rem;
  border-radius: 8px;
  font-size: 0.85rem;
  font-weight: 700;
  cursor: pointer;
  transition: transform 0.15s ease;
}

.update-toast-btn:hover {
  transform: scale(1.04);
}

@media (max-width: 640px) {
  .update-toast {
    left: 1rem;
    right: 1rem;
    bottom: 1rem;
    justify-content: space-between;
  }
}
</style>
