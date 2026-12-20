<template>
  <div class="auth-menu">
    <!-- Botón Añadir Juego / Libro (Header) -->
    <button
      class="btn-add-game-header"
      @click="openAddHeaderModal"
      :title="activeTab === 'books' ? 'Buscar y añadir libro a la biblioteca' : 'Buscar y añadir videojuego a la biblioteca'"
    >
      <span class="add-icon">➕</span>
      <span class="add-text">{{ activeTab === 'books' ? 'Añadir libro' : 'Añadir juego' }}</span>
    </button>


    <!-- Botón circular de idioma -->
    <button
      class="lang-btn"
      @click="toggleLang"
      :title="currentLang === 'es' ? 'Idioma: Español (Cambiar a English)' : 'Language: English (Switch to Español)'"
    >
      <span class="flag-icon">
        <!-- Bandera España -->
        <svg v-if="currentLang === 'es'" class="flag-svg" viewBox="0 0 36 36">
          <path fill="#C60B1E" d="M36 18c0-4.144-1.401-7.962-3.755-11.021H3.755C1.401 10.038 0 13.856 0 18s1.401 7.962 3.755 11.021h28.49C34.599 25.962 36 22.144 36 18z"/>
          <path fill="#FFC400" d="M.404 12.521h35.192c.621 1.705.964 3.541.964 5.479 0 1.938-.343 3.774-.964 5.479H.404C.143 21.774 0 19.938 0 18c0-1.938.143-3.774.404-5.479z"/>
          <path fill="#C60B1E" d="M32.245 6.979C28.847 2.697 23.743 0 18 0S7.153 2.697 3.755 6.979h28.49zM3.755 29.021C7.153 33.303 12.257 36 18 36s10.847-2.697 14.245-6.979H3.755z"/>
        </svg>

        <!-- Bandera Reino Unido -->
        <svg v-else class="flag-svg" viewBox="0 0 36 36">
          <path fill="#00247D" d="M18 36c9.941 0 18-8.059 18-18S27.941 0 18 0 0 8.059 0 18s8.059 18 18 18z"/>
          <path fill="#FFF" d="M22.062 13.938l12.441-8.295A17.915 17.915 0 0030.344 1.5L18 9.729 5.656 1.5A17.915 17.915 0 001.497 5.643l12.441 8.295L1.5 22.233a17.915 17.915 0 004.156 4.143L18 18.146l12.344 8.23a17.915 17.915 0 004.156-4.143l-12.438-8.295z"/>
          <path fill="#CF142B" d="M35.79 7.026L23.473 15.238h2.825l10.155-6.77A17.906 17.906 0 0035.79 7.026zM26.298 20.762l10.155 6.77c.414-.492.793-1.009 1.137-1.547l-12.417-8.277h-1.125v3.054zM9.702 15.238L-.453 8.468A17.906 17.906 0 00-1.59 10.015l12.417 8.277h1.125v-3.054zm3.007 5.524L2.554 27.532a17.906 17.906 0 002.825 1.442l12.316-8.212h-2.986z"/>
          <path fill="#FFF" d="M14 0v36h8V0h-8zM0 14v8h36v-8H0z"/>
          <path fill="#CF142B" d="M15 0v36h6V0h-6zM0 15v6h36v-6H0z"/>
        </svg>
      </span>
    </button>

    <!-- Menú de Ajustes -->
    <div class="user-info" ref="menuRef">
      <button
        class="settings-btn"
        :class="{ active: menuOpen }"
        @click="toggleMenu"
        :aria-expanded="menuOpen"
        aria-label="Ajustes"
        title="Ajustes"
      >
        <svg class="settings-icon" :class="{ rotated: menuOpen }" xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="12" cy="12" r="3"/>
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>
        </svg>
        <span v-if="driveConnected" class="drive-status-dot" title="Google Drive conectado"></span>
      </button>

      <!-- Dropdown de opciones -->
      <Transition name="dropdown">
        <div v-if="menuOpen" class="user-dropdown">
          <div class="dropdown-section-title">Ajustes</div>

          <!-- Estado de Google Drive + Sincronización rápida -->
          <div class="drive-status-box">
            <div class="drive-status-row">
              <span class="drive-status-label">
                ☁️ Google Drive
              </span>
              <span :class="['drive-pill', driveConnected ? 'drive-pill-on' : 'drive-pill-off']">
                {{ driveConnected ? 'Conectado' : 'Sin conectar' }}
              </span>
            </div>
            <p class="drive-status-meta">
              <template v-if="lastDriveBackup">
                Última copia: {{ formatLastBackup(lastDriveBackup) }}
              </template>
              <template v-else>
                Sin copias recientes registradas
              </template>
            </p>
            <button
              type="button"
              class="drive-quick-sync-btn"
              @click="handleQuickDriveSync"
              :disabled="quickSyncing"
            >
              <span v-if="quickSyncing">⏳ Sincronizando...</span>
              <span v-else-if="driveConnected">🔄 Sincronizar ahora</span>
              <span v-else>🔗 Configurar Google Drive</span>
            </button>
          </div>

          <div class="dropdown-divider"></div>

          <button class="dropdown-item" @click="menuOpen = false; showImportExport = true">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
              <polyline points="17 8 12 3 7 8"/>
              <line x1="12" y1="3" x2="12" y2="15"/>
            </svg>
            <span>Copias de seguridad e importación</span>
          </button>

          <button class="dropdown-item" @click="menuOpen = false; showWhatsNew = true">
            <span>✨</span>
            <span>Novedades (v{{ appVersion }})</span>
          </button>

          <button v-if="!isStandalone" class="dropdown-item" @click="handleInstallApp">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <rect x="5" y="2" width="14" height="20" rx="2" ry="2"/>
              <line x1="12" y1="18" x2="12.01" y2="18"/>
            </svg>
            <span>{{ deferredPrompt ? 'Instalar App ahora' : 'Instalar App en tu dispositivo' }}</span>
          </button>
          <div v-else class="dropdown-item installed-info">
            <span>✅ App instalada en este dispositivo</span>
          </div>
        </div>
      </Transition>
    </div>

    <!-- Modal Añadir Juego (Header) -->
    <Teleport to="body">
      <Transition name="fade">
        <div v-if="showAddGameSearchModal" class="search-modal-overlay" @click.self="showAddGameSearchModal = false">
          <div class="search-modal-card">
            <div class="search-modal-header">
              <h3 class="search-modal-title">➕ Añadir juego a tu biblioteca</h3>
              <button class="close-btn" @click="showAddGameSearchModal = false">✕</button>
            </div>
            <p class="search-modal-subtitle">Busca cualquier videojuego en IGDB para añadirlo a tu colección.</p>
            <div class="search-modal-body">
              <GameSearch @select-game="handleSelectGameFromHeader" @game-added="handleGameAddedFromHeader" />
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>

    <!-- Modal Añadir Libro (Header) -->
    <Teleport to="body">
      <Transition name="fade">
        <div v-if="showAddBookSearchModal" class="search-modal-overlay" @click.self="showAddBookSearchModal = false">
          <div class="search-modal-card">
            <div class="search-modal-header">
              <h3 class="search-modal-title">➕ Añadir libro a tu biblioteca</h3>
              <button class="close-btn" @click="showAddBookSearchModal = false">✕</button>
            </div>
            <p class="search-modal-subtitle">Busca cualquier libro en Google Books para añadirlo a tu colección.</p>
            <div class="search-modal-body">
              <BookSearch @select-book="handleSelectBookFromHeader" @book-added="handleBookAddedFromHeader" />
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>

    <!-- Formulario Detalle Libro -->
    <AddBookModal
      v-if="selectedBookForAdd"
      :book="selectedBookForAdd"
      @close="selectedBookForAdd = null"
      @added="handleBookAddedFromHeader"
    />

    <!-- Formulario Detalle Juego -->
    <AddGameModal
      v-if="selectedGameForAdd"
      :game="selectedGameForAdd"
      @close="selectedGameForAdd = null"
      @added="handleGameAddedFromHeader"
    />

    <!-- Import/Export Modal -->
    <ImportExportModal
      v-if="showImportExport"
      @close="showImportExport = false"
      @done="showImportExport = false; $emit('library-updated')"
    />

    <!-- Novedades de la versión -->
    <WhatsNewModal v-if="showWhatsNew" @close="showWhatsNew = false" />
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue';
import {
  isDriveConnectedInStorage,
  getLastDriveSyncTimestamp,
  getSavedDriveToken,
  requestGoogleDriveAccess,
  uploadDriveBackup,
} from '../lib/googleDrive';
import { getLibraryItems, getBookLibraryItems } from '../lib/localDb';
import { createBackupPayload } from '../lib/backupService';
import { APP_VERSION } from '../lib/changelog';
import ImportExportModal from './ImportExportModal.vue';
import WhatsNewModal from './WhatsNewModal.vue';
import GameSearch from './GameSearch.vue';
import AddGameModal from './AddGameModal.vue';
import BookSearch from './BookSearch.vue';
import AddBookModal from './AddBookModal.vue';

