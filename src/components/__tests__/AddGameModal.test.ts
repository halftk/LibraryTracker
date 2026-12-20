import { describe, it, expect, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import AddGameModal from '../AddGameModal.vue';

// Mock localDb & Google Drive helpers
vi.mock('../../lib/localDb', () => ({
  getLibraryItems: vi.fn().mockResolvedValue([]),
  addLibraryItem: vi.fn().mockResolvedValue({ id: 'item-1' }),
  updateLibraryItem: vi.fn().mockResolvedValue({ id: 'item-1' }),
}));

vi.mock('../../lib/googleDrive', () => ({
  triggerAutoDriveBackupIfEnabled: vi.fn().mockResolvedValue(undefined),
}));

describe('AddGameModal.vue', () => {
  const mockGame = {
    igdb_id: 1020,
    title: 'Super Mario Odyssey',
    cover_url: 'https://images.igdb.com/co123.jpg',
    release_year: 2017,
    genres: ['Platform', 'Adventure'],
    developers: ['Nintendo'],
    platforms: ['Nintendo Switch'],
    summary: 'A 3D platformer game.',
    steam_appid: null,
  };

  const mountModal = (props = {}) => {
    return mount(AddGameModal, {
      props: {
        game: mockGame,
        ...props,
      },
      global: {
        stubs: {
          Teleport: true,
        },
      },
    });
  };

  it('mounts cleanly without initialization or TDZ errors', () => {
    const wrapper = mountModal();

    expect(wrapper.exists()).toBe(true);
    expect(wrapper.text()).toContain('Super Mario Odyssey');
    expect(wrapper.text()).toContain('2017');
    expect(wrapper.text()).toContain('Nintendo');
  });

  it('renders platform options grouped correctly', () => {
    const wrapper = mountModal();

    const options = wrapper.findAll('option');
    const optionTexts = options.map(o => o.text());

    expect(optionTexts).toContain('PlayStation 5');
    expect(optionTexts).toContain('Nintendo Switch');
    expect(optionTexts).toContain('Nintendo Switch 2');
    expect(optionTexts).toContain('Xbox Series X/S');
  });

  it('emits close event when close button is clicked', async () => {
    const wrapper = mountModal();

    const closeBtn = wrapper.find('.modal-close');
    await closeBtn.trigger('click');

    expect(wrapper.emitted('close')).toBeTruthy();
  });

  it('toggles physical/digital/want_physical and disables want_physical when physical is owned', async () => {
    const wrapper = mountModal();

    const physicalBtn = wrapper.find('.format-physical');
    const digitalBtn = wrapper.find('.format-digital');
    const wantBtn = wrapper.find('.format-want');

    expect(physicalBtn.exists()).toBe(true);
    expect(digitalBtn.exists()).toBe(true);
    expect(wantBtn.exists()).toBe(true);

    // Enable Digital + Want Physical
    await digitalBtn.trigger('click');
    await wantBtn.trigger('click');
    expect(digitalBtn.classes()).toContain('active');
    expect(wantBtn.classes()).toContain('active');

    // Enabling Physical automatically clears and disables Want Physical
    await physicalBtn.trigger('click');
    expect(physicalBtn.classes()).toContain('active');
    expect(digitalBtn.classes()).toContain('active');
    expect(wantBtn.classes()).not.toContain('active');
    expect((wantBtn.element as HTMLButtonElement).disabled).toBe(true);
  });
});

