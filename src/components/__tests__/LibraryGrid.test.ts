import { describe, it, expect, vi, beforeEach } from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';
import LibraryGrid from '../LibraryGrid.vue';

// Mock Google Drive
vi.mock('../../lib/googleDrive', () => ({
  triggerAutoDriveBackupIfEnabled: vi.fn().mockResolvedValue(undefined),
}));

describe('LibraryGrid.vue', () => {
  const mockItems = [
    {
      id: 'item-1',
      game: {
        igdb_id: 101,
        title: 'The Legend of Zelda: Breath of the Wild',
        cover_url: 'https://images.igdb.com/botw.jpg',
        release_year: 2017,
        genres: ['Action'],
        developers: ['Nintendo'],
        steam_appid: null,
      },
      platform: 'Nintendo Switch',
      status: 'Jugado',
      start_date: '2023-01-01',
      finish_date: '2023-02-01',
      playtime_hours: 80,
      rating: 5,
      lent_to: null,
      notes: null,
      created_at: '2023-01-01T00:00:00Z',
    },
    {
      id: 'item-2',
      game: {
        igdb_id: 102,
        title: 'Elden Ring',
        cover_url: 'https://images.igdb.com/elden.jpg',
        release_year: 2022,
        genres: ['RPG'],
        developers: ['FromSoftware'],
        steam_appid: null,
      },
      platform: 'PlayStation 5',
      status: 'En curso',
      start_date: '2023-03-01',
      finish_date: null,
      playtime_hours: 45,
      rating: 4,
      lent_to: null,
      notes: null,
      created_at: '2023-03-01T00:00:00Z',
    },
  ];

  beforeEach(() => {
    localStorage.setItem('libraryItems', JSON.stringify(mockItems));
    vi.spyOn(window, 'confirm').mockReturnValue(true);
  });

  const mountGrid = () => {
    return mount(LibraryGrid, {
      global: {
        stubs: {
          AddGameModal: true,
          TransitionGroup: true,
          Teleport: true,
        },
      },
    });
  };

  it('renders library items loaded from localStorage', async () => {
    const wrapper = mountGrid();

    await flushPromises();

    expect(wrapper.text()).toContain('The Legend of Zelda: Breath of the Wild');
    expect(wrapper.text()).toContain('Elden Ring');
  });

  it('filters items by status tab', async () => {
    const wrapper = mountGrid();

    await flushPromises();

    const tabs = wrapper.findAll('.filter-tab');
    const enCursoTab = tabs.find(t => t.text().includes('En curso'));
    expect(enCursoTab).toBeDefined();

    await enCursoTab!.trigger('click');
    await flushPromises();

    expect(wrapper.text()).toContain('Elden Ring');
    expect(wrapper.text()).not.toContain('The Legend of Zelda: Breath of the Wild');
  });

  it('filters items by search query input', async () => {
    const wrapper = mountGrid();

    await flushPromises();

    const searchInput = wrapper.find('.filter-search');
    await searchInput.setValue('Zelda');
    await flushPromises();

    expect(wrapper.text()).toContain('The Legend of Zelda: Breath of the Wild');
    expect(wrapper.text()).not.toContain('Elden Ring');
  });

  it('shows empty state when no items match filter', async () => {
    const wrapper = mountGrid();

    await flushPromises();

    const searchInput = wrapper.find('.filter-search');
    await searchInput.setValue('NonExistentGame123');
    await flushPromises();

    expect(wrapper.find('.empty-state').exists()).toBe(true);
    expect(wrapper.text()).toContain('No se encontraron juegos');
  });

  it('deletes item when clicking delete action button', async () => {
    const wrapper = mountGrid();

    await flushPromises();

    const deleteBtns = wrapper.findAll('.delete-btn');
    expect(deleteBtns.length).toBe(2);

    await deleteBtns[0].trigger('click');
    await flushPromises();

    const remainingCards = wrapper.findAll('.game-card');
    expect(remainingCards.length).toBe(1);
  });

  it('renders Nintendo Switch 2 box art banner for Switch 2 games', async () => {
    const switch2Items = [
      {
        id: 'item-switch2',
        game: {
          igdb_id: 201,
          title: 'Hyrule Warriors: Age of Imprisonment',
          cover_url: 'https://images.igdb.com/hyrule.jpg',
          release_year: 2025,
          genres: ['Action'],
          developers: ['Koei Tecmo'],
          steam_appid: null,
        },
        platform: 'Switch 2',
        status: 'Pendiente',
        start_date: null,
        finish_date: null,
        playtime_hours: 0,
        rating: null,
        lent_to: null,
        notes: null,
        created_at: '2025-01-01T00:00:00Z',
      },
    ];
    localStorage.setItem('libraryItems', JSON.stringify(switch2Items));

    const wrapper = mountGrid();
    await flushPromises();

    const header = wrapper.find('.box-art-header.header-switch2');
    expect(header.exists()).toBe(true);
    expect(header.find('.ns2-banner-logo-svg').exists()).toBe(true);
  });

  it('renders Nintendo Switch 1 box art badge for Switch games', async () => {
    const switch1Items = [
      {
        id: 'item-switch1',
        game: {
          igdb_id: 202,
          title: 'The Legend of Zelda: Breath of the Wild',
          cover_url: 'https://images.igdb.com/botw.jpg',
          release_year: 2017,
          genres: ['Action'],
          developers: ['Nintendo'],
          steam_appid: null,
        },
        platform: 'Nintendo Switch',
        status: 'Jugado',
        start_date: null,
        finish_date: null,
        playtime_hours: 80,
        rating: 5,
        lent_to: null,
        notes: null,
        created_at: '2017-03-03T00:00:00Z',
      },
    ];
    localStorage.setItem('libraryItems', JSON.stringify(switch1Items));

    const wrapper = mountGrid();
    await flushPromises();

    const header = wrapper.find('.box-art-header.header-switch1');
    expect(header.exists()).toBe(true);
    expect(header.find('.ns1-badge-logo-svg').exists()).toBe(true);
  });

  it('renders Nintendo DS box art spine for DS games', async () => {
    const dsItems = [
      {
        id: 'item-ds',
        game: {
          igdb_id: 203,
          title: 'Pokémon Edición Negra',
          cover_url: 'https://images.igdb.com/pokemon_black.jpg',
          release_year: 2010,
          genres: ['RPG'],
          developers: ['Game Freak'],
          steam_appid: null,
        },
        platform: 'Nintendo DS',
        status: 'Jugado',
        start_date: null,
        finish_date: null,
        playtime_hours: 40,
        rating: 5,
        lent_to: null,
        notes: null,
        created_at: '2010-09-18T00:00:00Z',
      },
    ];
    localStorage.setItem('libraryItems', JSON.stringify(dsItems));

    const wrapper = mountGrid();
    await flushPromises();

    const header = wrapper.find('.box-art-header.header-ds');
    expect(header.exists()).toBe(true);
    expect(header.find('.nds-spine-logo').exists()).toBe(true);
  });

  it('renders Nintendo 3DS box art spine for 3DS games', async () => {
    const n3dsItems = [
      {
        id: 'item-3ds',
        game: {
          igdb_id: 204,
          title: 'Pokémon Sol',
          cover_url: 'https://images.igdb.com/pokemon_sun.jpg',
          release_year: 2016,
          genres: ['RPG'],
          developers: ['Game Freak'],
          steam_appid: null,
        },
        platform: 'Nintendo 3DS',
        status: 'Jugado',
        start_date: null,
        finish_date: null,
        playtime_hours: 50,
        rating: 4,
        lent_to: null,
        notes: null,
        created_at: '2016-11-18T00:00:00Z',
      },
    ];
    localStorage.setItem('libraryItems', JSON.stringify(n3dsItems));

    const wrapper = mountGrid();
    await flushPromises();

    const header = wrapper.find('.box-art-header.header-3ds');
    expect(header.exists()).toBe(true);
    expect(header.find('.n3ds-spine-logo').exists()).toBe(true);
  });

  it('renders Nintendo Wii box art banner for Wii games', async () => {
    const wiiItems = [
      {
        id: 'item-wii',
        game: {
          igdb_id: 205,
          title: 'Wii Sports',
          cover_url: 'https://images.igdb.com/wii_sports.jpg',
          release_year: 2006,
          genres: ['Sports'],
          developers: ['Nintendo'],
          steam_appid: null,
        },
        platform: 'Nintendo Wii',
        status: 'Jugado',
        start_date: null,
        finish_date: null,
        playtime_hours: 30,
        rating: 5,
        lent_to: null,
        notes: null,
        created_at: '2006-11-19T00:00:00Z',
      },
    ];
    localStorage.setItem('libraryItems', JSON.stringify(wiiItems));

    const wrapper = mountGrid();
    await flushPromises();

    const header = wrapper.find('.box-art-header.header-wii');
    expect(header.exists()).toBe(true);
    expect(header.find('.wii-banner-logo').exists()).toBe(true);
  });

  it('renders co-op badges and filters games by co-op mode', async () => {
    const coopItems = [
      {
        id: 'coop-1',
        game: {
          igdb_id: 301,
          title: 'It Takes Two',
          cover_url: null,
          release_year: 2021,
          genres: ['Adventure'],
          developers: ['Hazelight'],
          steam_appid: null,
          coop_modes: {
            offlinecoop: true,
            offlinecoopmax: 2,
            onlinecoop: true,
            onlinecoopmax: 2,
            campaigncoop: true,
          },
        },
        platform: 'PC',
        status: 'Jugado',
        start_date: null,
        finish_date: '2024-05-01',
        playtime_hours: 14,
        rating: 5,
        lent_to: null,
        notes: null,
        created_at: '2024-05-01T00:00:00Z',
      },
      {
        id: 'coop-2',
        game: {
          igdb_id: 302,
          title: 'Helldivers 2',
          cover_url: null,
          release_year: 2024,
          genres: ['Shooter'],
          developers: ['Arrowhead'],
          steam_appid: null,
          coop_modes: {
            offlinecoop: false,
            offlinecoopmax: 0,
            onlinecoop: true,
            onlinecoopmax: 4,
            campaigncoop: false,
          },
        },
        platform: 'PS5',
        status: 'En curso',
        start_date: null,
        finish_date: null,
        playtime_hours: 20,
        rating: null,
        lent_to: null,
        notes: null,
        created_at: '2024-06-01T00:00:00Z',
      },
      {
        id: 'solo-1',
        game: {
          igdb_id: 303,
          title: 'Hollow Knight',
          cover_url: null,
          release_year: 2017,
          genres: ['Metroidvania'],
          developers: ['Team Cherry'],
          steam_appid: null,
          coop_modes: null,
        },
        platform: 'PC',
        status: 'Jugado',
        start_date: null,
        finish_date: '2023-01-10',
        playtime_hours: 40,
        rating: 5,
        lent_to: null,
        notes: null,
        created_at: '2023-01-10T00:00:00Z',
      },
    ];
    localStorage.setItem('libraryItems', JSON.stringify(coopItems));

    const wrapper = mountGrid();
    await flushPromises();

    // Verify badges rendered
    expect(wrapper.text()).toContain('Co-Op Local (2)');
    expect(wrapper.text()).toContain('Co-Op Online (4)');
    expect(wrapper.text()).toContain('Campaña Co-Op');

    const coopSelect = wrapper.find('.filter-coop');
    expect(coopSelect.exists()).toBe(true);

    // Filter by any co-op -> excludes Hollow Knight
    await coopSelect.setValue('any');
    await flushPromises();
    expect(wrapper.text()).toContain('It Takes Two');
    expect(wrapper.text()).toContain('Helldivers 2');
    expect(wrapper.text()).not.toContain('Hollow Knight');

    // Filter by local co-op -> only It Takes Two
    await coopSelect.setValue('offline');
    await flushPromises();
    expect(wrapper.text()).toContain('It Takes Two');
    expect(wrapper.text()).not.toContain('Helldivers 2');

    // Filter by online co-op -> It Takes Two & Helldivers 2
    await coopSelect.setValue('online');
    await flushPromises();
    expect(wrapper.text()).toContain('It Takes Two');
    expect(wrapper.text()).toContain('Helldivers 2');

    // Filter by campaign co-op -> only It Takes Two
    await coopSelect.setValue('campaign');
    await flushPromises();
    expect(wrapper.text()).toContain('It Takes Two');
    expect(wrapper.text()).not.toContain('Helldivers 2');
  });

  it('exposes setStatusFilter to filter programmatically from stats cards', async () => {
    const wrapper = mountGrid();
    await flushPromises();

    (wrapper.vm as any).setStatusFilter('En curso');
    await flushPromises();

    expect(wrapper.text()).toContain('Elden Ring');
    expect(wrapper.text()).not.toContain('The Legend of Zelda: Breath of the Wild');
  });

  it('auto-enriches missing co-op metadata from IGDB when filtering by co-op on legacy libraries', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({
        coopModes: {
          '102': {
            offlinecoop: false,
            offlinecoopmax: 0,
            onlinecoop: true,
            onlinecoopmax: 4,
            campaigncoop: true,
          },
          '101': null,
        },
      }),
    } as Response);

    const wrapper = mountGrid();
    await flushPromises();

    const coopSelect = wrapper.find('.filter-coop');
    await coopSelect.setValue('online');
    await flushPromises();

    expect(fetchSpy).toHaveBeenCalledWith(
      '/api/igdb/coop-batch',
      expect.objectContaining({ method: 'POST' })
    );
    expect(wrapper.text()).toContain('Elden Ring');
    expect(wrapper.text()).toContain('Co-Op Online (4)');
    expect(wrapper.text()).not.toContain('The Legend of Zelda: Breath of the Wild');

    fetchSpy.mockRestore();
  });

  it('filters by physical/digital/want_physical formats and supports independent lending', async () => {
    const formatItems = [
      {
        id: 'fmt-both-lent',
        game: {
          igdb_id: 401,
          title: 'Zelda Tears of the Kingdom',
          cover_url: null,
          release_year: 2023,
          genres: ['Adventure'],
          developers: ['Nintendo'],
          steam_appid: null,
        },
        platform: 'Nintendo Switch',
        status: 'En curso',
        start_date: null,
        finish_date: null,
        playtime_hours: 40,
        rating: 5,
        lent_to: 'Alicia',
        notes: null,
        owned_physical: true,
        owned_digital: true,
        want_physical: false,
        created_at: '2024-01-01T00:00:00Z',
      },
      {
        id: 'fmt-digital-want',
        game: {
          igdb_id: 402,
          title: 'Hollow Knight',
          cover_url: null,
          release_year: 2017,
          genres: ['Indie'],
          developers: ['Team Cherry'],
          steam_appid: null,
        },
        platform: 'PC',
        status: 'Jugado',
        start_date: null,
        finish_date: '2024-02-01',
        playtime_hours: 40,
        rating: 5,
        lent_to: null,
        notes: null,
        owned_physical: false,
        owned_digital: true,
        want_physical: true,
        created_at: '2024-02-01T00:00:00Z',
      },
    ];
    localStorage.setItem('libraryItems', JSON.stringify(formatItems));

    const wrapper = mountGrid();
    await flushPromises();

    // Verify badges and independent lent_to display on En curso game
    expect(wrapper.text()).toContain('💿 Físico');
    expect(wrapper.text()).toContain('☁️ Digital');
    expect(wrapper.text()).toContain('🛒 Quiero en físico');
    expect(wrapper.text()).toContain('🤝 Alicia');

    // Filter by Prestados tab -> includes the En curso game lent to Alicia
    const prestadosTab = wrapper.findAll('.filter-tab').find(t => t.text().includes('Prestados'));
    await prestadosTab!.trigger('click');
    await flushPromises();
    expect(wrapper.text()).toContain('Zelda Tears of the Kingdom');
    expect(wrapper.text()).not.toContain('Hollow Knight');

    // Reset to Todos and filter by format
    const todosTab = wrapper.findAll('.filter-tab').find(t => t.text().includes('Todos'));
    await todosTab!.trigger('click');
    await flushPromises();

    const formatSelect = wrapper.find('.filter-format');
    await formatSelect.setValue('both');
    await flushPromises();
    expect(wrapper.text()).toContain('Zelda Tears of the Kingdom');
    expect(wrapper.text()).not.toContain('Hollow Knight');

    await formatSelect.setValue('want_physical');
    await flushPromises();
    expect(wrapper.text()).toContain('Hollow Knight');
    expect(wrapper.text()).not.toContain('Zelda Tears of the Kingdom');
  });

  it('switches between grid and compact list view, filters by platform/genre, and supports bulk edit and roulette', async () => {
    localStorage.removeItem('library_view_mode');
    const wrapper = mountGrid();
    await flushPromises();

    // Filter by platform
    const platformSelect = wrapper.find('.filter-platform');
    await platformSelect.setValue('PlayStation 5');
    await flushPromises();
    expect(wrapper.text()).toContain('Elden Ring');
    expect(wrapper.text()).not.toContain('The Legend of Zelda: Breath of the Wild');

    // Reset filters
    await wrapper.find('.toolbar-btn-reset').trigger('click');
    await flushPromises();
    expect(wrapper.text()).toContain('The Legend of Zelda: Breath of the Wild');

    // Switch to list view
    const listBtn = wrapper.findAll('.view-toggle-btn').find(b => b.text().includes('Lista'));
    await listBtn!.trigger('click');
    await flushPromises();
    expect(wrapper.find('.library-list').exists()).toBe(true);
    expect(wrapper.findAll('.list-row').length).toBe(2);

    // Bulk edit: enable bulk mode, select all, mark physical
    const bulkBtn = wrapper.findAll('.toolbar-btn').find(b => b.text().includes('Edición en lote'));
    await bulkBtn!.trigger('click');
    await flushPromises();
    await wrapper.find('.bulk-link-btn').trigger('click');
    await wrapper.find('.bulk-physical').trigger('click');
    await flushPromises();
    expect(wrapper.text()).toContain('💿 Físico');

    // Backlog roulette button opens roulette modal
    await wrapper.find('.toolbar-btn-roulette').trigger('click');
    await flushPromises();
    expect(wrapper.find('.roulette-card').exists()).toBe(true);
  });
});


