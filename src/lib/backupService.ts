/**
 * Backup & Restore Service — Core engine for LibraryTracker (Local-First)
 * Handles JSON Backup creation (v2: Games + Books, compatible with v1 Games-only)
 * with SHA-256 integrity checksum, structure validation, diff calculation,
 * and restoration directly into local IndexedDB.
 */

import type {
  DBLibraryItem,
  DBBookLibraryItem,
  CoopModes,
  GameStatus,
  BookStatus,
} from './localDb';
import {
  getLibraryItems,
  clearLibrary,
  bulkPutLibraryItems,
  getBookLibraryItems,
  clearBookLibrary,
  bulkPutBookLibraryItems,
} from './localDb';

export interface BackupPayload {
  version: 1 | 2;
  app: 'LibraryTracker';
  exported_at: string;
  item_count: number;
  book_count?: number;
  items: BackupItem[];
  books?: BookBackupItem[];
  checksum: string;
}

export interface BackupItem {
  game_id: number;
  title: string;
  cover_url: string | null;
  release_year: number | null;
  genres: string[];
  developers: string[];
  steam_appid: number | null;
  coop_modes?: CoopModes | null;
  platform: string;
  status: GameStatus;
  start_date: string | null;
  finish_date: string | null;
  playtime_hours: number;
  rating: number | null;
  notes: string | null;
  lent_to: string | null;
  owned_physical?: boolean;
  owned_digital?: boolean;
  want_physical?: boolean;
  expected_release_date?: string | null;
  target_price?: number | null;
}

export interface BookBackupItem {
  book_id: string;
  title: string;
  authors: string[];
  cover_url: string | null;
  published_year: number | null;
  publisher: string | null;
  page_count: number | null;
  categories: string[];
  isbn: string | null;
  description: string | null;
  format: string;
  status: BookStatus;
  start_date: string | null;
  finish_date: string | null;
  current_page: number;
  total_pages: number;
  rating: number | null;
  notes: string | null;
  lent_to: string | null;
  owned_physical?: boolean;
  owned_digital?: boolean;
  want_physical?: boolean;
  expected_release_date?: string | null;
  target_price?: number | null;
}

export interface DiffSummary {
  totalBackupItems: number;
  toAdd: BackupItem[];
  toUpdate: { backupItem: BackupItem; existingId: string }[];
  unchangedCount: number;
  totalBackupBooks?: number;
}

