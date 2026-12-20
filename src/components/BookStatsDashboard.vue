<template>
  <div class="book-stats-dashboard">
    <button
      type="button"
      class="stats-header-toggle"
      :aria-expanded="!isCollapsed"
      @click="toggleCollapsed"
      :title="isCollapsed ? 'Mostrar estadísticas de lectura' : 'Ocultar estadísticas de lectura'"
    >
      <span class="stats-heading">
        <span>📊</span> Estadísticas de Lectura
        <span v-if="isCollapsed && totalItems > 0" class="stats-collapsed-summary">
          {{ totalItems }} libros · {{ statusCounts['Leído'] || 0 }} leídos
        </span>
      </span>
      <span class="stats-toggle-indicator">
        <span>{{ isCollapsed ? 'Mostrar' : 'Ocultar' }}</span>
        <span class="toggle-chevron" :class="{ collapsed: isCollapsed }">▾</span>
      </span>
    </button>

    <div v-if="!isCollapsed" class="stats-body">
    <!-- Summary Cards -->
    <div class="stats-cards">
      <button type="button" class="stat-card" @click="selectStatus('all')" title="Ver todos los libros">
        <span class="stat-value">{{ totalItems }}</span>
        <span class="stat-label">Total Libros</span>
      </button>
      <button type="button" class="stat-card stat-jugado" @click="selectStatus('Leído')" title="Filtrar por Leídos">
        <span class="stat-value">{{ statusCounts['Leído'] || 0 }}</span>
        <span class="stat-label">Leídos</span>
      </button>
      <button type="button" class="stat-card stat-en-curso" @click="selectStatus('Leyendo')" title="Filtrar por Leyendo">
        <span class="stat-value">{{ statusCounts['Leyendo'] || 0 }}</span>
        <span class="stat-label">Leyendo</span>
      </button>
      <button type="button" class="stat-card stat-pendiente" @click="selectStatus('Pendiente')" title="Filtrar por Pendientes">
        <span class="stat-value">{{ statusCounts['Pendiente'] || 0 }}</span>
        <span class="stat-label">Pendientes</span>
      </button>
      <button type="button" class="stat-card stat-abandonado" @click="selectStatus('Abandonado')" title="Filtrar por Abandonados">
        <span class="stat-value">{{ statusCounts['Abandonado'] || 0 }}</span>
        <span class="stat-label">Abandonados</span>
      </button>
      <button type="button" class="stat-card stat-prestado" @click="selectStatus('Prestado')" title="Filtrar por Prestados">
        <span class="stat-value">{{ statusCounts['Prestado'] || 0 }}</span>
        <span class="stat-label">Prestados</span>
      </button>
      <button type="button" class="stat-card stat-deseado" @click="selectStatus('Deseado')" title="Filtrar por Lista de Deseos">
        <span class="stat-value">{{ statusCounts['Deseado'] || 0 }}</span>
        <span class="stat-label">Deseados</span>
      </button>
    </div>

    <!-- Objetivo Anual de Lectura -->
    <div class="reading-goal-card card" data-testid="reading-goal-card">
      <div class="reading-goal-header">
        <div class="reading-goal-title-wrap">
          <span class="reading-goal-icon">🎯</span>
          <div>
            <h3 class="reading-goal-title">Objetivo de lectura {{ currentYear }}</h3>
            <p class="reading-goal-subtitle">
              <strong>{{ booksReadThisYear }}</strong> de <strong>{{ readingGoal }}</strong> libros leídos
              <span v-if="readingGoalPercent >= 100" class="goal-complete-badge">🏆 ¡Objetivo cumplido!</span>
            </p>
          </div>
        </div>
        <div v-if="!editingGoal" class="reading-goal-controls">
          <span class="reading-goal-percent">{{ readingGoalPercent }}%</span>
          <button type="button" class="goal-edit-btn" @click="startEditGoal" title="Cambiar objetivo anual">
            ✏️ Editar meta
          </button>
        </div>
        <form v-else class="goal-edit-form" @submit.prevent="saveGoal">
          <input
            v-model.number="goalDraft"
            type="number"
            min="1"
            max="500"
            class="input-field goal-input"
            aria-label="Meta anual de libros"
          />
          <button type="submit" class="goal-save-btn">Guardar</button>
          <button type="button" class="goal-cancel-btn" @click="editingGoal = false">✕</button>
        </form>
      </div>
      <div class="goal-progress-track">
        <div
          class="goal-progress-fill"
          :class="{ completed: readingGoalPercent >= 100 }"
          :style="{ width: `${Math.min(readingGoalPercent, 100)}%` }"
        ></div>
      </div>
    </div>

    <!-- Metrics Row -->
    <div class="metrics-row" v-if="totalItems > 0">
      <div class="metric-card card">
        <div class="metric-icon">📄</div>
        <div class="metric-info">
          <span class="metric-value">{{ totalPagesRead }}</span>
          <span class="metric-label">Páginas leídas</span>
        </div>
      </div>
      <div class="metric-card card">
        <div class="metric-icon">⭐</div>
        <div class="metric-info">
          <span class="metric-value">{{ avgRating }}</span>
          <span class="metric-label">Puntuación promedio</span>
        </div>
      </div>
      <div class="metric-card card">
        <div class="metric-icon">📚</div>
        <div class="metric-info">
          <span class="metric-value">{{ avgPages }}</span>
          <span class="metric-label">Págs. promedio/libro</span>
        </div>
      </div>
    </div>

    <!-- Distribution Charts -->
    <div v-if="totalItems > 0" class="charts-grid">
      <!-- Format Distribution -->
      <div class="chart-card card">
        <h3 class="chart-title">📖 Por Formato</h3>
        <div class="bar-chart">
          <div
            v-for="(count, format) in formatCounts"
            :key="format"
            class="bar-item"
          >
            <span class="bar-label">{{ format }}</span>
            <div class="bar-track">
              <div
                class="bar-fill bar-fill-platform"
                :style="{ width: `${(count / maxFormatCount) * 100}%` }"
              ></div>
            </div>
            <span class="bar-value">{{ count }}</span>
          </div>
        </div>
      </div>

      <!-- Top Authors Distribution -->
      <div class="chart-card card">
        <h3 class="chart-title">✍️ Autores Más Leídos</h3>
        <div class="bar-chart">
          <div
            v-for="(count, author) in authorCounts"
            :key="author"
            class="bar-item"
          >
            <span class="bar-label">{{ author }}</span>
            <div class="bar-track">
              <div
                class="bar-fill bar-fill-genre"
                :style="{ width: `${(count / maxAuthorCount) * 100}%` }"
              ></div>
            </div>
            <span class="bar-value">{{ count }}</span>
          </div>
        </div>
      </div>

      <!-- Chronological Completion by Year & Month -->
      <div class="chart-card card" data-testid="book-chart-chronological">
        <h3 class="chart-title">🗓️ Leídos por Año y Mes</h3>
        <div v-if="chronologicalEntries.length > 0" class="bar-chart">
          <div
            v-for="entry in chronologicalEntries"
            :key="entry.key"
            class="bar-item"
          >
            <span class="bar-label">{{ entry.label }}</span>
            <div class="bar-track">
              <div
                class="bar-fill bar-fill-chrono"
                :style="{ width: `${(entry.count / maxChronologicalCount) * 100}%` }"
              ></div>
            </div>
            <span class="bar-value">{{ entry.count }}</span>
          </div>
        </div>
        <p v-else class="chart-empty">Aún no hay libros con fecha de compleción.</p>
      </div>
    </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { getBookLibraryItems } from '../lib/localDb';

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
  created_at: string;
}

