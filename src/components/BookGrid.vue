<template>
  <div class="book-library-section">
    <!-- Filters Bar -->
    <div class="filters-bar">

      <!-- ── Status Tabs ─── -->
      <div class="filter-tabs">
        <button
          v-for="tab in statusTabs"
          :key="tab.value"
          :class="['filter-tab', { active: activeFilter === tab.value }]"
          @click="activeFilter = tab.value"
        >
          <span>{{ tab.icon }}</span>
          <span>{{ tab.label }}</span>
          <span class="tab-count">{{ getCountForStatus(tab.value) }}</span>
        </button>
      </div>

      <!-- ── Mobile Filter Select ─── -->
      <div class="filter-row-mobile">
        <select v-model="activeFilter" class="input-field filter-select-mobile">
          <option v-for="tab in statusTabs" :key="tab.value" :value="tab.value">
            {{ tab.icon }} {{ tab.label }} ({{ getCountForStatus(tab.value) }})
          </option>
        </select>

        <select v-model="selectedFormat" class="input-field filter-select-mobile">
          <option value="all">📖 Formato (Todos)</option>
          <option value="Físico">📖 Físico</option>
          <option value="Ebook">📱 Ebook</option>
          <option value="Audiolibro">🎧 Audiolibro</option>
        </select>

        <select v-model="sortBy" class="input-field filter-select-mobile">
          <option value="recent">⚡ Recientes</option>
          <option value="title">🔤 A-Z</option>
          <option value="rating">⭐ Puntuación</option>
          <option value="pages">📄 Páginas</option>
        </select>

        <button
          class="btn-sort-order"
          @click="sortOrder = sortOrder === 'asc' ? 'desc' : 'asc'"
          :title="sortOrder === 'asc' ? 'Orden ascendente' : 'Orden descendente'"
        >
          {{ sortOrder === 'asc' ? '↑' : '↓' }}
        </button>
      </div>

      <!-- ── Desktop Filter Controls ─── -->
      <div class="filter-controls">
        <div class="filter-search-wrapper">
          <input
            v-model="localSearch"
            type="text"
            class="input-field filter-search"
            placeholder="Filtrar por título o autor..."
          />
          <button
            v-if="localSearch"
            class="clear-search-btn"
            @click="localSearch = ''"
            title="Limpiar búsqueda"
          >
            ✕
          </button>
        </div>

        <!-- Selector de Formato -->
        <select v-model="selectedFormat" class="input-field filter-select">
          <option value="all">📖 Todos los formatos</option>
          <option value="Físico">📖 Físico (Papel)</option>
          <option value="Ebook">📱 Ebook / Kindle</option>
          <option value="Audiolibro">🎧 Audiolibro</option>
        </select>

        <!-- Selector de Criterio de Ordenación -->
        <select v-model="sortBy" class="input-field filter-select">
          <option value="recent">⚡ Predeterminado (Más recientes)</option>
          <option value="finish_date">🏁 Fecha de compleción</option>
          <option value="title">Título A-Z</option>
          <option value="rating">Mejor valorados</option>
          <option value="pages">Número de páginas</option>
        </select>

        <button
          class="btn-sort-order"
          @click="sortOrder = sortOrder === 'asc' ? 'desc' : 'asc'"
          :title="sortOrder === 'asc' ? 'Orden ascendente' : 'Orden descendente'"
        >
          {{ sortOrder === 'asc' ? '↑' : '↓' }}
        </button>
      </div>

      <!-- ── Barra de utilidades: Vista, Edición en lote, Ruleta Lectura ─── -->
      <div class="library-toolbar">
        <div class="toolbar-left">
          <div class="view-toggle" role="group" aria-label="Modo de vista">
            <button
              type="button"
              :class="['view-toggle-btn', { active: viewMode === 'grid' }]"
              @click="setViewMode('grid')"
              title="Vista cuadrícula de carátulas"
            >
              ⊞ Carátulas
            </button>
            <button
              type="button"
              :class="['view-toggle-btn', { active: viewMode === 'list' }]"
              @click="setViewMode('list')"
              title="Vista lista compacta"
            >
              ☰ Lista
            </button>
          </div>

          <button
            type="button"
            :class="['toolbar-btn', { active: bulkMode }]"
            @click="toggleBulkMode"
            title="Seleccionar varios libros para editar en lote"
          >
            ☑️ {{ bulkMode ? 'Salir de selección' : 'Edición en lote' }}
          </button>
        </div>

        <button
          type="button"
          class="toolbar-btn toolbar-btn-roulette"
          @click="openReadingRoulette"
          :disabled="items.length === 0"
          title="Elige al azar un libro pendiente para empezar hoy"
        >
          🎲 ¿Qué leo hoy?
        </button>
      </div>

      <!-- ── Barra de Edición en Lote ─── -->
      <div v-if="bulkMode" class="bulk-bar">
        <div class="bulk-bar-info">
          <strong>{{ selectedIds.size }}</strong> seleccionado(s)
          <button type="button" class="bulk-link-btn" @click="selectAllFiltered">
            Seleccionar todos ({{ filteredItems.length }})
          </button>
          <button v-if="selectedIds.size > 0" type="button" class="bulk-link-btn" @click="clearSelection">
            Deseleccionar
          </button>
        </div>
        <div class="bulk-bar-actions">
          <button type="button" class="bulk-action-btn" :disabled="selectedIds.size === 0 || bulkUpdating" @click="applyBulkBookUpdate({ format: 'Físico' })">
            📖 Físico
          </button>
          <button type="button" class="bulk-action-btn" :disabled="selectedIds.size === 0 || bulkUpdating" @click="applyBulkBookUpdate({ format: 'Ebook' })">
            📱 Ebook
          </button>
          <button type="button" class="bulk-action-btn" :disabled="selectedIds.size === 0 || bulkUpdating" @click="applyBulkBookUpdate({ format: 'Audiolibro' })">
            🎧 Audiolibro
          </button>
          <button type="button" class="bulk-action-btn" :disabled="selectedIds.size === 0 || bulkUpdating" @click="applyBulkBookUpdate({ status: 'Leído' })">
            ✅ Marcar Leído
          </button>
          <button type="button" class="bulk-action-btn bulk-danger" :disabled="selectedIds.size === 0 || bulkUpdating" @click="deleteSelectedBulk">
            🗑️ Eliminar
          </button>
        </div>
      </div>
    </div>

    <!-- Vista Lista Compacta -->
    <div v-if="viewMode === 'list'" class="library-list">
      <div
        v-for="item in displayedItems"
        :key="item.id"
        :class="['list-row', 'card', { 'is-selected': selectedIds.has(item.id), 'is-masterpiece': item.rating === 5 }]"
        @click="bulkMode ? toggleSelectItem(item.id) : null"
      >
        <input
          v-if="bulkMode"
          type="checkbox"
          class="bulk-checkbox"
          :checked="selectedIds.has(item.id)"
          @click.stop="toggleSelectItem(item.id)"
        />
        <img v-if="item.book.cover_url" :src="item.book.cover_url" :alt="item.book.title" class="list-thumb" loading="lazy" />
        <div v-else class="list-thumb-placeholder">📖</div>

        <div class="list-main">
          <div class="list-title-row">
            <span class="list-title">{{ item.book.title }}</span>
            <span v-if="getRunBadgeInfo(item)" class="badge run-badge-inline">🔁 {{ getRunBadgeInfo(item)?.badgeText }}</span>
          </div>
          <div class="list-sub">
            <span v-if="item.book.authors.length">{{ item.book.authors.join(', ') }}</span>
            <span> · {{ formatIcon(item.format) }} {{ item.format }}</span>
            <span v-if="item.status === 'Leyendo' && item.total_pages > 0"> · {{ item.current_page }}/{{ item.total_pages }} pág.</span>
            <span v-else-if="item.finish_date"> · 🏁 {{ formatDateShort(item.finish_date) }}</span>
            <span v-if="item.status === 'Deseado' && item.expected_release_date"> · 📅 Sale: {{ formatDateShort(item.expected_release_date) }}</span>
          </div>
        </div>

        <div class="list-badges">
          <span :class="['badge', `badge-${statusCss(item.status)}`]">{{ statusIcon(item.status) }} {{ item.status }}</span>
          <span v-if="item.rating" class="list-rating">⭐ {{ item.rating }}/5</span>
        </div>

        <div v-if="!bulkMode" class="list-actions">
          <button
            v-if="item.status === 'Leyendo'"
            class="quick-page-btn"
            title="Sumar 10 páginas"
            @click.stop="incrementPages(item, 10)"
          >+10</button>
          <button class="action-btn edit-btn" title="Editar lectura" @click="openEdit(item)">✏️</button>
          <button class="action-btn delete-btn" title="Eliminar libro" @click="deleteItem(item.id)">🗑️</button>
        </div>
      </div>
    </div>

    <!-- Book Grid -->
    <TransitionGroup v-else name="grid" tag="div" class="library-grid">
      <div
        v-for="item in displayedItems"
        :key="item.id"
        :class="['book-card card', { 'is-masterpiece': item.rating === 5, 'is-selected': selectedIds.has(item.id), 'bulk-selectable': bulkMode }]"
        @click="bulkMode ? toggleSelectItem(item.id) : null"
      >
        <input
          v-if="bulkMode"
          type="checkbox"
          class="bulk-checkbox card-bulk-checkbox"
          :checked="selectedIds.has(item.id)"
          @click.stop="toggleSelectItem(item.id)"
        />
        <!-- Cover -->
        <div class="card-cover-wrapper">
          <img
            v-if="item.book.cover_url"
            :src="item.book.cover_url"
            :alt="item.book.title"
            class="card-cover"
            loading="lazy"
          />
          <div v-else class="card-cover-placeholder">📖</div>

          <span :class="['badge', `badge-${statusCss(item.status)}`]" class="card-badge">
            <span>{{ statusIcon(item.status) }}</span>
            <span>{{ item.status }}</span>
          </span>

          <!-- Re-read badge -->
          <span v-if="getRunBadgeInfo(item)" class="badge run-badge" :title="'Tienes ' + (getRunBadgeInfo(item)?.totalCount || 0) + ' lectura(s) registrada(s) de este libro'">
            🔁 {{ getRunBadgeInfo(item)?.badgeText }}
          </span>

          <span class="badge format-badge">
            {{ formatIcon(item.format) }} {{ item.format }}
          </span>
        </div>

        <!-- Info -->
        <div class="card-info">
          <h3 class="card-title">{{ item.book.title }}</h3>
          <p class="card-meta">
            <span v-if="item.book.authors.length">{{ item.book.authors.join(', ') }}</span>
            <span v-if="item.book.published_year"> · {{ item.book.published_year }}</span>
          </p>

          <!-- Reading Progress Bar + Quick Page Buttons -->
          <div v-if="item.status === 'Leyendo'" class="progress-bar-wrapper">
            <template v-if="item.total_pages > 0">
              <div class="progress-info">
                <span>{{ item.current_page }} / {{ item.total_pages }} pág.</span>
                <span>{{ Math.round((item.current_page / item.total_pages) * 100) }}%</span>
              </div>
              <div class="progress-track">
                <div
                  class="progress-fill"
                  :style="{ width: `${Math.min((item.current_page / item.total_pages) * 100, 100)}%` }"
                ></div>
              </div>
            </template>
            <div v-else class="progress-info">
              <span>Página {{ item.current_page }}</span>
            </div>
            <div class="quick-pages-row" @click.stop>
              <button type="button" class="quick-page-btn" @click="incrementPages(item, 10)" title="Añadir 10 páginas">+10 pág.</button>
              <button type="button" class="quick-page-btn" @click="incrementPages(item, 25)" title="Añadir 25 páginas">+25 pág.</button>
            </div>
          </div>

          <!-- Wishlist info (when Deseado) -->
          <div v-else-if="item.status === 'Deseado' && (item.expected_release_date || item.target_price)" class="wishlist-info">
            <span v-if="item.expected_release_date" class="wishlist-tag">📅 {{ formatDateShort(item.expected_release_date) }}</span>
            <span v-if="item.target_price" class="wishlist-tag">💶 ≤ {{ item.target_price }}€</span>
          </div>

          <p v-else-if="item.finish_date" class="finish-date-row" title="Fecha de fin de lectura">
            🏁 <span class="finish-date-tag">{{ formatDateShort(item.finish_date) }}</span>
          </p>

          <!-- Stars -->
          <div v-if="item.rating" class="card-rating" :title="`${item.rating}/5 — ${getRatingLabel(item.rating)}`">
            <span v-for="s in 5" :key="s" :class="['star-small', { filled: s <= item.rating }]" :title="`${s} - ${getRatingLabel(s)}`">★</span>
          </div>

          <!-- Lent to badge -->
          <div v-if="item.status === 'Prestado' && item.lent_to" class="lent-info">
            🤝 {{ item.lent_to }}
          </div>
        </div>

        <!-- Actions -->
        <div class="card-actions">
          <button class="action-btn replay-btn" title="Registrar otra lectura / relectura" @click="openNewRun(item)">
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
              <path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67"/>
            </svg>
          </button>
          <button class="action-btn edit-btn" title="Editar lectura" @click="openEdit(item)">
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
              <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
              <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
            </svg>
          </button>
          <button class="action-btn delete-btn" title="Eliminar libro" @click="deleteItem(item.id)">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
              <path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>
            </svg>
          </button>
        </div>
      </div>
    </TransitionGroup>


    <!-- Empty State -->
    <div v-if="filteredItems.length === 0 && !loading" class="empty-state">
      <span style="font-size: 3rem;">📚</span>
      <h3>No se encontraron libros</h3>
      <p v-if="activeFilter !== 'all'">No tienes libros con estado "{{ activeFilter }}".</p>
      <p v-else>Usa el buscador de arriba para encontrar y añadir tus lecturas.</p>
    </div>

    <!-- Edit Modal -->
    <AddBookModal
      v-if="editingItem"
      :book="editingItem.book"
      :existing-item="editingItem"
      @close="editingItem = null"
      @updated="handleUpdated"
    />

    <!-- Add New Reading Run Modal -->
    <AddBookModal
      v-if="addingNewRunBook"
      :book="addingNewRunBook"
      @close="addingNewRunBook = null"
      @added="handleNewRunAdded"
    />

    <!-- Ruleta "¿Qué leo hoy?" -->
    <Teleport to="body">
      <div v-if="showRouletteModal" class="roulette-overlay" @click.self="showRouletteModal = false">
        <div class="roulette-card">
          <button class="roulette-close" @click="showRouletteModal = false">✕</button>
          <h3 class="roulette-title">🎲 ¿Qué leo hoy?</h3>

          <label class="roulette-option">
            <input type="checkbox" v-model="rouletteIncludeReading" @change="spinRoulette" />
            <span>Incluir también libros «Leyendo»</span>
          </label>

          <div v-if="roulettePick" class="roulette-result">
            <img
              v-if="roulettePick.book.cover_url"
              :src="roulettePick.book.cover_url"
              :alt="roulettePick.book.title"
              class="roulette-cover"
            />
            <div v-else class="roulette-cover-placeholder">📖</div>
            <div class="roulette-info">
              <h4>{{ roulettePick.book.title }}</h4>
              <p class="roulette-meta">
                <span v-if="roulettePick.book.authors.length">{{ roulettePick.book.authors.join(', ') }}</span>
                <span v-if="roulettePick.total_pages"> · {{ roulettePick.total_pages }} pág.</span>
              </p>
              <span :class="['badge', `badge-${statusCss(roulettePick.status)}`]">
                {{ statusIcon(roulettePick.status) }} {{ roulettePick.status }}
              </span>
            </div>
          </div>
          <p v-else class="roulette-empty">
            No tienes libros pendientes para elegir ahora mismo.
          </p>

          <div class="roulette-actions">
            <button type="button" class="btn-secondary" @click="spinRoulette" :disabled="roulettePool.length === 0">
              🎲 Tirar otra vez ({{ roulettePool.length }})
            </button>
            <button v-if="roulettePick" type="button" class="btn-primary" @click="startRouletteBook">
              📖 Abrir ficha
            </button>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted } from 'vue';