const showImportExport = ref(false);
const showWhatsNew = ref(false);
const appVersion = APP_VERSION;
const activeTab = ref<'games' | 'books'>('games');
const showAddGameSearchModal = ref(false);
const showAddBookSearchModal = ref(false);
const selectedGameForAdd = ref<any>(null);
const selectedBookForAdd = ref<any>(null);

function openAddHeaderModal() {
  if (activeTab.value === 'books') {
    showAddBookSearchModal.value = true;
  } else {
    showAddGameSearchModal.value = true;
  }
}

function handleSelectBookFromHeader(book: any) {
  showAddBookSearchModal.value = false;
  selectedBookForAdd.value = book;
}

function handleBookAddedFromHeader() {
  selectedBookForAdd.value = null;
  showAddBookSearchModal.value = false;
  window.dispatchEvent(new CustomEvent('library-updated'));
}

function updateActiveTab(tab?: string) {
  const current = tab || (typeof localStorage !== 'undefined' ? localStorage.getItem('library_active_tab') : 'games');
  activeTab.value = current === 'books' ? 'books' : 'games';
}

const menuOpen = ref(false);
const menuRef = ref<HTMLElement | null>(null);
const currentLang = ref<'es' | 'en'>('es');
const driveConnected = ref(false);
const lastDriveBackup = ref<string | null>(null);
const quickSyncing = ref(false);