const emit = defineEmits<{
  (e: 'select-status', status: string): void;
}>();

function selectStatus(status: string) {
  emit('select-status', status);
}

const items = ref<BookLibraryItem[]>([]);
const isCollapsed = ref(false);

function loadCollapseState() {
  if (typeof localStorage !== 'undefined') {
    isCollapsed.value = localStorage.getItem('book_stats_collapsed') === 'true';
  }
}

function toggleCollapsed() {
  isCollapsed.value = !isCollapsed.value;
  if (typeof localStorage !== 'undefined') {
    localStorage.setItem('book_stats_collapsed', isCollapsed.value ? 'true' : 'false');
  }
}

// Objetivo Anual de Lectura
const currentYear = new Date().getFullYear();
const GOAL_STORAGE_KEY = `reading_goal_${currentYear}`;
const readingGoal = ref<number>(12);
const editingGoal = ref(false);
const goalDraft = ref<number>(12);

function loadReadingGoal() {
  if (typeof localStorage === 'undefined') return;
  const saved = parseInt(localStorage.getItem(GOAL_STORAGE_KEY) || '', 10);
  if (!isNaN(saved) && saved > 0) {
    readingGoal.value = saved;
  }
}

function startEditGoal() {
  goalDraft.value = readingGoal.value;
  editingGoal.value = true;
}

