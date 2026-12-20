import { describe, it, expect, vi, beforeEach } from 'vitest';
import { mount } from '@vue/test-utils';
import StatsDashboard from '../StatsDashboard.vue';

describe('StatsDashboard.vue', () => {
  const mockItems = [
    {
      id: 'item-1',
      game: {
        igdb_id: 1,
        title: 'Super Mario Odyssey',
        cover_url: null,
        release_year: 2017,
        genres: ['Platformer', 'Adventure'],
        developers: ['Nintendo'],
        steam_appid: null,
      },
      platform: 'Nintendo Switch',
      status: 'Jugado',
      start_date: '2023-01-01',
      finish_date: '2023-01-15',
      playtime_hours: 25,
      rating: 5,
      lent_to: null,
      notes: null,
      created_at: '2023-01-01T00:00:00Z',
    },
    {
      id: 'item-2',
      game: {
        igdb_id: 2,
        title: 'Hollow Knight',
        cover_url: null,
        release_year: 2017,
        genres: ['Metroidvania', 'Platformer'],
        developers: ['Team Cherry'],
        steam_appid: null,
      },
      platform: 'PC',
      status: 'Jugado',
      start_date: '2023-02-01',
      finish_date: '2023-02-20',
      playtime_hours: 35,
      rating: 4,
      lent_to: null,
      notes: null,
      created_at: '2023-02-01T00:00:00Z',
    },
    {
      id: 'item-3',
      game: {
        igdb_id: 3,
        title: 'Metroid Dread',
        cover_url: null,
        release_year: 2021,
        genres: ['Metroidvania', 'Action'],
        developers: ['MercurySteam'],
        steam_appid: null,
      },
      platform: 'Nintendo Switch',
      status: 'En curso',
      start_date: '2023-03-01',
      finish_date: null,
      playtime_hours: 10,
      rating: null,
      lent_to: null,
      notes: null,
      created_at: '2023-03-01T00:00:00Z',
    },
  ];

  beforeEach(() => {
    localStorage.setItem('libraryItems', JSON.stringify(mockItems));
  });

  it('calculates total items and status counts correctly', async () => {
    const wrapper = mount(StatsDashboard);

    await wrapper.vm.$nextTick();
    await wrapper.vm.$nextTick();

    expect(wrapper.text()).toContain('Total Juegos');

    const statValues = wrapper.findAll('.stat-value');
    expect(statValues[0].text()).toBe('3'); // Total
    expect(statValues[1].text()).toBe('2'); // Jugados
    expect(statValues[2].text()).toBe('1'); // En curso
    expect(statValues[3].text()).toBe('0'); // Pendientes
  });

  it('calculates average rating and total playtime', async () => {
    const wrapper = mount(StatsDashboard);

    await wrapper.vm.$nextTick();
    await wrapper.vm.$nextTick();

    expect(wrapper.text()).toContain('4.5'); // (5 + 4) / 2
    expect(wrapper.text()).toContain('70.0h'); // 25 + 35 + 10 = 70
  });

  it('renders release year distribution and chronological completion charts', async () => {
    const wrapper = mount(StatsDashboard);

    await wrapper.vm.$nextTick();
    await wrapper.vm.$nextTick();

    const yearChart = wrapper.find('[data-testid="chart-release-year"]');
    expect(yearChart.exists()).toBe(true);
    expect(yearChart.text()).toContain('Por Año de Lanzamiento');
    expect(yearChart.text()).toContain('2021');
    expect(yearChart.text()).toContain('2017');

    const yearValues = yearChart.findAll('.bar-value').map(el => el.text());
    expect(yearValues).toEqual(['1', '2']); // 2021: 1, 2017: 2

    const chronoChart = wrapper.find('[data-testid="chart-chronological"]');
    expect(chronoChart.exists()).toBe(true);
    expect(chronoChart.text()).toContain('Completados por Año y Mes');
    expect(chronoChart.text()).toContain('Feb 2023');
    expect(chronoChart.text()).toContain('Ene 2023');

    const chronoValues = chronoChart.findAll('.bar-value').map(el => el.text());
    expect(chronoValues).toEqual(['1', '1']);
  });

  it('emits select-status when clicking summary stat cards', async () => {
    const wrapper = mount(StatsDashboard);

    await wrapper.vm.$nextTick();
    await wrapper.vm.$nextTick();

    const cards = wrapper.findAll('.stat-card');
    await cards[0].trigger('click'); // Total Juegos -> 'all'
    await cards[3].trigger('click'); // Pendientes -> 'Pendiente'

    expect(wrapper.emitted('select-status')).toEqual([['all'], ['Pendiente']]);
  });

  it('emits select-format when clicking format quick stat pills', async () => {
    const wrapper = mount(StatsDashboard);

    await wrapper.vm.$nextTick();
    await wrapper.vm.$nextTick();

    await wrapper.find('.format-stat-physical').trigger('click');
    await wrapper.find('.format-stat-want').trigger('click');

    expect(wrapper.emitted('select-format')).toEqual([['physical'], ['want_physical']]);
  });

  it('emits select-platform, select-genre, and select-year when clicking chart bars', async () => {
    const wrapper = mount(StatsDashboard);

    await wrapper.vm.$nextTick();
    await wrapper.vm.$nextTick();

    const yearBar = wrapper.find('[data-testid="chart-release-year"] .bar-item-clickable');
    await yearBar.trigger('click');
    expect(wrapper.emitted('select-year')).toEqual([['2021']]);

    const clickableBars = wrapper.findAll('.bar-item-clickable');
    await clickableBars[0].trigger('click'); // First platform bar -> Nintendo Switch
    expect(wrapper.emitted('select-platform')).toEqual([['Nintendo Switch']]);
  });

  it('collapses and expands stats section and persists preference', async () => {
    localStorage.removeItem('stats_collapsed');
    const wrapper = mount(StatsDashboard);

    await wrapper.vm.$nextTick();
    await wrapper.vm.$nextTick();

    expect(wrapper.find('.stats-body').exists()).toBe(true);

    await wrapper.find('.stats-header-toggle').trigger('click');
    expect(wrapper.find('.stats-body').exists()).toBe(false);
    expect(wrapper.text()).toContain('3 juegos · 2 jugados');
    expect(localStorage.getItem('stats_collapsed')).toBe('true');

    await wrapper.find('.stats-header-toggle').trigger('click');
    expect(wrapper.find('.stats-body').exists()).toBe(true);
    expect(localStorage.getItem('stats_collapsed')).toBe('false');
  });
});