function refreshDriveStatus() {
  if (typeof window === 'undefined') return;
  driveConnected.value = isDriveConnectedInStorage();
  lastDriveBackup.value = getLastDriveSyncTimestamp();
}

function toggleMenu() {
  menuOpen.value = !menuOpen.value;
  if (menuOpen.value) {
    refreshDriveStatus();
  }
}

function formatLastBackup(iso: string): string {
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

async function handleQuickDriveSync() {
  if (!driveConnected.value) {
    menuOpen.value = false;
    showImportExport.value = true;
    return;
  }
  quickSyncing.value = true;
  try {
    let token = getSavedDriveToken();
    if (!token) {
      token = await requestGoogleDriveAccess();
    }
    const [games, books] = await Promise.all([getLibraryItems(), getBookLibraryItems()]);
    const payload = await createBackupPayload(games, books);
    await uploadDriveBackup(token, payload);
    refreshDriveStatus();
  } catch (err: any) {
    alert('⚠️ No se pudo sincronizar con Google Drive: ' + (err?.message || 'Inténtalo de nuevo.'));
  } finally {
    quickSyncing.value = false;
  }
}

function handleSelectGameFromHeader(game: any) {
  showAddGameSearchModal.value = false;
  selectedGameForAdd.value = game;
}

function handleGameAddedFromHeader() {
  selectedGameForAdd.value = null;
  showAddGameSearchModal.value = false;
  window.dispatchEvent(new CustomEvent('library-updated'));
}

function initLang() {
  if (typeof window !== 'undefined') {
    const saved = localStorage.getItem('app_lang') as 'es' | 'en';
    if (saved === 'es' || saved === 'en') {
      currentLang.value = saved;
    }
  }
}

function toggleLang() {
  currentLang.value = currentLang.value === 'es' ? 'en' : 'es';
  localStorage.setItem('app_lang', currentLang.value);
  window.dispatchEvent(new CustomEvent('lang-changed', { detail: currentLang.value }));
}

// Cerrar el menú al clicar fuera
function handleClickOutside(e: MouseEvent) {
  if (menuRef.value && !menuRef.value.contains(e.target as Node)) {
    menuOpen.value = false;
  }
}

const deferredPrompt = ref<any>(null);
const isStandalone = ref(false);

function syncDeferredPrompt() {
  if (typeof window !== 'undefined' && (window as any).__deferredInstallPrompt) {
    deferredPrompt.value = (window as any).__deferredInstallPrompt;
  }
}

async function handleInstallApp() {
  menuOpen.value = false;
  syncDeferredPrompt();

  if (deferredPrompt.value) {
    try {
      await deferredPrompt.value.prompt();
      const choice = await deferredPrompt.value.userChoice;
      if (choice?.outcome === 'accepted') {
        isStandalone.value = true;
      }
    } catch (err) {
      console.warn('Install prompt error:', err);
    } finally {
      deferredPrompt.value = null;
      if (typeof window !== 'undefined') {
        (window as any).__deferredInstallPrompt = null;
      }
    }
  } else {
    const isIos = /iPad|iPhone|iPod/.test(navigator.userAgent) && !(window as any).MSStream;
    if (isIos) {
      alert('📱 Para instalar en tu iPhone / iPad:\n\n1. Toca el botón "Compartir" de Safari (icono de la flecha ⬆️ en la barra inferior).\n2. Selecciona "Añadir a la pantalla de inicio" 📲');
    } else {
      alert('📱 Para instalar esta aplicación:\n\nAbre el menú de tu navegador (icono ⋮ o ⊕ en la barra de direcciones) y pulsa en "Instalar LibraryTracker" o "Añadir a la pantalla de inicio".');
    }
  }
}

function handleBeforeInstallPrompt(e: Event) {
  e.preventDefault();
  deferredPrompt.value = e;
  if (typeof window !== 'undefined') {
    (window as any).__deferredInstallPrompt = e;
  }
}

function handlePwaInstalled() {
  deferredPrompt.value = null;
  isStandalone.value = true;
}

function handleTabChange(e: any) {
  if (e && e.detail) {
    updateActiveTab(e.detail);
  } else {
    updateActiveTab();
  }
}

onMounted(() => {
  initLang();
  updateActiveTab();
  syncDeferredPrompt();
  refreshDriveStatus();

  if (typeof window !== 'undefined') {
    isStandalone.value =
      window.matchMedia?.('(display-mode: standalone)').matches ||
      (window.navigator as any).standalone === true;
  }

  document.addEventListener('click', handleClickOutside);
  window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
  window.addEventListener('pwa-install-available', syncDeferredPrompt);
  window.addEventListener('pwa-installed', handlePwaInstalled);
  window.addEventListener('active-tab-changed', handleTabChange);
});

onUnmounted(() => {
  document.removeEventListener('click', handleClickOutside);
  window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
  window.removeEventListener('pwa-install-available', syncDeferredPrompt);
  window.removeEventListener('pwa-installed', handlePwaInstalled);
  window.removeEventListener('active-tab-changed', handleTabChange);
});
</script>


<style scoped>
.auth-menu {
  display: flex;
  align-items: center;
  gap: 0.625rem;
}

/* ── Botón circular de idioma ─────────────── */
.lang-btn {
  width: 34px;
  height: 34px;
  border-radius: 50%;
  background: var(--color-bg-card);
  border: 1px solid var(--color-border);
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  padding: 0;
  transition: all 0.2s ease;
  user-select: none;
}

.lang-btn:hover {
  border-color: var(--color-accent-primary);
  transform: scale(1.08);
  background: var(--color-bg-secondary);
  box-shadow: 0 0 12px rgba(109, 40, 217, 0.3);
}

.flag-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
}