function saveGoal() {
  const val = Math.max(1, Math.min(500, Math.round(Number(goalDraft.value) || 12)));
  readingGoal.value = val;
  if (typeof localStorage !== 'undefined') {
    localStorage.setItem(GOAL_STORAGE_KEY, String(val));
  }
  editingGoal.value = false;
}

const booksReadThisYear = computed(() =>
  items.value.filter(i => {
    if (i.status !== 'Leído') return false;
    if (i.finish_date && i.finish_date.startsWith(String(currentYear))) return true;
    return false;
  }).length
);

const readingGoalPercent = computed(() => {
  if (readingGoal.value <= 0) return 0;
  return Math.round((booksReadThisYear.value / readingGoal.value) * 100);
});

const MONTH_LABELS = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];

const chronologicalEntries = computed(() => {
  const counts: Record<string, number> = {};
  items.value.forEach(i => {
    if (!i.finish_date) return;
    const ym = i.finish_date.slice(0, 7);
    if (/^\d{4}-\d{2}$/.test(ym)) {
      counts[ym] = (counts[ym] || 0) + 1;
    }
  });
  return Object.entries(counts)
    .sort(([a], [b]) => b.localeCompare(a))
    .slice(0, 12)
    .map(([key, count]) => {
      const [year, monthStr] = key.split('-');
      const monthIdx = parseInt(monthStr, 10) - 1;
      const monthLabel = MONTH_LABELS[monthIdx] || monthStr;
      return { key, label: `${monthLabel} ${year}`, count };
    });
});

const maxChronologicalCount = computed(() =>
  Math.max(...chronologicalEntries.value.map(e => e.count), 1)
);

const totalItems = computed(() => items.value.length);

const statusCounts = computed(() => {
  const counts: Record<string, number> = {};
  items.value.forEach(i => {
    counts[i.status] = (counts[i.status] || 0) + 1;
  });
  return counts;
});

const totalPagesRead = computed(() => {
  return items.value.reduce((sum, i) => {
    if (i.status === 'Leído') {
      return sum + (i.total_pages || i.book.page_count || 0);
    } else if (i.status === 'Leyendo') {
      return sum + (i.current_page || 0);
    }
    return sum;
  }, 0);
});

const avgRating = computed(() => {
  const rated = items.value.filter(i => i.rating && i.rating > 0);
  if (rated.length === 0) return '—';
  const avg = rated.reduce((sum, i) => sum + (i.rating || 0), 0) / rated.length;
  return avg.toFixed(1);
});

const avgPages = computed(() => {
  const withPages = items.value.filter(i => (i.total_pages || i.book.page_count || 0) > 0);
  if (withPages.length === 0) return '0';
  const sumPages = withPages.reduce((acc, i) => acc + (i.total_pages || i.book.page_count || 0), 0);
  return Math.round(sumPages / withPages.length);
});

const formatCounts = computed(() => {
  const counts: Record<string, number> = {};
  items.value.forEach(i => {
    counts[i.format] = (counts[i.format] || 0) + 1;
  });
  return Object.fromEntries(
    Object.entries(counts).sort(([, a], [, b]) => b - a)
  );
});

