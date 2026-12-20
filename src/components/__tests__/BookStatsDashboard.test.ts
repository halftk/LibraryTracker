import { describe, it, expect, vi, beforeEach } from 'vitest';
import { mount } from '@vue/test-utils';
import BookStatsDashboard from '../BookStatsDashboard.vue';

describe('BookStatsDashboard.vue', () => {
  const mockBookItems = [
    {
      id: 'book-item-1',
      book: {
        id: 'book-1',
        title: 'Cien años de soledad',
        authors: ['Gabriel García Márquez'],
        cover_url: null,
        published_year: 1967,
        publisher: 'Sudamericana',
        page_count: 471,
        categories: ['Ficción'],
        isbn: '9788437604947',
        description: null,
      },
      format: 'Físico',
      status: 'Leído',
      start_date: '2023-01-01',
      finish_date: '2023-01-20',
      current_page: 471,
      total_pages: 471,
      rating: 5,
      lent_to: null,
      notes: null,
      created_at: '2023-01-01T00:00:00Z',
    },
    {
      id: 'book-item-2',
      book: {
        id: 'book-2',
        title: '1984',
        authors: ['George Orwell'],
        cover_url: null,
        published_year: 1949,
        publisher: 'Secker & Warburg',
        page_count: 328,
        categories: ['Distopía'],
        isbn: '9780451524935',
        description: null,
      },
      format: 'Ebook',
      status: 'Leído',
      start_date: '2023-02-01',
      finish_date: '2023-02-15',
      current_page: 328,
      total_pages: 328,
      rating: 5,
      lent_to: null,
      notes: null,
      created_at: '2023-02-01T00:00:00Z',
    },
  ];

  beforeEach(() => {
    localStorage.setItem('bookLibraryItems', JSON.stringify(mockBookItems));
  });

  it('calculates total books and pages read correctly', async () => {
    const wrapper = mount(BookStatsDashboard);

    await wrapper.vm.$nextTick();
    await wrapper.vm.$nextTick();

    expect(wrapper.text()).toContain('Total Libros');

    const statValues = wrapper.findAll('.stat-value');
    expect(statValues[0].text()).toBe('2'); // Total
    expect(statValues[1].text()).toBe('2'); // Leídos

    expect(wrapper.text()).toContain('799'); // 471 + 328 pages
    expect(wrapper.text()).toContain('5.0'); // Rating promedio
  });

  it('emits select-status when clicking book summary stat cards', async () => {
    const wrapper = mount(BookStatsDashboard);

    await wrapper.vm.$nextTick();
    await wrapper.vm.$nextTick();

    const cards = wrapper.findAll('.stat-card');
    await cards[1].trigger('click'); // Leídos -> 'Leído'
    await cards[3].trigger('click'); // Pendientes -> 'Pendiente'

    expect(wrapper.emitted('select-status')).toEqual([['Leído'], ['Pendiente']]);
  });

  it('displays annual reading goal, allows editing it, and renders chronological monthly chart', async () => {
    const wrapper = mount(BookStatsDashboard);

    await wrapper.vm.$nextTick();
    await wrapper.vm.$nextTick();

    const goalCard = wrapper.find('[data-testid="reading-goal-card"]');
    expect(goalCard.exists()).toBe(true);
    expect(goalCard.text()).toContain('Objetivo de lectura');

    await goalCard.find('.goal-edit-btn').trigger('click');
    await goalCard.find('.goal-input').setValue(24);
    await goalCard.find('.goal-edit-form').trigger('submit');
    expect(goalCard.text()).toContain('de 24 libros leídos');

    const chronoChart = wrapper.find('[data-testid="book-chart-chronological"]');
    expect(chronoChart.exists()).toBe(true);
    expect(chronoChart.text()).toContain('Feb 2023');
    expect(chronoChart.text()).toContain('Ene 2023');
  });

  it('collapses and expands book stats section', async () => {
    localStorage.removeItem('book_stats_collapsed');
    const wrapper = mount(BookStatsDashboard);

    await wrapper.vm.$nextTick();
    await wrapper.vm.$nextTick();

    expect(wrapper.find('.stats-body').exists()).toBe(true);
    await wrapper.find('.stats-header-toggle').trigger('click');
    expect(wrapper.find('.stats-body').exists()).toBe(false);
    expect(wrapper.text()).toContain('2 libros · 2 leídos');
  });
});