.flag-svg {
  width: 22px;
  height: 22px;
  border-radius: 50%;
  object-fit: cover;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.3);
}

.user-info {
  position: relative;
  display: flex;
  align-items: center;
}

/* ── Settings gear button ─────────────────── */
.settings-btn {
  position: relative;
  width: 34px;
  height: 34px;
  border-radius: 50%;
  background: var(--color-bg-card);
  border: 1px solid var(--color-border);
  color: var(--color-text-secondary);
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  padding: 0;
  transition: all 0.2s ease;
}

.drive-status-dot {
  position: absolute;
  top: 2px;
  right: 2px;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #10b981;
  border: 1.5px solid var(--color-bg-secondary);
}

.drive-status-box {
  padding: 0.5rem 1rem 0.75rem;
}

.drive-status-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  margin-bottom: 0.25rem;
}

.drive-status-label {
  font-size: 0.8rem;
  font-weight: 600;
  color: var(--color-text-primary);
}

.drive-pill {
  font-size: 0.65rem;
  font-weight: 700;
  padding: 0.1rem 0.45rem;
  border-radius: 9999px;
}

.drive-pill-on {
  background: rgba(16, 185, 129, 0.18);
  color: #34d399;
}

.drive-pill-off {
  background: rgba(148, 163, 184, 0.15);
  color: var(--color-text-muted);
}

