<template>
  <div class="stats-dashboard">
    <button
      type="button"
      class="stats-header-toggle"
      :aria-expanded="!isCollapsed"
      @click="toggleCollapsed"
      :title="isCollapsed ? 'Mostrar estadísticas' : 'Ocultar estadísticas'"
    >
      <span class="stats-heading">
        <span>📊</span> Estadísticas
        <span v-if="isCollapsed && totalItems > 0" class="stats-collapsed-summary">
          {{ totalItems }} juegos · {{ statusCounts['Jugado'] || 0 }} jugados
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
      <button type="button" class="stat-card" @click="selectStatus('all')" title="Ver todos los juegos">
        <span class="stat-value">{{ totalItems }}</span>
        <span class="stat-label">Total Juegos</span>
      </button>
      <button type="button" class="stat-card stat-jugado" @click="selectStatus('Jugado')" title="Filtrar por Jugados">
        <span class="stat-value">{{ statusCounts['Jugado'] || 0 }}</span>
        <span class="stat-label">Jugados</span>
      </button>
      <button type="button" class="stat-card stat-en-curso" @click="selectStatus('En curso')" title="Filtrar por En curso">
        <span class="stat-value">{{ statusCounts['En curso'] || 0 }}</span>
        <span class="stat-label">En curso</span>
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
        <span class="stat-value">{{ lentCount }}</span>
        <span class="stat-label">Prestados</span>
      </button>
      <button type="button" class="stat-card stat-deseado" @click="selectStatus('Deseado')" title="Filtrar por Lista de Deseos">
        <span class="stat-value">{{ statusCounts['Deseado'] || 0 }}</span>
        <span class="stat-label">Deseados</span>
      </button>
    </div>

    <!-- Format & Wishlist Quick Stats -->
    <div class="format-stats-row" v-if="totalItems > 0">
      <button type="button" class="format-stat-pill format-stat-physical" @click="selectFormat('physical')" title="Filtrar juegos en formato físico">
        <span>💿 Físicos</span>
        <strong>{{ physicalCount }}</strong>
      </button>
      <button type="button" class="format-stat-pill format-stat-digital" @click="selectFormat('digital')" title="Filtrar juegos en formato digital">
        <span>☁️ Digitales</span>
        <strong>{{ digitalCount }}</strong>
      </button>
      <button type="button" class="format-stat-pill format-stat-want" @click="selectFormat('want_physical')" title="Ver juegos que quieres comprar en físico">
        <span>🛒 Quiero en físico</span>
        <strong>{{ wantPhysicalCount }}</strong>
      </button>
    </div>

    <!-- Metrics Row -->
    <div class="metrics-row" v-if="totalItems > 0">
      <div class="metric-card card">
        <div class="metric-icon">⭐</div>
        <div class="metric-info">
          <span class="metric-value">{{ avgRating }}</span>
          <span class="metric-label">Puntuación promedio</span>
        </div>
      </div>
      <div class="metric-card card">
        <div class="metric-icon">⏱️</div>
        <div class="metric-info">
          <span class="metric-value">{{ avgPlaytime }}h</span>
          <span class="metric-label">Promedio por juego</span>
        </div>
      </div>
      <div class="metric-card card">
        <div class="metric-icon">🕐</div>
        <div class="metric-info">
          <span class="metric-value">{{ totalPlaytime }}h</span>
          <span class="metric-label">Tiempo total jugado</span>
        </div>
      </div>
    </div>

    <!-- Distribution Charts -->
    <div v-if="totalItems > 0" class="charts-grid">
      <!-- Platform Distribution -->
      <div class="chart-card card">
        <h3 class="chart-title">🎮 Por Plataforma</h3>
        <div class="bar-chart">
          <button
            v-for="(count, platform) in platformCounts"
            :key="platform"
            type="button"
            class="bar-item bar-item-clickable"
            @click="selectPlatform(String(platform))"
            :title="`Filtrar juegos de ${formatPlatformLabel(String(platform))}`"
          >
            <span class="bar-label">{{ formatPlatformLabel(String(platform)) }}</span>
            <div class="bar-track">
              <div
                class="bar-fill bar-fill-platform"
                :style="{ width: `${(count / maxPlatformCount) * 100}%` }"
              ></div>
            </div>
            <span class="bar-value">{{ count }}</span>
          </button>
        </div>
      </div>

      <!-- Genre Distribution -->
      <div class="chart-card card">
        <h3 class="chart-title">🏷️ Por Género</h3>
        <div class="bar-chart">
          <button
            v-for="(count, genre) in genreCounts"
            :key="genre"
            type="button"
            class="bar-item bar-item-clickable"
            @click="selectGenre(String(genre))"
            :title="`Filtrar juegos de género ${genre}`"
          >
            <span class="bar-label">{{ genre }}</span>
            <div class="bar-track">
              <div
                class="bar-fill bar-fill-genre"
                :style="{ width: `${(count / maxGenreCount) * 100}%` }"
              ></div>
            </div>
            <span class="bar-value">{{ count }}</span>
          </button>
        </div>
      </div>

      <!-- Release Year Distribution -->
      <div class="chart-card card" data-testid="chart-release-year">
        <h3 class="chart-title">📅 Por Año de Lanzamiento</h3>
        <div v-if="releaseYearEntries.length > 0" class="bar-chart">
          <button
            v-for="entry in releaseYearEntries"
            :key="entry.year"
            type="button"
            class="bar-item bar-item-clickable"
            @click="selectYear(String(entry.year))"
            :title="`Filtrar juegos del año ${entry.year}`"
          >
            <span class="bar-label">{{ entry.year }}</span>
            <div class="bar-track">
              <div
                class="bar-fill bar-fill-year"
                :style="{ width: `${(entry.count / maxReleaseYearCount) * 100}%` }"
              ></div>
            </div>
            <span class="bar-value">{{ entry.count }}</span>
          </button>
        </div>
        <p v-else class="chart-empty">Sin datos de año de lanzamiento.</p>
      </div>

      <!-- Chronological Completion by Year & Month -->
      <div class="chart-card card" data-testid="chart-chronological">
        <h3 class="chart-title">🗓️ Completados por Año y Mes</h3>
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
        <p v-else class="chart-empty">Aún no hay juegos con fecha de compleción.</p>
      </div>
    </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { getLibraryItems } from '../lib/localDb';