import { getBookLibraryItems, updateBookLibraryItem, deleteBookLibraryItem, bulkPutBookLibraryItems, type DBBookLibraryItem, type BookStatus } from '../lib/localDb';
import { triggerAutoDriveBackupIfEnabled } from '../lib/googleDrive';
import AddBookModal from './AddBookModal.vue';

interface BookLibraryItem {
  id: string;
  book: {
    id: string;
    title: string;
    authors: string[];
    cover_url: string | null;
    published_year: number | null;
    publisher: string | null;
    page_count: number | null;
    categories: string[];
    isbn: string | null;
    description: string | null;
  };
  format: string;
  status: string;
  start_date: string | null;
  finish_date: string | null;
  current_page: number;
  total_pages: number;
  rating: number | null;
  lent_to: string | null;
  notes: string | null;
  expected_release_date?: string | null;
  target_price?: number | null;
  created_at: string;
}

const items = ref<BookLibraryItem[]>([]);
const activeFilter = ref('all');
const localSearch = ref('');
const selectedFormat = ref('all');
const sortBy = ref('recent');
const sortOrder = ref<'asc' | 'desc'>('desc');
const loading = ref(true);
const editingItem = ref<any>(null);

const statusTabs = [
  { value: 'all', label: 'Todos', icon: '📚' },
  { value: 'Leyendo', label: 'Leyendo', icon: '📖' },
  { value: 'Pendiente', label: 'Pendientes', icon: '⏳' },
  { value: 'Deseado', label: 'Deseados', icon: '🌟' },
  { value: 'Leído', label: 'Leídos', icon: '✅' },
  { value: 'Abandonado', label: 'Abandonados', icon: '❌' },
  { value: 'Prestado', label: 'Prestados', icon: '🤝' },
];