.drive-status-meta {
  font-size: 0.72rem;
  color: var(--color-text-muted);
  margin: 0 0 0.55rem;
}

.drive-quick-sync-btn {
  width: 100%;
  padding: 0.42rem 0.75rem;
  border-radius: 8px;
  border: 1px solid rgba(6, 182, 212, 0.35);
  background: rgba(6, 182, 212, 0.12);
  color: var(--color-accent-cyan);
  font-size: 0.78rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.15s ease;
  font-family: var(--font-family-base);
}

.drive-quick-sync-btn:hover:not(:disabled) {
  background: rgba(6, 182, 212, 0.22);
}

.drive-quick-sync-btn:disabled {
  opacity: 0.6;
  cursor: wait;
}

.dropdown-divider {
  height: 1px;
  background: var(--color-border);
  margin: 0.25rem 0;
}

.settings-btn:hover,
.settings-btn.active {
  border-color: var(--color-accent-primary);
  color: var(--color-text-primary);
  background: var(--color-bg-secondary);
  box-shadow: 0 0 12px rgba(109, 40, 217, 0.3);
}

.settings-icon {
  transition: transform 0.25s ease;
}

.settings-icon.rotated {
  transform: rotate(60deg);
}

/* ── Dropdown card ────────────────────────── */
.user-dropdown {
  position: absolute;
  top: calc(100% + 10px);
  right: 0;
  min-width: 240px;
  background: var(--color-bg-secondary);
  border: 1px solid var(--color-border);
  border-radius: 14px;
  box-shadow: 0 16px 48px rgba(0, 0, 0, 0.4), 0 4px 12px rgba(0, 0, 0, 0.2);
  backdrop-filter: blur(12px);
  overflow: hidden;
  padding: 0.375rem 0;
  z-index: 100;
}

.dropdown-section-title {
  font-size: 0.7rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--color-text-muted);
  padding: 0.5rem 1rem 0.35rem;
}