const maxFormatCount = computed(() => Math.max(...Object.values(formatCounts.value), 1));

const authorCounts = computed(() => {
  const counts: Record<string, number> = {};
  items.value.forEach(i => {
    i.book.authors?.forEach(a => {
      counts[a] = (counts[a] || 0) + 1;
    });
  });
  return Object.fromEntries(
    Object.entries(counts).sort(([, a], [, b]) => b - a).slice(0, 8)
  );
});

const maxAuthorCount = computed(() => Math.max(...Object.values(authorCounts.value), 1));

async function loadItems() {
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
      created_at: i.created_at,
    }));
  } catch (err) {
    console.error('Error loading book stats:', err);
    items.value = [];
  }
}

function refresh() {
  loadItems();
}

defineExpose({ refresh });

onMounted(() => {
  loadCollapseState();
  loadReadingGoal();
  loadItems();
});
</script>

<style scoped>
.book-stats-dashboard {
  animation: slide-up 0.5s ease-out;
}

.stats-header-toggle {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  background: transparent;
  border: 1px solid transparent;
  border-radius: 12px;
  padding: 0.4rem 0.6rem;
  margin: 0 -0.6rem 1rem;
  cursor: pointer;
  color: var(--color-text-primary);
  font-family: var(--font-family-base);
  transition: background 0.2s ease, border-color 0.2s ease;
}

.stats-header-toggle:hover {
  background: var(--color-bg-card);
  border-color: var(--color-border);
}

.stats-heading {
  font-size: 1.5rem;
  font-weight: 700;
  margin: 0;
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.stats-collapsed-summary {
  font-size: 0.78rem;
  font-weight: 600;
  color: var(--color-text-muted);
  background: var(--color-bg-card);
  border: 1px solid var(--color-border);
  border-radius: 9999px;
  padding: 0.2rem 0.65rem;
}

.stats-toggle-indicator {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  font-size: 0.8rem;
  font-weight: 600;
  color: var(--color-text-secondary);
  flex-shrink: 0;
}

.toggle-chevron {
  display: inline-block;
  transition: transform 0.2s ease;
}

.toggle-chevron.collapsed {
  transform: rotate(-90deg);
}

.stats-cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
  gap: 0.75rem;
  margin-bottom: 1.5rem;
}

.stat-card {
  background: var(--color-bg-card);
  border: 1px solid var(--color-border);
  border-radius: 12px;
  padding: 1.25rem;
  text-align: center;
  transition: all 0.3s ease;
  cursor: pointer;
  color: inherit;
  font-family: var(--font-family-base);
  width: 100%;
}

.stat-card:hover {
  transform: translateY(-2px);
  border-color: var(--color-accent-primary);
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.3);
}

.stat-value {
  display: block;
  font-size: 2rem;
  font-weight: 800;
  line-height: 1;
  margin-bottom: 0.25rem;
}

.stat-label {
  font-size: 0.75rem;
  color: var(--color-text-muted);
  text-transform: uppercase;
  letter-spacing: 0.05em;
  font-weight: 600;
}

.stat-jugado .stat-value { color: var(--color-accent-emerald); }
.stat-en-curso .stat-value { color: var(--color-accent-cyan); }
.stat-pendiente .stat-value { color: var(--color-accent-amber); }
.stat-abandonado .stat-value { color: var(--color-accent-rose); }
.stat-prestado .stat-value { color: var(--color-accent-secondary); }

.reading-goal-card {
  padding: 1.15rem 1.35rem;
  margin-bottom: 1.5rem;
}

.reading-goal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 0.75rem;
  margin-bottom: 0.75rem;
}

