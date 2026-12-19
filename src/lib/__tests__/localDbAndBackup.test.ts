import { describe, it, expect, beforeEach } from 'vitest';
import { reactive } from 'vue';
import {
  getLibraryItems,
  addLibraryItem,
  updateLibraryItem,
  deleteLibraryItem,
  clearLibrary,
  getBookLibraryItems,
  addBookLibraryItem,
  clearBookLibrary,
} from '../localDb';
import {
  createBackupPayload,
  validateBackupPayload,
  calculateBackupDiff,
  executeRestore,
  computeSHA256,
} from '../backupService';

describe('localDb & backupService (Local-First)', () => {
  beforeEach(async () => {
    localStorage.clear();
    await clearLibrary();
    await clearBookLibrary();
  });

  it('performs full CRUD for games including coop_modes', async () => {
    const added = await addLibraryItem(
      {
        id: 135243,
        title: 'It Takes Two',
        cover_url: 'https://images.igdb.com/cob22v.jpg',
        release_year: 2021,
        genres: ['Platform', 'Adventure'],
        developers: ['Hazelight Studios'],
        steam_appid: null,
        coop_modes: {
          offlinecoop: true,
          offlinecoopmax: 2,
          onlinecoop: true,
          onlinecoopmax: 2,
          campaigncoop: true,
        },
      },
      {
        platform: 'PC',
        status: 'Jugado',
        start_date: null,
        finish_date: '2023-11-02',
        playtime_hours: 20,
        rating: 5,
        notes: 'EA App',
        lent_to: null,
      }
    );

    let items = await getLibraryItems();
    expect(items).toHaveLength(1);
    expect(items[0].game?.title).toBe('It Takes Two');
    expect(items[0].game?.coop_modes?.offlinecoop).toBe(true);

    await updateLibraryItem(added.id, {
      platform: 'PC',
      status: 'Jugado',
      start_date: null,
      finish_date: '2023-11-02',
      playtime_hours: 22,
      rating: 5,
      notes: 'Obra maestra coop',
      lent_to: null,
    });

    items = await getLibraryItems();
    expect(items[0].playtime_hours).toBe(22);
    expect(items[0].notes).toBe('Obra maestra coop');

    await deleteLibraryItem(added.id);
    items = await getLibraryItems();
    expect(items).toHaveLength(0);
  });

  it('validates and restores legacy v1 JSON backups including multiple playthroughs of the same game', async () => {
    const v1Items = [
      {
        game_id: 14593,
        title: 'Hollow Knight',
        cover_url: 'https://images.igdb.com/cobfzp.jpg',
        release_year: 2017,
        genres: ['Platform', 'Adventure', 'Indie'],
        developers: ['Team Cherry'],
        steam_appid: null,
        platform: 'PC',
        status: 'Jugado' as const,
        start_date: null,
        finish_date: '2018-01-26',
        playtime_hours: 40,
        rating: 5,
        notes: 'Steam',
        lent_to: null,
      },
      {
        game_id: 14593,
        title: 'Hollow Knight',
        cover_url: 'https://images.igdb.com/cobfzp.jpg',
        release_year: 2017,
        genres: ['Platform', 'Adventure', 'Indie'],
        developers: ['Team Cherry'],
        steam_appid: null,
        platform: 'PC',
        status: 'Jugado' as const,
        start_date: null,
        finish_date: '2024-06-25',
        playtime_hours: 0,
        rating: 5,
        notes: 'Steam',
        lent_to: null,
      },
    ];

    const v1Payload = {
      version: 1,
      app: 'LibraryTracker',
      exported_at: '2026-12-19T23:35:58.092Z',
      item_count: 2,
      items: v1Items,
      checksum: await computeSHA256(JSON.stringify(v1Items)),
    };

    const validation = await validateBackupPayload(v1Payload);
    expect(validation.valid).toBe(true);
    expect(validation.payload?.items).toHaveLength(2);

    const diff = calculateBackupDiff([], validation.payload!.items);
    expect(diff.toAdd).toHaveLength(2);

    const res = await executeRestore(validation.payload!.items, 'merge', diff);
    expect(res.added).toBe(2);

    const stored = await getLibraryItems();
    expect(stored).toHaveLength(2);
  });

  it('creates, validates, and restores v2 backups containing both games and books', async () => {
    await addLibraryItem(
      {
        id: 72,
        title: 'Portal 2',
        cover_url: null,
        release_year: 2011,
        genres: ['Puzzle'],
        developers: ['Valve'],
        steam_appid: null,
      },
      {
        platform: 'PC',
        status: 'Jugado',
        start_date: null,
        finish_date: '2011-05-15',
        playtime_hours: 10,
        rating: 5,
        notes: 'Steam',
        lent_to: null,
      }
    );

    await addBookLibraryItem(
      {
        id: 'book-1',
        title: 'Dune',
        authors: ['Frank Herbert'],
        cover_url: null,
        published_year: 1965,
        publisher: 'Chilton Books',
        page_count: 412,
        categories: ['Sci-Fi'],
        isbn: null,
        description: null,
      },
      {
        format: 'Físico',
        status: 'Leído',
        start_date: null,
        finish_date: '2025-01-10',
        current_page: 412,
        total_pages: 412,
        rating: 5,
        notes: null,
        lent_to: null,
      }
    );

    const payload = await createBackupPayload(await getLibraryItems(), await getBookLibraryItems());
    expect(payload.version).toBe(2);
    expect(payload.item_count).toBe(1);
    expect(payload.book_count).toBe(1);

    const validation = await validateBackupPayload(payload);
    expect(validation.valid).toBe(true);

    // Tamper detection
    const tampered = { ...payload, items: [{ ...payload.items[0], title: 'Hacked' }] };
    const tamperedValidation = await validateBackupPayload(tampered);
    expect(tamperedValidation.valid).toBe(false);

    // Overwrite restore after clearing
    await clearLibrary();
    await clearBookLibrary();
    const restored = await executeRestore(payload.items, 'overwrite', undefined, payload.books);
    expect(restored.added).toBe(1);
    expect(restored.booksRestored).toBe(1);
    expect(await getLibraryItems()).toHaveLength(1);
    expect(await getBookLibraryItems()).toHaveLength(1);
  });

  it('handles Vue reactive Proxy objects without structuredClone errors', async () => {
    const reactiveItems = reactive([
      {
        game_id: 405448,
        title: 'Xenoblade Chronicles 3',
        cover_url: null,
        release_year: 2026,
        genres: ['RPG', 'Adventure'],
        developers: ['Monolith Soft'],
        steam_appid: null,
        coop_modes: null,
        platform: 'Switch 2',
        status: 'En curso' as const,
        start_date: null,
        finish_date: null,
        playtime_hours: 0,
        rating: 5,
        notes: null,
        lent_to: null,
      },
    ]);

    const res = await executeRestore(reactiveItems, 'overwrite');
    expect(res.added).toBe(1);

    const stored = await getLibraryItems();
    expect(stored).toHaveLength(1);
    // Verify the stored object is deeply structuredClone-safe (no Proxy inside)
    expect(() => structuredClone(stored[0])).not.toThrow();
  });
});