// View Mode (grid | list)
const viewMode = ref<'grid' | 'list'>(
  typeof localStorage !== 'undefined' && localStorage.getItem('book_library_view_mode') === 'list' ? 'list' : 'grid'
);

function setViewMode(mode: 'grid' | 'list') {
  viewMode.value = mode;
  if (typeof localStorage !== 'undefined') {
    localStorage.setItem('book_library_view_mode', mode);
  }
}

// Bulk Edit Mode
const bulkMode = ref(false);
const bulkUpdating = ref(false);
const selectedIds = ref<Set<string>>(new Set());

function toggleBulkMode() {
  bulkMode.value = !bulkMode.value;
  if (!bulkMode.value) selectedIds.value = new Set();
}

function toggleSelectItem(id: string) {
  const next = new Set(selectedIds.value);
  if (next.has(id)) next.delete(id);
  else next.add(id);
  selectedIds.value = next;
}

function selectAllFiltered() {
  selectedIds.value = new Set(filteredItems.value.map(i => i.id));
}

function clearSelection() {
  selectedIds.value = new Set();
}

async function applyBulkBookUpdate(patch: { format?: string; status?: BookStatus }) {
  if (selectedIds.value.size === 0 || bulkUpdating.value) return;
  bulkUpdating.value = true;
  try {
    const dbItems = await getBookLibraryItems();
    const ids = selectedIds.value;
    const toPersist: DBBookLibraryItem[] = [];

    for (const dbItem of dbItems) {
      if (!ids.has(dbItem.id)) continue;
      if (patch.format) dbItem.format = patch.format;
      if (patch.status) {
        dbItem.status = patch.status;
        if (patch.status === 'Leído' && dbItem.total_pages > 0) {
          dbItem.current_page = dbItem.total_pages;
        }
      }
      dbItem.updated_at = new Date().toISOString();
      toPersist.push(dbItem);
    }

    if (toPersist.length > 0) {
      await bulkPutBookLibraryItems(toPersist);
      items.value = items.value.map(item => {
        if (!ids.has(item.id)) return item;
        return {
          ...item,
          format: patch.format ?? item.format,
          status: patch.status ?? item.status,
          current_page: patch.status === 'Leído' && item.total_pages > 0 ? item.total_pages : item.current_page,
        };
      });
      triggerAutoDriveBackupIfEnabled().catch(() => {});
      window.dispatchEvent(new CustomEvent('library-updated'));
    }
    selectedIds.value = new Set();
  } finally {
    bulkUpdating.value = false;
  }
}

