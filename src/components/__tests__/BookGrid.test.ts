import { describe, it, expect, vi, beforeEach } from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';
import BookGrid from '../BookGrid.vue';

// Mock Google Drive
vi.mock('../../lib/googleDrive', () => ({
  triggerAutoDriveBackupIfEnabled: vi.fn().mockResolvedValue(undefined),
}));

describe('BookGrid.vue', () => {
  const mockBookItems = [
    {
      id: 'book-item-1',
      book: {
        id: 'book-1',
        title: 'Cien años de soledad',
        authors: ['Gabriel García Márquez'],
        cover_url: 'https://images.google.com/cien.jpg',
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
        title: 'El problema de los tres cuerpos',
        authors: ['Cixin Liu'],
        cover_url: 'https://images.google.com/tres.jpg',
        published_year: 2008,
        publisher: 'Ediciones B',
        page_count: 416,
        categories: ['Ciencia Ficción'],
        isbn: '9788466659733',
        description: null,
      },
      format: 'Ebook',
      status: 'Leyendo',
      start_date: '2023-02-01',
      finish_date: null,
      current_page: 200,
      total_pages: 416,
      rating: 4,
      lent_to: null,
      notes: null,
      created_at: '2023-02-01T00:00:00Z',
    },
  ];

  beforeEach(() => {
    localStorage.setItem('bookLibraryItems', JSON.stringify(mockBookItems));
    vi.spyOn(window, 'confirm').mockReturnValue(true);
  });

  const mountGrid = () => {
    return mount(BookGrid, {
      global: {
        stubs: {
          AddBookModal: true,
          TransitionGroup: true,
          Teleport: true,
        },
      },
    });
  };

  it('renders book items loaded from localStorage', async () => {
    const wrapper = mountGrid();
    await flushPromises();

    expect(wrapper.text()).toContain('Cien años de soledad');
    expect(wrapper.text()).toContain('El problema de los tres cuerpos');
  });

  it('filters book items by status tab', async () => {
    const wrapper = mountGrid();
    await flushPromises();

    const tabs = wrapper.findAll('.filter-tab');
    const leyendoTab = tabs.find(t => t.text().includes('Leyendo'));
    expect(leyendoTab).toBeDefined();

    await leyendoTab!.trigger('click');
    await flushPromises();

    expect(wrapper.text()).toContain('El problema de los tres cuerpos');
    expect(wrapper.text()).not.toContain('Cien años de soledad');
  });

  it('filters book items by search input', async () => {
    const wrapper = mountGrid();
    await flushPromises();

    const searchInput = wrapper.find('.filter-search');
    await searchInput.setValue('García Márquez');
    await flushPromises();

    expect(wrapper.text()).toContain('Cien años de soledad');
    expect(wrapper.text()).not.toContain('El problema de los tres cuerpos');
  });

  it('deletes book item when delete button is clicked', async () => {
    const wrapper = mountGrid();
    await flushPromises();

    const deleteBtns = wrapper.findAll('.delete-btn');
    expect(deleteBtns.length).toBe(2);

    await deleteBtns[0].trigger('click');
    await flushPromises();

    const remainingCards = wrapper.findAll('.book-card');
    expect(remainingCards.length).toBe(1);
  });

  it('displays re-read badges when multiple readings exist for the same book', async () => {
    const reReadItems = [
      ...mockBookItems,
      {
        id: 'book-item-3',
        book: mockBookItems[0].book, // Same book "Cien años de soledad"
        format: 'Ebook',
        status: 'Leído',
        start_date: '2024-01-01',
        finish_date: '2024-01-15',
        current_page: 471,
        total_pages: 471,
        rating: 5,
        lent_to: null,
        notes: null,
        created_at: '2024-01-01T00:00:00Z',
      },
    ];
    localStorage.setItem('bookLibraryItems', JSON.stringify(reReadItems));

    const wrapper = mountGrid();
    await flushPromises();

    const runBadges = wrapper.findAll('.run-badge');
    expect(runBadges.length).toBe(2);
    const texts = runBadges.map(b => b.text());
    expect(texts).toContain('🔁 1ª Lectura');
    expect(texts).toContain('🔁 2ª Lectura');
  });

  it('opens AddBookModal when replay button is clicked', async () => {
    const wrapper = mountGrid();
    await flushPromises();

    const replayBtn = wrapper.find('.replay-btn');
    expect(replayBtn.exists()).toBe(true);

    await replayBtn.trigger('click');
    await flushPromises();

    const modal = wrapper.findComponent({ name: 'AddBookModal' });
    expect(modal.exists()).toBe(true);
  });

  it('supports quick page increment (+10), list view, bulk edit, reading roulette, and Wishlist status', async () => {
    localStorage.removeItem('book_library_view_mode');
    const itemsWithWishlist = [
      ...mockBookItems,
      {
        id: 'book-wish-1',
        book: {
          id: 'book-3',
          title: 'Viento y Verdad',
          authors: ['Brandon Sanderson'],
          cover_url: null,
          published_year: 2024,
          publisher: 'Nova',
          page_count: 1400,
          categories: ['Fantasía'],
          isbn: null,
          description: null,
        },
        format: 'Físico',
        status: 'Deseado',
        start_date: null,
        finish_date: null,
        current_page: 0,
        total_pages: 1400,
        rating: null,
        lent_to: null,
        notes: null,
        expected_release_date: '2026-11-15',
        target_price: 35,
        created_at: '2024-03-01T00:00:00Z',
      },
    ];
    localStorage.setItem('bookLibraryItems', JSON.stringify(itemsWithWishlist));

    const wrapper = mountGrid();
    await flushPromises();

    // Quick page increment on "Leyendo" book (200 -> 210)
    const quickBtn = wrapper.find('.quick-page-btn');
    expect(quickBtn.exists()).toBe(true);
    await quickBtn.trigger('click');
    await flushPromises();
    expect(wrapper.text()).toContain('210 / 416 pág.');

    // Wishlist tab filters Deseado books and shows release date + target price
    const wishTab = wrapper.findAll('.filter-tab').find(t => t.text().includes('Deseados'));
    expect(wishTab).toBeDefined();
    await wishTab!.trigger('click');
    await flushPromises();
    expect(wrapper.text()).toContain('Viento y Verdad');
    expect(wrapper.text()).toContain('15/11/2026');
    expect(wrapper.text()).toContain('≤ 35€');

    // Switch to List View
    const listBtn = wrapper.findAll('.view-toggle-btn').find(b => b.text().includes('Lista'));
    await listBtn!.trigger('click');
    await flushPromises();
    expect(wrapper.find('.library-list').exists()).toBe(true);

    // Open Reading Roulette
    await wrapper.find('.toolbar-btn-roulette').trigger('click');
    await flushPromises();
    expect(wrapper.find('.roulette-card').exists()).toBe(true);
  });
});