/* Items del menú */
.dropdown-item {
  display: flex;
  align-items: center;
  gap: 0.625rem;
  width: 100%;
  padding: 0.75rem 1rem;
  background: none;
  border: none;
  color: var(--color-text-secondary);
  font-size: 0.875rem;
  font-weight: 500;
  cursor: pointer;
  text-align: left;
  transition: all 0.15s ease;
  font-family: var(--font-family-base);
}

.dropdown-item:hover {
  background: var(--color-bg-card);
  color: var(--color-text-primary);
}

.dropdown-item.danger:hover {
  background: rgba(244, 63, 94, 0.1);
  color: var(--color-accent-rose);
}

/* Animación dropdown */
.dropdown-enter-active,
.dropdown-leave-active {
  transition: opacity 0.15s ease, transform 0.15s ease;
}
.dropdown-enter-from,
.dropdown-leave-to {
  opacity: 0;
  transform: translateY(-8px) scale(0.97);
}


.user-avatar {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: var(--color-accent-primary);
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 700;
  font-size: 0.875rem;
}

.user-name {
  font-size: 0.875rem;
  font-weight: 600;
  color: var(--color-text-primary);
  max-width: 140px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

@media (max-width: 640px) {
  .user-name {
    display: none;
  }
}

.btn-logout {
  background: none;
  border: none;
  color: var(--color-text-muted);
  cursor: pointer;
  padding: 0.25rem;
  display: flex;
  align-items: center;
  transition: color 0.2s;
}

.btn-logout:hover {
  color: var(--color-accent-rose);
}

.btn-login {
  background: var(--color-bg-card);
  border: 1px solid var(--color-border);
  color: var(--color-text-primary);
  padding: 0.375rem 0.875rem;
  border-radius: 8px;
  font-size: 0.8rem;
  font-weight: 600;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 0.375rem;
  transition: all 0.2s ease;
  font-family: var(--font-family-base);
}

.btn-login:hover {
  border-color: var(--color-accent-primary);
  background: var(--color-bg-card-hover);
}

.modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.7);
  backdrop-filter: blur(4px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 300;
  padding: 1rem;
}

.modal-card {
  background: var(--color-bg-secondary);
  border: 1px solid var(--color-border);
  border-radius: 16px;
  width: 100%;
  max-width: 420px;
  padding: 2rem;
  position: relative;
  box-shadow: 0 20px 50px rgba(0, 0, 0, 0.6);
}

.close-btn {
  position: absolute;
  top: 1rem;
  right: 1rem;
  background: none;
  border: none;
  color: var(--color-text-muted);
  font-size: 1.25rem;
  cursor: pointer;
}

.auth-title {
  font-size: 1.35rem;
  font-weight: 800;
  margin-bottom: 0.25rem;
}

.auth-subtitle {
  font-size: 0.85rem;
  color: var(--color-text-secondary);
  margin-bottom: 1.5rem;
}

.auth-form {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 0.375rem;
}

.form-label {
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--color-text-secondary);
  text-transform: uppercase;
}

.auth-submit {
  width: 100%;
  margin-top: 0.5rem;
  height: 2.75rem;
}

.auth-error {
  background: rgba(244, 63, 94, 0.1);
  border: 1px solid rgba(244, 63, 94, 0.3);
  color: var(--color-accent-rose);
  padding: 0.625rem;
  border-radius: 8px;
  font-size: 0.8rem;
}

.auth-success {
  background: rgba(16, 185, 129, 0.1);
  border: 1px solid rgba(16, 185, 129, 0.3);
  color: var(--color-accent-emerald);
  padding: 0.625rem;
  border-radius: 8px;
  font-size: 0.8rem;
}

.auth-toggle {
  margin-top: 1.25rem;
  text-align: center;
  font-size: 0.8rem;
  color: var(--color-text-muted);
  display: flex;
  justify-content: center;
  gap: 0.375rem;
}

.toggle-btn {
  background: none;
  border: none;
  color: var(--color-accent-cyan);
  font-weight: 600;
  cursor: pointer;
}

.toggle-btn:hover {
  text-decoration: underline;
}