async function deleteSelectedBulk() {
  if (selectedIds.value.size === 0 || bulkUpdating.value) return;
  if (typeof window !== 'undefined' && window.confirm) {
    if (!window.confirm(`¿Eliminar los ${selectedIds.value.size} libros seleccionados?`)) return;
  }
  bulkUpdating.value = true;
  try {
    const ids = Array.from(selectedIds.value);
    for (const id of ids) {
      await deleteBookLibraryItem(id);
    }
    const idSet = new Set(ids);
    items.value = items.value.filter(i => !idSet.has(i.id));
    selectedIds.value = new Set();
    triggerAutoDriveBackupIfEnabled().catch(() => {});
    window.dispatchEvent(new CustomEvent('library-updated'));
  } finally {
    bulkUpdating.value = false;
  }
}

// Quick page increment (+10 / +25)
async function incrementPages(item: BookLibraryItem, delta: number) {
  const rawNext = (item.current_page || 0) + delta;
  const nextPage = item.total_pages > 0 ? Math.min(rawNext, item.total_pages) : rawNext;
  try {
    await updateBookLibraryItem(item.id, {
      format: item.format,
      status: item.status as BookStatus,
      start_date: item.start_date,
      finish_date: item.finish_date,
      current_page: nextPage,
      total_pages: item.total_pages,
      rating: item.rating,
      lent_to: item.lent_to,
      notes: item.notes,
      expected_release_date: item.expected_release_date ?? null,
      target_price: item.target_price ?? null,
    });
    item.current_page = nextPage;
    triggerAutoDriveBackupIfEnabled().catch(() => {});
    window.dispatchEvent(new CustomEvent('library-updated'));
  } catch (err) {
    console.error('Error updating pages:', err);
  }
}