import { formatPlatformLabel } from '../lib/platforms';

interface LibraryItem {
  id: string;
  game: {
    igdb_id: number;
    title: string;
    cover_url: string | null;
    release_year: number | null;
    genres: string[];
    developers: string[];
    steam_appid: number | null;
  };
  platform: string;
  status: string;
  start_date: string | null;
  finish_date: string | null;
  playtime_hours: number;
  rating: number | null;
  lent_to: string | null;
  notes: string | null;
  owned_physical?: boolean;
  owned_digital?: boolean;
  want_physical?: boolean;
  created_at: string;
}

const emit = defineEmits<{
  (e: 'select-status', status: string): void;
  (e: 'select-format', format: 'physical' | 'digital' | 'want_physical'): void;
  (e: 'select-platform', platform: string): void;
  (e: 'select-genre', genre: string): void;
  (e: 'select-year', year: string): void;
}>();

function selectStatus(status: string) {
  emit('select-status', status);
}

function selectFormat(format: 'physical' | 'digital' | 'want_physical') {
  emit('select-format', format);
}

function selectPlatform(platform: string) {
  emit('select-platform', platform);
}

function selectGenre(genre: string) {
  emit('select-genre', genre);
}

function selectYear(year: string) {
  emit('select-year', year);
}

const items = ref<LibraryItem[]>([]);
const isCollapsed = ref(false);

function loadCollapseState() {
  if (typeof localStorage !== 'undefined') {
    isCollapsed.value = localStorage.getItem('stats_collapsed') === 'true';
  }
}

function toggleCollapsed() {
  isCollapsed.value = !isCollapsed.value;
  if (typeof localStorage !== 'undefined') {
    localStorage.setItem('stats_collapsed', isCollapsed.value ? 'true' : 'false');
  }
}

const totalItems = computed(() => items.value.length);

const statusCounts = computed(() => {
  const counts: Record<string, number> = {};
  items.value.forEach(i => {
    counts[i.status] = (counts[i.status] || 0) + 1;
  });
  return counts;
});

const lentCount = computed(() =>
  items.value.filter(i => Boolean(i.lent_to && i.lent_to.trim()) || i.status === 'Prestado').length
);

const physicalCount = computed(() =>
  items.value.filter(i => Boolean(i.owned_physical)).length
);

const digitalCount = computed(() =>
  items.value.filter(i => Boolean(i.owned_digital)).length
);

const wantPhysicalCount = computed(() =>
  items.value.filter(i => Boolean(i.want_physical && !i.owned_physical)).length
);

const avgRating = computed(() => {
  const rated = items.value.filter(i => i.rating && i.rating > 0);
  if (rated.length === 0) return '—';
  const avg = rated.reduce((sum, i) => sum + (i.rating || 0), 0) / rated.length;
  return avg.toFixed(1);
});

const totalPlaytime = computed(() => {
  return items.value.reduce((sum, i) => sum + (i.playtime_hours || 0), 0).toFixed(1);
});