function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `lt_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * Genera un Hash SHA-256 en formato Hexadecimal usando Web Crypto API
 */
export async function computeSHA256(text: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(text);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

/**
 * Crea un objeto BackupPayload v2 completo (videojuegos + libros) con checksum SHA-256
 */
export async function createBackupPayload(
  libraryItems: DBLibraryItem[],
  bookItems: DBBookLibraryItem[] = []
): Promise<BackupPayload> {
  const items: BackupItem[] = libraryItems.map((item) => ({
    game_id: item.game_id,
    title: item.game?.title || 'Juego desconocido',
    cover_url: item.game?.cover_url || null,
    release_year: item.game?.release_year || null,
    genres: item.game?.genres || [],
    developers: item.game?.developers || [],
    steam_appid: item.game?.steam_appid || null,
    coop_modes: item.game?.coop_modes || null,
    platform: item.platform || 'PC',
    status: item.status || 'Pendiente',
    start_date: item.start_date || null,
    finish_date: item.finish_date || null,
    playtime_hours: item.playtime_hours || 0,
    rating: item.rating ?? null,
    notes: item.notes || null,
    lent_to: item.lent_to || null,
    owned_physical: Boolean(item.owned_physical),
    owned_digital: Boolean(item.owned_digital),
    want_physical: Boolean(item.want_physical),
    expected_release_date: item.expected_release_date || null,
    target_price: item.target_price ?? null,
  }));

  const books: BookBackupItem[] = bookItems.map((b) => ({
    book_id: b.book_id,
    title: b.book?.title || 'Libro desconocido',
    authors: b.book?.authors || [],
    cover_url: b.book?.cover_url || null,
    published_year: b.book?.published_year || null,
    publisher: b.book?.publisher || null,
    page_count: b.book?.page_count || null,
    categories: b.book?.categories || [],
    isbn: b.book?.isbn || null,
    description: b.book?.description || null,
    format: b.format || 'Físico',
    status: b.status || 'Pendiente',
    start_date: b.start_date || null,
    finish_date: b.finish_date || null,
    current_page: b.current_page || 0,
    total_pages: b.total_pages || 0,
    rating: b.rating ?? null,
    notes: b.notes || null,
    lent_to: b.lent_to || null,
    expected_release_date: b.expected_release_date || null,
    target_price: b.target_price ?? null,
  }));

  const serializedContent = JSON.stringify({ items, books });
  const checksum = await computeSHA256(serializedContent);

  return {
    version: 2,
    app: 'LibraryTracker',
    exported_at: new Date().toISOString(),
    item_count: items.length,
    book_count: books.length,
    items,
    books,
    checksum,
  };
}

/**
 * Valida la estructura e integridad (SHA-256) de un objeto JSON cargado (v1 o v2)
 */
export async function validateBackupPayload(
  payload: any
): Promise<{ valid: boolean; error?: string; payload?: BackupPayload }> {
  if (!payload || typeof payload !== 'object') {
    return { valid: false, error: 'El archivo no es un objeto JSON válido.' };
  }

  if (payload.app !== 'LibraryTracker' && !Array.isArray(payload)) {
    return { valid: false, error: 'El formato del archivo no corresponde a LibraryTracker.' };
  }

  let items: BackupItem[] = [];
  let books: BookBackupItem[] = [];
  const checksum: string | undefined = payload.checksum;

  if (Array.isArray(payload)) {
    items = payload;
  } else if (Array.isArray(payload.items)) {
    items = payload.items;
    if (Array.isArray(payload.books)) {
      books = payload.books;
    }
  } else {
    return { valid: false, error: 'No se encontraron juegos válidos en el archivo de copia.' };
  }

  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    if (!item.title || !item.game_id) {
      return { valid: false, error: `El registro #${i + 1} no tiene título o ID de juego válido.` };
    }
  }

  // Verificar checksum según versión (v2 usa { items, books }; v1 usa items)
  if (checksum) {
    const isV2 = payload.version === 2;
    const expectedRaw = isV2 ? JSON.stringify({ items, books }) : JSON.stringify(items);
    const calculated = await computeSHA256(expectedRaw);
    if (calculated !== checksum) {
      // Fallback por si un v1 se guardó sin version o viceversa
      const altCalculated = await computeSHA256(
        isV2 ? JSON.stringify(items) : JSON.stringify({ items, books })
      );
      if (altCalculated !== checksum) {
        return {
          valid: false,
          error:
            'Error de integridad: El checksum SHA-256 no coincide (el archivo puede estar alterado o corrupto).',
        };
      }
    }
  }

  const cleanPayload: BackupPayload = {
    version: payload.version === 2 ? 2 : 1,
    app: 'LibraryTracker',
    exported_at: payload.exported_at || new Date().toISOString(),
    item_count: items.length,
    book_count: books.length,
    items,
    books,
    checksum: checksum || (await computeSHA256(JSON.stringify({ items, books }))),
  };

  return { valid: true, payload: cleanPayload };
}

function getGameMatchKey(gameId: number, platform: string, finishDate: string | null): string {
  return `${gameId}_${(platform || 'PC').toLowerCase()}_${finishDate || ''}`;
}

/**
 * Calcula la diferencia entre la biblioteca local actual y los elementos del backup
 */
export function calculateBackupDiff(
  currentItems: DBLibraryItem[],
  backupItems: BackupItem[],
  backupBooks: BookBackupItem[] = []
): DiffSummary {
  const currentMap = new Map<string, DBLibraryItem>();
  for (const item of currentItems) {
    const key = getGameMatchKey(item.game_id, item.platform, item.finish_date);
    currentMap.set(key, item);
  }

  const toAdd: BackupItem[] = [];
  const toUpdate: { backupItem: BackupItem; existingId: string }[] = [];
  let unchangedCount = 0;

  for (const bItem of backupItems) {
    const key = getGameMatchKey(bItem.game_id, bItem.platform, bItem.finish_date);
    const existing = currentMap.get(key);

    if (!existing) {
      toAdd.push(bItem);
    } else {
      const hasChanges =
        existing.status !== bItem.status ||
        existing.rating !== bItem.rating ||
        existing.playtime_hours !== bItem.playtime_hours ||
        existing.notes !== bItem.notes ||
        existing.start_date !== bItem.start_date ||
        existing.finish_date !== bItem.finish_date ||
        existing.lent_to !== bItem.lent_to ||
        Boolean(existing.owned_physical) !== Boolean(bItem.owned_physical) ||
        Boolean(existing.owned_digital) !== Boolean(bItem.owned_digital) ||
        Boolean(existing.want_physical) !== Boolean(bItem.want_physical);

      if (hasChanges) {
        toUpdate.push({ backupItem: bItem, existingId: existing.id });
      } else {
        unchangedCount++;
      }
    }
  }

  return {
    totalBackupItems: backupItems.length,
    toAdd,
    toUpdate,
    unchangedCount,
    totalBackupBooks: backupBooks.length,
  };
}