// Reading Roulette ("¿Qué leo hoy?")
const showRouletteModal = ref(false);
const rouletteIncludeReading = ref(false);
const roulettePick = ref<BookLibraryItem | null>(null);

const roulettePool = computed(() => {
  const allowed = rouletteIncludeReading.value ? ['Pendiente', 'Leyendo'] : ['Pendiente'];
  return items.value.filter(i => {
    if (!allowed.includes(i.status)) return false;
    if (selectedFormat.value !== 'all' && i.format !== selectedFormat.value) return false;
    return true;
  });
});

function spinRoulette() {
  const pool = roulettePool.value;
  if (pool.length === 0) {
    roulettePick.value = null;
    return;
  }
  if (pool.length === 1) {
    roulettePick.value = pool[0];
    return;
  }
  let candidate = pool[Math.floor(Math.random() * pool.length)];
  if (roulettePick.value && candidate.id === roulettePick.value.id) {
    const others = pool.filter(i => i.id !== roulettePick.value!.id);
    candidate = others[Math.floor(Math.random() * others.length)];
  }
  roulettePick.value = candidate;
}

function openReadingRoulette() {
  showRouletteModal.value = true;
  spinRoulette();
}

function startRouletteBook() {
  if (!roulettePick.value) return;
  const pick = roulettePick.value;
  showRouletteModal.value = false;
  openEdit(pick);
}

function statusCss(status: string): string {
  const map: Record<string, string> = {
    'Deseado': 'pendiente',
    'Leyendo': 'en-curso',
    'Pendiente': 'pendiente',
    'Leído': 'jugado',
    'Abandonado': 'abandonado',
    'Prestado': 'prestado',
  };
  return map[status] || 'pendiente';
}

function statusIcon(status: string): string {
  const map: Record<string, string> = {
    'Deseado': '🌟',
    'Leyendo': '📖',
    'Pendiente': '⏳',
    'Leído': '✅',
    'Abandonado': '❌',
    'Prestado': '🤝',
  };
  return map[status] || '';
}

function formatIcon(format: string): string {
  if (format === 'Ebook') return '📱';
  if (format === 'Audiolibro') return '🎧';
  return '📖';
}

function getCountForStatus(status: string): number {
  if (status === 'all') return items.value.length;
  return items.value.filter(i => i.status === status).length;
}

function formatDateShort(str?: string | null): string {
  if (!str) return '';
  try {
    const parts = str.split('-');
    if (parts.length === 3) return `${parts[2]}/${parts[1]}/${parts[0]}`;
    return str;
  } catch {
    return str;
  }
}

function getRatingLabel(rating: number): string {
  const labels: Record<number, string> = {
    1: 'Infumable',
    2: 'Meh',
    3: 'Buen libro',
    4: 'Notable',
    5: 'Obra maestra',
  };
  return labels[rating] || '';
}

const filteredItems = computed(() => {
  let result = [...items.value];

  if (activeFilter.value !== 'all') {
    result = result.filter(i => i.status === activeFilter.value);
  }

  if (selectedFormat.value !== 'all') {
    result = result.filter(i => i.format === selectedFormat.value);
  }

  if (localSearch.value.trim()) {
    const q = localSearch.value.toLowerCase();
    result = result.filter(i =>
      i.book.title.toLowerCase().includes(q) ||
      i.book.authors.some(a => a.toLowerCase().includes(q))
    );
  }

  const isAsc = sortOrder.value === 'asc';

  switch (sortBy.value) {
    case 'finish_date':
      result.sort((a, b) => {
        const timeA = a.finish_date ? new Date(a.finish_date).getTime() : (isAsc ? Infinity : -Infinity);
        const timeB = b.finish_date ? new Date(b.finish_date).getTime() : (isAsc ? Infinity : -Infinity);
        return isAsc ? timeA - timeB : timeB - timeA;
      });
      break;
    case 'title':
      result.sort((a, b) => isAsc ? a.book.title.localeCompare(b.book.title) : b.book.title.localeCompare(a.book.title));
      break;
    case 'rating':
      result.sort((a, b) => isAsc ? (a.rating || 0) - (b.rating || 0) : (b.rating || 0) - (a.rating || 0));
      break;
    case 'pages':
      result.sort((a, b) => isAsc ? (a.total_pages || 0) - (b.total_pages || 0) : (b.total_pages || 0) - (a.total_pages || 0));
      break;
    case 'recent':
    default:
      result.sort((a, b) => {
        const timeA = new Date(a.created_at).getTime();
        const timeB = new Date(b.created_at).getTime();
        return isAsc ? timeA - timeB : timeB - timeA;
      });
      break;
  }

  return result;
});

const displayedItems = computed(() => filteredItems.value);

async function loadItems() {
  loading.value = true;
  try {
    const dbItems = await getBookLibraryItems();
    items.value = dbItems.map(i => ({
      id: i.id,
      book: {
        id: i.book?.id ?? i.book_id,
        title: i.book?.title ?? 'Libro sin título',
        authors: i.book?.authors ?? [],
        cover_url: i.book?.cover_url ?? null,
        published_year: i.book?.published_year ?? null,
        publisher: i.book?.publisher ?? null,
        page_count: i.book?.page_count ?? null,
        categories: i.book?.categories ?? [],
        isbn: i.book?.isbn ?? null,
        description: i.book?.description ?? null,
      },
      format: i.format,
      status: i.status,
      start_date: i.start_date,
      finish_date: i.finish_date,
      current_page: i.current_page || 0,
      total_pages: i.total_pages || 0,
      rating: i.rating,
      lent_to: i.lent_to,
      notes: i.notes,
      expected_release_date: i.expected_release_date ?? null,
      target_price: i.target_price ?? null,
      created_at: i.created_at,
    }));
  } catch (err) {
    console.error('Error loading book library:', err);
    items.value = [];
  } finally {
    loading.value = false;
  }
}