.fade-enter-active, .fade-leave-active {
  transition: opacity 0.2s ease;
}
.fade-enter-from, .fade-leave-to {
  opacity: 0;
}

.registration-success {
  text-align: center;
  padding: 1rem 0;
}

.success-icon {
  font-size: 3.5rem;
  margin-bottom: 1rem;
  animation: bounce-in 0.5s ease-out;
}

.success-title {
  font-size: 1.35rem;
  font-weight: 800;
  margin-bottom: 0.75rem;
  color: var(--color-text-primary);
}

.success-body {
  font-size: 0.875rem;
  color: var(--color-text-secondary);
  line-height: 1.6;
}

.success-body strong {
  color: var(--color-accent-cyan);
}

.auth-divider {
  display: flex;
  align-items: center;
  text-align: center;
  margin: 0.75rem 0 0.5rem 0;
  color: var(--color-text-muted);
  font-size: 0.75rem;
}
.auth-divider::before,
.auth-divider::after {
  content: '';
  flex: 1;
  border-bottom: 1px solid var(--color-border);
}
.auth-divider span {
  padding: 0 0.75rem;
}

.btn-google-login {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.625rem;
  width: 100%;
  padding: 0.75rem 1rem;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid var(--color-border);
  border-radius: 12px;
  color: var(--color-text-primary);
  font-size: 0.875rem;
  font-weight: 600;
  font-family: var(--font-family-base);
  cursor: pointer;
  transition: all 0.2s ease;
}
.btn-google-login:hover:not(:disabled) {
  background: rgba(255, 255, 255, 0.1);
  border-color: rgba(255, 255, 255, 0.2);
  transform: translateY(-1px);
}
.btn-google-login:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

@keyframes bounce-in {
  0% { transform: scale(0.5); opacity: 0; }
  70% { transform: scale(1.1); }
  100% { transform: scale(1); opacity: 1; }
}

/* ── Botón Añadir Juego Header ────────────────────────── */
.btn-add-game-header {
  display: flex;
  align-items: center;
  gap: 0.375rem;
  background: linear-gradient(135deg, var(--color-accent-primary), #4f46e5);
  color: white;
  border: none;
  padding: 0.4rem 0.85rem;
  border-radius: 20px;
  font-size: 0.825rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s ease;
  box-shadow: 0 2px 10px rgba(109, 40, 217, 0.35);
  font-family: var(--font-family-base);
  white-space: nowrap;
}

.btn-add-game-header:hover {
  transform: translateY(-1px) scale(1.03);
  box-shadow: 0 4px 16px rgba(109, 40, 217, 0.55);
  background: linear-gradient(135deg, #7c3aed, #6366f1);
}

.add-icon {
  font-size: 0.85rem;
  line-height: 1;
}

@media (max-width: 640px) {
  .btn-add-game-header {
    padding: 0;
    width: 34px;
    height: 34px;
    border-radius: 50%;
    justify-content: center;
  }
  .add-text {
    display: none;
  }
}

/* ── Modal Búsqueda Header ────────────────────────────── */
.search-modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.75);
  backdrop-filter: blur(8px);
  display: flex;
  align-items: flex-start;
  justify-content: center;
  z-index: 300;
  padding: 4rem 1rem 1rem;
}

.search-modal-card {
  background: var(--color-bg-secondary);
  border: 1px solid var(--color-border);
  border-radius: 16px;
  width: 100%;
  max-width: 620px;
  padding: 1.75rem;
  position: relative;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.7), 0 0 30px rgba(109, 40, 217, 0.2);
}

.search-modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 0.25rem;
}

.search-modal-title {
  font-size: 1.2rem;
  font-weight: 800;
  color: var(--color-text-primary);
}

.search-modal-subtitle {
  font-size: 0.85rem;
  color: var(--color-text-secondary);
  margin-bottom: 1.25rem;
}

.search-modal-body {
  position: relative;
}
</style>