const avgPlaytime = computed(() => {
  const withTime = items.value.filter(i => i.playtime_hours > 0);
  if (withTime.length === 0) return '0';
  const avg = withTime.reduce((sum, i) => sum + i.playtime_hours, 0) / withTime.length;
  return avg.toFixed(1);
});

const platformCounts = computed(() => {
  const counts: Record<string, number> = {};
  items.value.forEach(i => {
    counts[i.platform] = (counts[i.platform] || 0) + 1;
  });
  // Sort by count descending
  return Object.fromEntries(
    Object.entries(counts).sort(([, a], [, b]) => b - a).slice(0, 8)
  );
});

const maxPlatformCount = computed(() => Math.max(...Object.values(platformCounts.value), 1));

const genreCounts = computed(() => {
  const counts: Record<string, number> = {};
  items.value.forEach(i => {
    i.game.genres?.forEach(g => {
      counts[g] = (counts[g] || 0) + 1;
    });
  });
  return Object.fromEntries(
    Object.entries(counts).sort(([, a], [, b]) => b - a).slice(0, 8)
  );
});

const maxGenreCount = computed(() => Math.max(...Object.values(genreCounts.value), 1));

const MONTH_LABELS = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];

const releaseYearEntries = computed(() => {
  const counts: Record<number, number> = {};
  items.value.forEach(i => {
    const year = i.game.release_year;
    if (year && !isNaN(year)) {
      counts[year] = (counts[year] || 0) + 1;
    }
  });
  return Object.entries(counts)
    .map(([year, count]) => ({ year: Number(year), count }))
    .sort((a, b) => b.year - a.year)
    .slice(0, 10);
});

const maxReleaseYearCount = computed(() =>
  Math.max(...releaseYearEntries.value.map(e => e.count), 1)
);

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

async function loadItems() {
  try {
    const dbItems = await getLibraryItems();
    items.value = dbItems.map(i => ({
      id: i.id,
      game: {
        igdb_id: i.game?.id ?? i.game_id,
        title: i.game?.title ?? 'Juego sin título',
        cover_url: i.game?.cover_url ?? null,
        release_year: i.game?.release_year ?? null,
        genres: i.game?.genres ?? [],
        developers: i.game?.developers ?? [],
        steam_appid: i.game?.steam_appid ?? null,
      },
      platform: i.platform,
      status: i.status,
      start_date: i.start_date,
      finish_date: i.finish_date,
      playtime_hours: i.playtime_hours,
      rating: i.rating,
      lent_to: i.lent_to,
      notes: i.notes,
      owned_physical: Boolean(i.owned_physical),
      owned_digital: Boolean(i.owned_digital),
      want_physical: Boolean(i.want_physical),
      created_at: i.created_at,
    }));
  } catch (err) {
    console.error('Error loading stats:', err);
    items.value = [];
  }
}

function refresh() {
  loadItems();
}

defineExpose({ refresh });

onMounted(() => {
  loadCollapseState();
  loadItems();
});
</script>

<style scoped>
.stats-dashboard {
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

.format-stats-row {
  display: flex;
  flex-wrap: wrap;
  gap: 0.65rem;
  margin-bottom: 1.5rem;
}

.format-stat-pill {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.5rem 0.95rem;
  border-radius: 9999px;
  background: var(--color-bg-card);
  border: 1px solid var(--color-border);
  color: var(--color-text-secondary);
  font-size: 0.82rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s ease;
  font-family: var(--font-family-base);
}

.format-stat-pill:hover {
  transform: translateY(-1px);
  color: var(--color-text-primary);
}

.format-stat-physical:hover { border-color: rgba(16, 185, 129, 0.6); }
.format-stat-physical strong { color: #34d399; }

.format-stat-digital:hover { border-color: rgba(59, 130, 246, 0.6); }
.format-stat-digital strong { color: #60a5fa; }

.format-stat-want:hover { border-color: rgba(245, 158, 11, 0.6); }
.format-stat-want strong { color: #fbbf24; }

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

.bar-item-clickable {
  width: 100%;
  background: transparent;
  border: none;
  padding: 0.2rem 0.35rem;
  margin: -0.2rem -0.35rem;
  border-radius: 8px;
  cursor: pointer;
  text-align: left;
  transition: background 0.15s ease;
  font-family: var(--font-family-base);
}

.bar-item-clickable:hover {
  background: rgba(124, 58, 237, 0.12);
}

.bar-item-clickable:hover .bar-label {
  color: var(--color-text-primary);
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

.bar-fill-year {
  background: linear-gradient(90deg, var(--color-accent-amber), var(--color-accent-rose));
}

.bar-fill-chrono {
  background: linear-gradient(90deg, var(--color-accent-secondary), var(--color-accent-primary));
}

.chart-empty {
  font-size: 0.8rem;
  color: var(--color-text-muted);
  margin: 0.5rem 0 0;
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