async function deleteItem(id: string) {
  const item = items.value.find(i => i.id === id);
  const title = item?.book?.title ? `"${item.book.title}"` : 'este libro';
  if (typeof window !== 'undefined' && window.confirm) {
    if (!window.confirm(`¿Estás seguro de que deseas eliminar ${title} de tu biblioteca de libros?`)) {
      return;
    }
  }
  try {
    await deleteBookLibraryItem(id);
    items.value = items.value.filter(i => i.id !== id);
    triggerAutoDriveBackupIfEnabled().catch(() => {});
    window.dispatchEvent(new CustomEvent('library-updated'));
  } catch (err) {
    console.error('Error deleting book item:', err);
  }
}

const addingNewRunBook = ref<any>(null);

function openNewRun(item: BookLibraryItem) {
  addingNewRunBook.value = {
    id: item.book.id,
    title: item.book.title,
    authors: item.book.authors || [],
    cover_url: item.book.cover_url,
    published_year: item.book.published_year,
    publisher: item.book.publisher,
    page_count: item.book.page_count,
    categories: item.book.categories || [],
    isbn: item.book.isbn,
    description: item.book.description,
  };
}

function getItemTimestamp(item: BookLibraryItem): number {
  if (item.finish_date) {
    const t = new Date(item.finish_date).getTime();
    if (!isNaN(t)) return t;
  }
  if (item.start_date) {
    const t = new Date(item.start_date).getTime();
    if (!isNaN(t)) return t;
  }
  if (item.created_at) {
    const t = new Date(item.created_at).getTime();
    if (!isNaN(t)) return t;
  }
  return 0;
}

function getRunBadgeInfo(item: BookLibraryItem): { badgeText: string; totalCount: number } | null {
  const sameBookItems = items.value.filter(i => i.book.id === item.book.id);
  if (sameBookItems.length <= 1) return null;

  const sorted = [...sameBookItems].sort((a, b) => {
    const timeA = getItemTimestamp(a);
    const timeB = getItemTimestamp(b);
    if (timeA !== timeB) return timeA - timeB;
    const createdA = a.created_at ? new Date(a.created_at).getTime() : 0;
    const createdB = b.created_at ? new Date(b.created_at).getTime() : 0;
    return createdA - createdB;
  });

  const index = sorted.findIndex(i => i.id === item.id);
  if (index === -1) return null;

  return {
    badgeText: `${index + 1}ª Lectura`,
    totalCount: sameBookItems.length,
  };
}

function openEdit(item: BookLibraryItem) {
  editingItem.value = { ...item };
}

function handleNewRunAdded() {
  addingNewRunBook.value = null;
  loadItems();
}

function handleUpdated() {
  editingItem.value = null;
  loadItems();
}

function refresh() {
  loadItems();
}

function setStatusFilter(status: string) {
  activeFilter.value = status;
}

defineExpose({ refresh, setStatusFilter });

onMounted(() => {
  loadItems();
  if (typeof window !== 'undefined') {
    window.addEventListener('library-updated', loadItems);
  }
});

onUnmounted(() => {
  if (typeof window !== 'undefined') {
    window.removeEventListener('library-updated', loadItems);
  }
});
</script>


<style scoped>
.book-library-section {
  animation: fade-in 0.4s ease-out;
}

.filters-bar {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  margin-bottom: 1.5rem;
}

.filter-tabs {
  display: flex;
  gap: 0.5rem;
  overflow-x: auto;
  padding-bottom: 0.25rem;
}

.filter-tab {
  display: flex;
  align-items: center;
  gap: 0.375rem;
  padding: 0.5rem 1rem;
  background: var(--color-bg-card);
  border: 1px solid var(--color-border);
  border-radius: 9999px;
  color: var(--color-text-secondary);
  font-size: 0.8rem;
  font-weight: 500;
  cursor: pointer;
  white-space: nowrap;
  transition: all 0.2s ease;
}

.filter-tab:hover {
  border-color: var(--color-accent-primary);
}

.filter-tab.active {
  background: var(--color-accent-primary);
  border-color: var(--color-accent-primary);
  color: white;
}

.tab-count {
  background: rgba(255, 255, 255, 0.15);
  padding: 0.1rem 0.4rem;
  border-radius: 9999px;
  font-size: 0.7rem;
}

.filter-controls {
  display: flex;
  gap: 0.75rem;
  flex-wrap: wrap;
}

.filter-search-wrapper {
  position: relative;
  display: flex;
  align-items: center;
  max-width: 280px;
  flex: 1;
}

.filter-search {
  width: 100%;
  padding-right: 2.2rem !important;
}

.clear-search-btn {
  position: absolute;
  right: 0.6rem;
  background: none;
  border: none;
  color: var(--color-text-muted);
  font-size: 0.85rem;
  cursor: pointer;
}

.filter-select {
  max-width: 220px;
  cursor: pointer;
}

.btn-sort-order {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 42px;
  height: 42px;
  border-radius: 10px;
  background: var(--color-bg-card);
  border: 1px solid var(--color-border);
  color: var(--color-text-primary);
  font-size: 1.1rem;
  font-weight: 700;
  cursor: pointer;
}

/* Elementos exclusivos de móvil (ocultos en desktop) */
.filter-row-mobile,
.filter-search-mobile {
  display: none;
}

/* Grid */
.library-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: 1.25rem;
}

.book-card {
  position: relative;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  padding: 0 !important;
}