function backupItemToDBItem(bItem: BackupItem, existingId?: string, createdAt?: string): DBLibraryItem {
  const now = new Date().toISOString();
  return {
    id: existingId || generateId(),
    game_id: bItem.game_id,
    platform: bItem.platform || 'PC',
    status: bItem.status || 'Pendiente',
    start_date: bItem.start_date || null,
    finish_date: bItem.finish_date || null,
    playtime_hours: bItem.playtime_hours || 0,
    rating: bItem.rating ?? null,
    notes: bItem.notes || null,
    lent_to: bItem.lent_to || null,
    owned_physical: Boolean(bItem.owned_physical),
    owned_digital: Boolean(bItem.owned_digital),
    want_physical: bItem.owned_physical ? false : Boolean(bItem.want_physical),
    expected_release_date: bItem.expected_release_date || null,
    target_price: bItem.target_price ?? null,
    created_at: createdAt || now,
    updated_at: now,
    game: {
      id: bItem.game_id,
      title: bItem.title,
      cover_url: bItem.cover_url || null,
      release_year: bItem.release_year || null,
      genres: bItem.genres || [],
      developers: bItem.developers || [],
      steam_appid: bItem.steam_appid || null,
      coop_modes: bItem.coop_modes || null,
    },
  };
}

function bookBackupItemToDBBookItem(b: BookBackupItem, existingId?: string, createdAt?: string): DBBookLibraryItem {
  const now = new Date().toISOString();
  return {
    id: existingId || generateId(),
    book_id: b.book_id,
    format: b.format || 'Físico',
    status: b.status || 'Pendiente',
    start_date: b.start_date || null,
    finish_date: b.finish_date || null,
    current_page: b.current_page || 0,
    total_pages: b.total_pages || 0,
    rating: b.rating ?? null,
    notes: b.notes || null,
    lent_to: b.lent_to || null,
    expected_release_date: b.expected_release_date || null,
    target_price: b.target_price ?? null,
    created_at: createdAt || now,
    updated_at: now,
    book: {
      id: b.book_id,
      title: b.title,
      authors: b.authors || [],
      cover_url: b.cover_url || null,
      published_year: b.published_year || null,
      publisher: b.publisher || null,
      page_count: b.page_count || null,
      categories: b.categories || [],
      isbn: b.isbn || null,
      description: b.description || null,
    },
  };
}

/**
 * Ejecuta el proceso de restauración en la base de datos local (IndexedDB)
 */
export async function executeRestore(
  backupItems: BackupItem[],
  mode: 'merge' | 'overwrite',
  diff?: DiffSummary,
  backupBooks: BookBackupItem[] = []
): Promise<{ added: number; updated: number; cleared: boolean; booksRestored: number }> {
  let added = 0;
  let updated = 0;
  let cleared = false;
  let booksRestored = 0;

  if (mode === 'overwrite') {
    await clearLibrary();
    cleared = true;
    const dbItems = backupItems.map((bItem) => backupItemToDBItem(bItem));
    await bulkPutLibraryItems(dbItems);
    added = dbItems.length;

    if (backupBooks.length > 0) {
      await clearBookLibrary();
      const dbBooks = backupBooks.map((b) => bookBackupItemToDBBookItem(b));
      await bulkPutBookLibraryItems(dbBooks);
      booksRestored = dbBooks.length;
    }
  } else {
    const existingItems = await getLibraryItems();
    const existingById = new Map(existingItems.map((i) => [i.id, i]));
    const calculatedDiff = diff || calculateBackupDiff(existingItems, backupItems, backupBooks);

    const toPersist: DBLibraryItem[] = [];

    for (const bItem of calculatedDiff.toAdd) {
      toPersist.push(backupItemToDBItem(bItem));
      added++;
    }

    for (const updateTarget of calculatedDiff.toUpdate) {
      const existing = existingById.get(updateTarget.existingId);
      toPersist.push(
        backupItemToDBItem(updateTarget.backupItem, updateTarget.existingId, existing?.created_at)
      );
      updated++;
    }

    if (toPersist.length > 0) {
      await bulkPutLibraryItems(toPersist);
    }

    if (backupBooks.length > 0) {
      const existingBooks = await getBookLibraryItems();
      const existingBookKeys = new Set(
        existingBooks.map((b) => `${b.book_id}_${b.format.toLowerCase()}_${b.finish_date || ''}`)
      );
      const newBooks: DBBookLibraryItem[] = [];
      for (const b of backupBooks) {
        const key = `${b.book_id}_${(b.format || 'Físico').toLowerCase()}_${b.finish_date || ''}`;
        if (!existingBookKeys.has(key)) {
          newBooks.push(bookBackupItemToDBBookItem(b));
        }
      }
      if (newBooks.length > 0) {
        await bulkPutBookLibraryItems(newBooks);
        booksRestored = newBooks.length;
      }
    }
  }

  return { added, updated, cleared, booksRestored };
}
