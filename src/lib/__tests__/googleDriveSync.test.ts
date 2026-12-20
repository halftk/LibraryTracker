import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  checkNewerDriveBackup,
  restoreDriveBackupById,
  requestGoogleDriveAccess,
  saveDriveToken,
  setLastDriveSyncTimestamp,
  getLastDriveSyncTimestamp,
} from '../googleDrive';
import { getLibraryItems, clearLibrary } from '../localDb';
import { computeSHA256 } from '../backupService';

describe('googleDrive sync helpers', () => {
  beforeEach(async () => {
    localStorage.clear();
    await clearLibrary();
    vi.restoreAllMocks();
  });

  it('returns null when Google Drive is not connected', async () => {
    const result = await checkNewerDriveBackup();
    expect(result).toBeNull();
  });

  it('detects when a newer backup exists on Google Drive', async () => {
    saveDriveToken('mock-token', 3600);
    setLastDriveSyncTimestamp('2026-12-19T10:00:00.000Z');

    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({
        files: [
          {
            id: 'file-newer',
            name: 'librarytracker-backup-2026-12-19T12-00-00.json',
            createdTime: '2026-12-19T12:00:00.000Z',
          },
        ],
      }),
    } as Response);

    const newer = await checkNewerDriveBackup();
    expect(newer).not.toBeNull();
    expect(newer?.id).toBe('file-newer');
  });

  it('returns null when local sync timestamp is already up to date', async () => {
    saveDriveToken('mock-token', 3600);
    setLastDriveSyncTimestamp('2026-12-19T12:00:00.000Z');

    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({
        files: [
          {
            id: 'file-same',
            name: 'librarytracker-backup-2026-12-19T12-00-00.json',
            createdTime: '2026-12-19T12:00:02.000Z',
          },
        ],
      }),
    } as Response);

    const newer = await checkNewerDriveBackup();
    expect(newer).toBeNull();
  });

  it('restores a Drive backup into localDb and updates sync timestamp', async () => {
    saveDriveToken('mock-token', 3600);

    const items = [
      {
        game_id: 72,
        title: 'Portal 2',
        cover_url: null,
        release_year: 2011,
        genres: ['Puzzle'],
        developers: ['Valve'],
        steam_appid: null,
        platform: 'PC',
        status: 'Jugado',
        start_date: null,
        finish_date: '2011-05-15',
        playtime_hours: 10,
        rating: 5,
        notes: 'Steam',
        lent_to: null,
      },
    ];
    const books: any[] = [];
    const payload = {
      version: 2,
      app: 'LibraryTracker',
      exported_at: '2026-12-19T12:00:00.000Z',
      item_count: 1,
      book_count: 0,
      items,
      books,
      checksum: await computeSHA256(JSON.stringify({ items, books })),
    };

    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => payload,
    } as Response);

    const res = await restoreDriveBackupById({
      id: 'file-1',
      name: 'librarytracker-backup-2026-12-19T12-00-00.json',
      createdTime: '2026-12-19T12:00:00.000Z',
    });

    expect(res.added).toBe(1);
    expect(getLastDriveSyncTimestamp()).toBe('2026-12-19T12:00:00.000Z');
    const stored = await getLibraryItems();
    expect(stored).toHaveLength(1);
    expect(stored[0].game?.title).toBe('Portal 2');
  });

  it('rejects cleanly when Chrome blocks the OAuth popup (popup_failed_to_open)', async () => {
    (window as any).google = {
      accounts: {
        oauth2: {
          initTokenClient: vi.fn((cfg: any) => ({
            requestAccessToken: () => {
              cfg.error_callback({ type: 'popup_failed_to_open' });
            },
          })),
        },
      },
    };

    await expect(requestGoogleDriveAccess('test-client-id', false)).rejects.toThrow(
      /bloqueó la ventana emergente/i
    );

    delete (window as any).google;
  });
});