.reading-goal-title-wrap {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.reading-goal-icon {
  font-size: 1.65rem;
}

.reading-goal-title {
  font-size: 1rem;
  font-weight: 700;
  margin: 0;
}

.reading-goal-subtitle {
  font-size: 0.82rem;
  color: var(--color-text-secondary);
  margin: 0.15rem 0 0;
}

.goal-complete-badge {
  margin-left: 0.45rem;
  font-size: 0.72rem;
  font-weight: 700;
  color: #34d399;
}

.reading-goal-controls {
  display: flex;
  align-items: center;
  gap: 0.65rem;
}

.reading-goal-percent {
  font-size: 1.1rem;
  font-weight: 800;
  color: var(--color-accent-cyan);
}

.goal-edit-btn {
  padding: 0.35rem 0.7rem;
  border-radius: 8px;
  border: 1px solid var(--color-border);
  background: var(--color-bg-secondary);
  color: var(--color-text-secondary);
  font-size: 0.78rem;
  font-weight: 600;
  cursor: pointer;
  font-family: var(--font-family-base);
}

.goal-edit-btn:hover {
  border-color: var(--color-accent-primary);
  color: var(--color-text-primary);
}

.goal-edit-form {
  display: flex;
  align-items: center;
  gap: 0.4rem;
}

.goal-input {
  width: 72px;
  padding: 0.35rem 0.5rem;
  font-size: 0.85rem;
  text-align: center;
}

.goal-save-btn {
  padding: 0.38rem 0.75rem;
  border-radius: 8px;
  border: none;
  background: var(--color-accent-primary);
  color: #ffffff;
  font-size: 0.8rem;
  font-weight: 600;
  cursor: pointer;
}

.goal-cancel-btn {
  padding: 0.35rem 0.55rem;
  border-radius: 8px;
  border: 1px solid var(--color-border);
  background: transparent;
  color: var(--color-text-muted);
  cursor: pointer;
}

.goal-progress-track {
  height: 10px;
  background: var(--color-bg-input);
  border-radius: 9999px;
  overflow: hidden;
}

.goal-progress-fill {
  height: 100%;
  border-radius: 9999px;
  background: linear-gradient(90deg, var(--color-accent-primary), var(--color-accent-cyan));
  transition: width 0.5s ease;
}

.goal-progress-fill.completed {
  background: linear-gradient(90deg, var(--color-accent-emerald), var(--color-accent-cyan));
}

.bar-fill-chrono {
  background: linear-gradient(90deg, var(--color-accent-secondary), var(--color-accent-primary));
}

.chart-empty {
  font-size: 0.8rem;
  color: var(--color-text-muted);
  margin: 0.5rem 0 0;
}

.metrics-row {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 1rem;
  margin-bottom: 1.5rem;
}

.metric-card {
  display: flex;
  align-items: center;
  gap: 1rem;
  padding: 1.25rem;
}

.metric-icon {
  font-size: 2rem;
}

.metric-value {
  display: block;
  font-size: 1.5rem;
  font-weight: 700;
  color: var(--color-accent-primary);
}

.metric-label {
  font-size: 0.75rem;
  color: var(--color-text-muted);
}

.charts-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  gap: 1rem;
}

.chart-card {
  padding: 1.5rem;
}

.chart-title {
  font-size: 1rem;
  font-weight: 600;
  margin-bottom: 1rem;
}

.bar-chart {
  display: flex;
  flex-direction: column;
  gap: 0.625rem;
}

.bar-item {
  display: grid;
  grid-template-columns: 100px 1fr 40px;
  align-items: center;
  gap: 0.75rem;
}

.bar-label {
  font-size: 0.8rem;
  color: var(--color-text-secondary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.bar-track {
  height: 8px;
  background: var(--color-bg-input);
  border-radius: 9999px;
  overflow: hidden;
}

.bar-fill {
  height: 100%;
  border-radius: 9999px;
  transition: width 0.6s ease;
  min-width: 4px;
}

.bar-fill-platform {
  background: linear-gradient(90deg, var(--color-accent-primary), var(--color-accent-cyan));
}

.bar-fill-genre {
  background: linear-gradient(90deg, var(--color-accent-emerald), var(--color-accent-cyan));
}

.bar-value {
  font-size: 0.8rem;
  font-weight: 600;
  color: var(--color-text-secondary);
  text-align: right;
}

@media (max-width: 640px) {
  .stats-cards {
    grid-template-columns: repeat(2, 1fr);
  }

  .bar-item {
    grid-template-columns: 80px 1fr 30px;
  }
}
</style>