.book-card.is-masterpiece {
  border: 1px solid rgba(251, 191, 36, 0.45) !important;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.4), 0 0 16px rgba(245, 158, 11, 0.18);
  transition: transform 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease;
}

.book-card.is-masterpiece:hover {
  border-color: rgba(251, 191, 36, 0.85) !important;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.5), 0 0 25px rgba(245, 158, 11, 0.35);
}

.book-card:hover .card-actions {
  opacity: 1;
}

.card-cover-wrapper {
  position: relative;
  aspect-ratio: 3 / 4;
  overflow: hidden;
  border-radius: 12px 12px 0 0;
}

.card-cover {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.3s ease;
}

.book-card:hover .card-cover {
  transform: scale(1.05);
}

.card-cover-placeholder {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--color-bg-card-hover);
  font-size: 3rem;
}

.card-badge {
  position: absolute;
  top: 0.5rem;
  left: 0.5rem;
}

.format-badge {
  position: absolute;
  bottom: 0.5rem;
  left: 0.5rem;
  background: rgba(0, 0, 0, 0.75);
  backdrop-filter: blur(4px);
  color: white;
  font-size: 0.7rem;
  padding: 0.2rem 0.5rem;
  border-radius: 6px;
}

.card-info {
  padding: 0.75rem;
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.card-title {
  font-size: 0.875rem;
  font-weight: 600;
  margin-bottom: 0.25rem;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.card-meta {
  font-size: 0.75rem;
  color: var(--color-text-muted);
  margin-bottom: 0.2rem;
}

.finish-date-row {
  font-size: 0.75rem;
  margin-bottom: 0.375rem;
  display: flex;
  align-items: center;
  gap: 0.25rem;
}

.finish-date-tag {
  color: var(--color-accent-emerald, #10b981);
  font-weight: 500;
}

.card-rating {
  display: flex;
  gap: 0.125rem;
}

.star-small {
  font-size: 0.8rem;
  color: var(--color-text-muted);
}

.star-small.filled {
  color: var(--color-accent-amber);
}

.lent-info {
  font-size: 0.7rem;
  color: var(--color-accent-secondary);
  margin-top: 0.25rem;
}

.card-actions {
  position: absolute;
  top: 0.5rem;
  right: 0.5rem;
  display: flex;
  flex-direction: column;
  gap: 0.375rem;
  opacity: 0;
  transition: opacity 0.2s ease;
  z-index: 10;
}

.action-btn {
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(0, 0, 0, 0.7);
  backdrop-filter: blur(4px);
  border: 1px solid var(--color-border);
  border-radius: 8px;
  color: var(--color-text-secondary);
  cursor: pointer;
  transition: all 0.2s ease;
}

.action-btn:hover {
  transform: scale(1.1);
}

.replay-btn:hover {
  background: rgba(6, 182, 212, 0.3);
  border-color: var(--color-accent-cyan);
  color: var(--color-accent-cyan);
}

.edit-btn:hover {
  background: rgba(124, 58, 237, 0.3);
  border-color: var(--color-accent-primary);
  color: var(--color-accent-primary);
}

.delete-btn:hover {
  background: rgba(244, 63, 94, 0.3);
  border-color: var(--color-accent-rose);
  color: var(--color-accent-rose);
}

.run-badge {
  position: absolute;
  bottom: 0.5rem;
  right: 0.5rem;
  background: rgba(124, 58, 237, 0.9);
  backdrop-filter: blur(4px);
  color: #ffffff;
  font-size: 0.65rem;
  font-weight: 700;
  padding: 0.2rem 0.5rem;
  border-radius: 6px;
}


@media (max-width: 640px) {
  .library-grid {
    grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
    gap: 0.75rem;
  }

  .filter-tabs,
  .filter-controls {
    display: none;
  }

  .filter-row-mobile {
    display: flex;
    gap: 0.5rem;
    width: 100%;
  }

  .filter-select-mobile {
    flex: 1;
    min-width: 0;
    cursor: pointer;
    font-size: 0.8rem;
    padding: 0.5rem 0.75rem;
    background-color: var(--color-bg-card);
    border: 1px solid var(--color-border);
    border-radius: 10px;
    color: var(--color-text-primary);
  }
}

.library-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 0.65rem;
  margin-top: 0.75rem;
}

.toolbar-left {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.view-toggle {
  display: inline-flex;
  background: var(--color-bg-card);
  border: 1px solid var(--color-border);
  border-radius: 10px;
  padding: 0.15rem;
}

.view-toggle-btn {
  background: transparent;
  border: none;
  color: var(--color-text-secondary);
  font-size: 0.78rem;
  font-weight: 600;
  padding: 0.35rem 0.65rem;
  border-radius: 8px;
  cursor: pointer;
  font-family: var(--font-family-base);
}

.view-toggle-btn.active {
  background: var(--color-accent-primary);
  color: #ffffff;
}

.toolbar-btn {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.42rem 0.85rem;
  border-radius: 10px;
  border: 1px solid var(--color-border);
  background: var(--color-bg-card);
  color: var(--color-text-secondary);
  font-size: 0.8rem;
  font-weight: 600;
  cursor: pointer;
  font-family: var(--font-family-base);
}

.toolbar-btn.active {
  background: rgba(124, 58, 237, 0.2);
  border-color: var(--color-accent-primary);
  color: #c4b5fd;
}

.toolbar-btn-roulette {
  background: linear-gradient(135deg, rgba(124, 58, 237, 0.25), rgba(6, 182, 212, 0.2));
  border-color: rgba(124, 58, 237, 0.5);
  color: var(--color-text-primary);
}

.bulk-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 0.75rem;
  margin-top: 0.75rem;
  padding: 0.75rem 1rem;
  background: rgba(124, 58, 237, 0.12);
  border: 1px solid rgba(124, 58, 237, 0.4);
  border-radius: 12px;
}

.bulk-bar-info {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  font-size: 0.85rem;
}

.bulk-link-btn {
  background: none;
  border: none;
  color: var(--color-accent-cyan);
  font-size: 0.8rem;
  font-weight: 600;
  cursor: pointer;
  text-decoration: underline;
}

.bulk-bar-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
}

.bulk-action-btn {
  padding: 0.35rem 0.7rem;
  border-radius: 8px;
  border: 1px solid var(--color-border);
  background: var(--color-bg-secondary);
  color: var(--color-text-primary);
  font-size: 0.78rem;
  font-weight: 600;
  cursor: pointer;
}

.bulk-action-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.bulk-danger:hover:not(:disabled) {
  border-color: #fb7185;
  color: #fb7185;
}

.bulk-checkbox {
  width: 18px;
  height: 18px;
  accent-color: var(--color-accent-primary);
  cursor: pointer;
}

.card-bulk-checkbox {
  position: absolute;
  top: 0.6rem;
  left: 0.6rem;
  z-index: 25;
}

.book-card.bulk-selectable { cursor: pointer; }
.book-card.is-selected,
.list-row.is-selected {
  border-color: var(--color-accent-primary) !important;
  box-shadow: 0 0 0 2px rgba(124, 58, 237, 0.35);
}

.quick-pages-row {
  display: flex;
  gap: 0.35rem;
  margin-top: 0.45rem;
}

.quick-page-btn {
  padding: 0.2rem 0.5rem;
  border-radius: 6px;
  border: 1px solid rgba(6, 182, 212, 0.4);
  background: rgba(6, 182, 212, 0.14);
  color: #22d3ee;
  font-size: 0.68rem;
  font-weight: 700;
  cursor: pointer;
  font-family: var(--font-family-base);
}

.quick-page-btn:hover {
  background: rgba(6, 182, 212, 0.25);
}

.wishlist-info {
  display: flex;
  flex-wrap: wrap;
  gap: 0.3rem;
  margin-top: 0.35rem;
}

.wishlist-tag {
  font-size: 0.66rem;
  font-weight: 600;
  padding: 0.15rem 0.45rem;
  border-radius: 9999px;
  background: rgba(245, 158, 11, 0.16);
  border: 1px solid rgba(245, 158, 11, 0.4);
  color: #fbbf24;
}

.library-list {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.list-row {
  display: flex;
  align-items: center;
  gap: 0.85rem;
  padding: 0.65rem 0.9rem;
  border-radius: 12px;
}

.list-thumb {
  width: 38px;
  height: 54px;
  object-fit: cover;
  border-radius: 6px;
  flex-shrink: 0;
}

.list-thumb-placeholder {
  width: 38px;
  height: 54px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--color-bg-input);
  border-radius: 6px;
  font-size: 1.2rem;
  flex-shrink: 0;
}

.list-main { flex: 1; min-width: 0; }
.list-title-row { display: flex; align-items: center; gap: 0.45rem; }
.list-title { font-size: 0.92rem; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.list-sub { font-size: 0.76rem; color: var(--color-text-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.list-badges { display: flex; align-items: center; gap: 0.4rem; }
.list-rating { font-size: 0.75rem; font-weight: 700; color: #fbbf24; }
.list-actions { display: flex; align-items: center; gap: 0.35rem; }
.run-badge-inline { font-size: 0.65rem; padding: 0.1rem 0.4rem; background: rgba(124, 58, 237, 0.25); color: #c4b5fd; border-radius: 6px; }

.roulette-overlay {
  position: fixed;
  inset: 0;
  z-index: 1200;
  background: rgba(0, 0, 0, 0.75);
  backdrop-filter: blur(6px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1rem;
}

.roulette-card {
  position: relative;
  width: 100%;
  max-width: 440px;
  background: var(--color-bg-secondary);
  border: 1px solid var(--color-border);
  border-radius: 16px;
  padding: 1.5rem;
}

.roulette-close {
  position: absolute;
  top: 1rem;
  right: 1rem;
  background: none;
  border: none;
  color: var(--color-text-muted);
  font-size: 1.15rem;
  cursor: pointer;
}

.roulette-title { font-size: 1.2rem; font-weight: 800; margin-bottom: 0.75rem; }
.roulette-option { display: inline-flex; align-items: center; gap: 0.45rem; font-size: 0.82rem; color: var(--color-text-secondary); margin-bottom: 1.1rem; cursor: pointer; }
.roulette-result { display: flex; gap: 1rem; align-items: center; padding: 0.9rem; background: var(--color-bg-card); border: 1px solid var(--color-border); border-radius: 12px; margin-bottom: 1.25rem; }
.roulette-cover { width: 68px; height: 96px; object-fit: cover; border-radius: 8px; flex-shrink: 0; }
.roulette-cover-placeholder { width: 68px; height: 96px; display: flex; align-items: center; justify-content: center; background: var(--color-bg-input); border-radius: 8px; font-size: 2rem; flex-shrink: 0; }
.roulette-info h4 { font-size: 1rem; font-weight: 700; margin-bottom: 0.25rem; }
.roulette-meta { font-size: 0.8rem; color: var(--color-text-secondary); margin-bottom: 0.5rem; }
.roulette-empty { color: var(--color-text-muted); font-size: 0.88rem; margin-bottom: 1.25rem; }
.roulette-actions { display: flex; justify-content: flex-end; gap: 0.6rem; }
</style>

