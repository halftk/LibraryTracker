/**
 * Local-First IndexedDB Storage Engine for LibraryTracker
 * Persists games and books directly on the device using IndexedDB,
 * requests persistent storage via StorageManager API, and falls back
 * gracefully to memory/localStorage in non-IndexedDB environments (SSR/tests).
 */

export interface CoopModes {
  offlinecoop: boolean;
  offlinecoopmax: number;
  onlinecoop: boolean;
  onlinecoopmax: number;
  campaigncoop: boolean;
}

export type GameStatus = 'Deseado' | 'Pendiente' | 'En curso' | 'Jugado' | 'Abandonado' | 'Prestado';
export type BookStatus = 'Deseado' | 'Pendiente' | 'Leyendo' | 'Leído' | 'Abandonado' | 'Prestado';

export interface DBGame {
  id: number;
  title: string;
  cover_url: string | null;
  release_year: number | null;
  genres: string[];
  developers: string[];
  steam_appid: number | null;
  coop_modes?: CoopModes | null;
}

export interface DBLibraryItem {
  id: string;
  game_id: number;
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
  created_at: string;
  updated_at: string;
  game?: DBGame;
}

export interface DBBook {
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
}

export interface DBBookLibraryItem {
  id: string;
  book_id: string;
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
  created_at: string;
  updated_at: string;
  book?: DBBook;
}

const DB_NAME = 'LibraryTrackerDB';
const DB_VERSION = 1;
const STORE_GAMES = 'game_library_items';
const STORE_BOOKS = 'book_library_items';

const LEGACY_GAMES_KEY = 'libraryItems';
const LEGACY_BOOKS_KEY = 'bookLibraryItems';

let dbPromise: Promise<IDBDatabase> | null = null;
let persistenceRequested = false;
let legacyMigrationDone = false;

function hasIndexedDB(): boolean {
  return typeof indexedDB !== 'undefined' && indexedDB !== null;
}

function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `lt_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * Solicita al navegador almacenamiento persistente para evitar que el SO/navegador
 * purgue IndexedDB bajo presión de disco.
 */
export async function requestPersistentStorage(): Promise<boolean> {
  if (persistenceRequested) return true;
  persistenceRequested = true;
  try {
    if (typeof navigator !== 'undefined' && navigator.storage && typeof navigator.storage.persist === 'function') {
      const alreadyPersisted = await navigator.storage.persisted();
      if (alreadyPersisted) return true;
      return await navigator.storage.persist();
    }
  } catch {
    // Silencioso si el navegador no soporta persist()
  }
  return false;
}

function openDB(): Promise<IDBDatabase> {
  if (!hasIndexedDB()) {
    return Promise.reject(new Error('IndexedDB is not available'));
  }
  if (dbPromise) return dbPromise;

  requestPersistentStorage().catch(() => {});

  dbPromise = new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_GAMES)) {
        const gameStore = db.createObjectStore(STORE_GAMES, { keyPath: 'id' });
        gameStore.createIndex('game_id', 'game_id', { unique: false });
        gameStore.createIndex('status', 'status', { unique: false });
        gameStore.createIndex('created_at', 'created_at', { unique: false });
      }
      if (!db.objectStoreNames.contains(STORE_BOOKS)) {
        const bookStore = db.createObjectStore(STORE_BOOKS, { keyPath: 'id' });
        bookStore.createIndex('book_id', 'book_id', { unique: false });
        bookStore.createIndex('status', 'status', { unique: false });
        bookStore.createIndex('created_at', 'created_at', { unique: false });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => {
      dbPromise = null;
      reject(request.error || new Error('Failed to open IndexedDB'));
    };
  });

  return dbPromise;
}

function getAllFromStore<T>(db: IDBDatabase, storeName: string): Promise<T[]> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const store = tx.objectStore(storeName);
    const req = store.getAll();
    req.onsuccess = () => resolve((req.result || []) as T[]);
    req.onerror = () => reject(req.error);
  });
}

/**
 * Elimina cualquier Proxy reactivo de Vue (u otros wrappers no clonables)
 * para garantizar compatibilidad con el algoritmo Structured Clone de IndexedDB.
 */
function toPlainCloneable<T>(value: T): T {
  return JSON.parse(JSON.stringify(value));
}

function putInStore<T>(db: IDBDatabase, storeName: string, item: T): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    store.put(toPlainCloneable(item));
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

function bulkPutInStore<T>(db: IDBDatabase, storeName: string, items: T[]): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    for (const item of items) {
      store.put(toPlainCloneable(item));
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

function deleteFromStore(db: IDBDatabase, storeName: string, id: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    store.delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

function clearStore(db: IDBDatabase, storeName: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    store.clear();
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

function readLegacyStorage<T>(key: string): T[] {
  if (typeof localStorage === 'undefined') return [];
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T[]) : [];
  } catch {
    return [];
  }
}

function writeLegacyStorage<T>(key: string, items: T[]) {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(key, JSON.stringify(items));
  } catch {
    // Ignore quota errors in fallback
  }
}

function normalizeLegacyGameItem(raw: any): DBLibraryItem {
  const gameId = raw.game?.id ?? raw.game?.igdb_id ?? raw.game_id ?? 0;
  const now = new Date().toISOString();
  return {
    id: raw.id || generateId(),
    game_id: gameId,
    platform: raw.platform || 'PC',
    status: raw.status || 'Pendiente',
    start_date: raw.start_date || null,
    finish_date: raw.finish_date || null,
    playtime_hours: Number(raw.playtime_hours) || 0,
    rating: raw.rating ?? null,
    notes: raw.notes || null,
    lent_to: raw.lent_to || null,
    owned_physical: Boolean(raw.owned_physical),
    owned_digital: Boolean(raw.owned_digital),
    want_physical: Boolean(raw.want_physical),
    expected_release_date: raw.expected_release_date || null,
    target_price: raw.target_price ?? null,
    created_at: raw.created_at || now,
    updated_at: raw.updated_at || now,
    game: {
      id: gameId,
      title: raw.game?.title || raw.title || 'Juego sin título',
      cover_url: raw.game?.cover_url ?? raw.cover_url ?? null,
      release_year: raw.game?.release_year ?? raw.release_year ?? null,
      genres: Array.isArray(raw.game?.genres) ? raw.game.genres : [],
      developers: Array.isArray(raw.game?.developers) ? raw.game.developers : [],
      steam_appid: raw.game?.steam_appid ?? null,
      coop_modes: raw.game?.coop_modes ?? null,
    },
  };
}

function normalizeLegacyBookItem(raw: any): DBBookLibraryItem {
  const bookId = raw.book?.id ?? raw.book_id ?? generateId();
  const now = new Date().toISOString();
  return {
    id: raw.id || generateId(),
    book_id: bookId,
    format: raw.format || 'Físico',
    status: raw.status || 'Pendiente',
    start_date: raw.start_date || null,
    finish_date: raw.finish_date || null,
    current_page: Number(raw.current_page) || 0,
    total_pages: Number(raw.total_pages) || 0,
    rating: raw.rating ?? null,
    notes: raw.notes || null,
    lent_to: raw.lent_to || null,
    owned_physical: Boolean(raw.owned_physical),
    owned_digital: Boolean(raw.owned_digital),
    want_physical: Boolean(raw.want_physical),
    expected_release_date: raw.expected_release_date || null,
    target_price: raw.target_price ?? null,
    created_at: raw.created_at || now,
    updated_at: raw.updated_at || now,
    book: {
      id: bookId,
      title: raw.book?.title || raw.title || 'Libro sin título',
      authors: Array.isArray(raw.book?.authors) ? raw.book.authors : [],
      cover_url: raw.book?.cover_url ?? null,
      published_year: raw.book?.published_year ?? null,
      publisher: raw.book?.publisher ?? null,
      page_count: raw.book?.page_count ?? null,
      categories: Array.isArray(raw.book?.categories) ? raw.book.categories : [],
      isbn: raw.book?.isbn ?? null,
      description: raw.book?.description ?? null,
    },
  };
}

async function migrateLegacyLocalStorageIfNeeded(db: IDBDatabase): Promise<void> {
  if (legacyMigrationDone) return;
  legacyMigrationDone = true;

  try {
    const existingGames = await getAllFromStore<DBLibraryItem>(db, STORE_GAMES);
    if (existingGames.length === 0) {
      const legacyGames = readLegacyStorage<any>(LEGACY_GAMES_KEY);
      if (legacyGames.length > 0) {
        await bulkPutInStore(db, STORE_GAMES, legacyGames.map(normalizeLegacyGameItem));
      }
    }

    const existingBooks = await getAllFromStore<DBBookLibraryItem>(db, STORE_BOOKS);
    if (existingBooks.length === 0) {
      const legacyBooks = readLegacyStorage<any>(LEGACY_BOOKS_KEY);
      if (legacyBooks.length > 0) {
        await bulkPutInStore(db, STORE_BOOKS, legacyBooks.map(normalizeLegacyBookItem));
      }
    }
  } catch (err) {
    console.warn('⚠️ No se pudo migrar datos previos de localStorage a IndexedDB:', err);
  }
}

function sortByCreatedDesc<T extends { created_at?: string }>(items: T[]): T[] {
  return [...items].sort((a, b) => {
    const tA = a.created_at ? new Date(a.created_at).getTime() : 0;
    const tB = b.created_at ? new Date(b.created_at).getTime() : 0;
    return tB - tA;
  });
}

// ── GAMES CRUD ───────────────────────────────────────────────────────────────

export async function getLibraryItems(): Promise<DBLibraryItem[]> {
  if (!hasIndexedDB()) {
    return sortByCreatedDesc(readLegacyStorage<any>(LEGACY_GAMES_KEY).map(normalizeLegacyGameItem));
  }
  const db = await openDB();
  await migrateLegacyLocalStorageIfNeeded(db);
  const items = await getAllFromStore<DBLibraryItem>(db, STORE_GAMES);
  return sortByCreatedDesc(items);
}

export async function addLibraryItem(
  game: DBGame,
  itemData: {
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
): Promise<DBLibraryItem> {
  const now = new Date().toISOString();
  const newItem: DBLibraryItem = {
    id: generateId(),
    game_id: game.id,
    platform: itemData.platform,
    status: itemData.status,
    start_date: itemData.start_date,
    finish_date: itemData.finish_date,
    playtime_hours: itemData.playtime_hours || 0,
    rating: itemData.rating,
    notes: itemData.notes,
    lent_to: itemData.lent_to,
    owned_physical: Boolean(itemData.owned_physical),
    owned_digital: Boolean(itemData.owned_digital),
    want_physical: itemData.owned_physical ? false : Boolean(itemData.want_physical),
    expected_release_date: itemData.expected_release_date || null,
    target_price: itemData.target_price ?? null,
    created_at: now,
    updated_at: now,
    game: { ...game },
  };

  if (!hasIndexedDB()) {
    const existing = readLegacyStorage<any>(LEGACY_GAMES_KEY);
    existing.unshift(newItem);
    writeLegacyStorage(LEGACY_GAMES_KEY, existing);
    return newItem;
  }

  const db = await openDB();
  await putInStore(db, STORE_GAMES, newItem);
  return newItem;
}

export async function updateLibraryItem(
  id: string,
  itemData: {
    game_id?: number;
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
  },
  game?: DBGame
): Promise<DBLibraryItem> {
  const all = await getLibraryItems();
  const current = all.find((i) => i.id === id);
  const now = new Date().toISOString();
  const ownedPhysical = itemData.owned_physical !== undefined
    ? Boolean(itemData.owned_physical)
    : Boolean(current?.owned_physical);
  const ownedDigital = itemData.owned_digital !== undefined
    ? Boolean(itemData.owned_digital)
    : Boolean(current?.owned_digital);
  const wantPhysical = ownedPhysical
    ? false
    : (itemData.want_physical !== undefined
        ? Boolean(itemData.want_physical)
        : Boolean(current?.want_physical));

  const updated: DBLibraryItem = {
    id,
    game_id: game ? game.id : (itemData.game_id ?? current?.game_id ?? 0),
    platform: itemData.platform,
    status: itemData.status,
    start_date: itemData.start_date,
    finish_date: itemData.finish_date,
    playtime_hours: itemData.playtime_hours || 0,
    rating: itemData.rating,
    notes: itemData.notes,
    lent_to: itemData.lent_to,
    owned_physical: ownedPhysical,
    owned_digital: ownedDigital,
    want_physical: wantPhysical,
    expected_release_date: itemData.expected_release_date !== undefined
      ? itemData.expected_release_date
      : (current?.expected_release_date ?? null),
    target_price: itemData.target_price !== undefined
      ? itemData.target_price
      : (current?.target_price ?? null),
    created_at: current?.created_at || now,
    updated_at: now,
    game: game ? { ...game } : current?.game,
  };

  if (!hasIndexedDB()) {
    const existing = readLegacyStorage<any>(LEGACY_GAMES_KEY).map(normalizeLegacyGameItem);
    const idx = existing.findIndex((i) => i.id === id);
    if (idx !== -1) existing[idx] = updated;
    else existing.unshift(updated);
    writeLegacyStorage(LEGACY_GAMES_KEY, existing);
    return updated;
  }

  const db = await openDB();
  await putInStore(db, STORE_GAMES, updated);
  return updated;
}

export async function deleteLibraryItem(id: string): Promise<void> {
  if (!hasIndexedDB()) {
    const existing = readLegacyStorage<any>(LEGACY_GAMES_KEY).filter((i) => i.id !== id);
    writeLegacyStorage(LEGACY_GAMES_KEY, existing);
    return;
  }

  const db = await openDB();
  await deleteFromStore(db, STORE_GAMES, id);
}

export async function clearLibrary(): Promise<void> {
  if (!hasIndexedDB()) {
    writeLegacyStorage(LEGACY_GAMES_KEY, []);
    return;
  }

  const db = await openDB();
  await clearStore(db, STORE_GAMES);
}

export async function bulkPutLibraryItems(items: DBLibraryItem[]): Promise<void> {
  if (items.length === 0) return;

  if (!hasIndexedDB()) {
    const existing = readLegacyStorage<any>(LEGACY_GAMES_KEY).map(normalizeLegacyGameItem);
    const map = new Map(existing.map((i) => [i.id, i]));
    for (const item of items) {
      map.set(item.id, item);
    }
    writeLegacyStorage(LEGACY_GAMES_KEY, Array.from(map.values()));
    return;
  }

  const db = await openDB();
  await bulkPutInStore(db, STORE_GAMES, items);
}

// ── BOOKS CRUD ───────────────────────────────────────────────────────────────

export async function getBookLibraryItems(): Promise<DBBookLibraryItem[]> {
  if (!hasIndexedDB()) {
    return sortByCreatedDesc(readLegacyStorage<any>(LEGACY_BOOKS_KEY).map(normalizeLegacyBookItem));
  }
  const db = await openDB();
  await migrateLegacyLocalStorageIfNeeded(db);
  const items = await getAllFromStore<DBBookLibraryItem>(db, STORE_BOOKS);
  return sortByCreatedDesc(items);
}

export async function addBookLibraryItem(
  book: DBBook,
  itemData: {
    format: string;
    status: BookStatus;
    start_date: string | null;
    finish_date: string | null;
    current_page: number;
    total_pages: number;
    rating: number | null;
    notes: string | null;
    lent_to: string | null;
    expected_release_date?: string | null;
    target_price?: number | null;
  }
): Promise<DBBookLibraryItem> {
  const now = new Date().toISOString();
  const newItem: DBBookLibraryItem = {
    id: generateId(),
    book_id: book.id,
    format: itemData.format || 'Físico',
    status: itemData.status || 'Pendiente',
    start_date: itemData.start_date,
    finish_date: itemData.finish_date,
    current_page: itemData.current_page || 0,
    total_pages: itemData.total_pages || book.page_count || 0,
    rating: itemData.rating,
    notes: itemData.notes,
    lent_to: itemData.lent_to,
    expected_release_date: itemData.expected_release_date || null,
    target_price: itemData.target_price ?? null,
    created_at: now,
    updated_at: now,
    book: { ...book },
  };

  if (!hasIndexedDB()) {
    const existing = readLegacyStorage<any>(LEGACY_BOOKS_KEY);
    existing.unshift(newItem);
    writeLegacyStorage(LEGACY_BOOKS_KEY, existing);
    return newItem;
  }

  const db = await openDB();
  await putInStore(db, STORE_BOOKS, newItem);
  return newItem;
}

export async function updateBookLibraryItem(
  id: string,
  itemData: {
    book_id?: string;
    format: string;
    status: BookStatus;
    start_date: string | null;
    finish_date: string | null;
    current_page: number;
    total_pages: number;
    rating: number | null;
    notes: string | null;
    lent_to: string | null;
    expected_release_date?: string | null;
    target_price?: number | null;
  },
  book?: DBBook
): Promise<DBBookLibraryItem> {
  const all = await getBookLibraryItems();
  const current = all.find((i) => i.id === id);
  const now = new Date().toISOString();

  const updated: DBBookLibraryItem = {
    id,
    book_id: book ? book.id : (itemData.book_id ?? current?.book_id ?? ''),
    format: itemData.format || 'Físico',
    status: itemData.status || 'Pendiente',
    start_date: itemData.start_date,
    finish_date: itemData.finish_date,
    current_page: itemData.current_page || 0,
    total_pages: itemData.total_pages || 0,
    rating: itemData.rating,
    notes: itemData.notes,
    lent_to: itemData.lent_to,
    expected_release_date: itemData.expected_release_date !== undefined
      ? itemData.expected_release_date
      : (current?.expected_release_date ?? null),
    target_price: itemData.target_price !== undefined
      ? itemData.target_price
      : (current?.target_price ?? null),
    created_at: current?.created_at || now,
    updated_at: now,
    book: book ? { ...book } : current?.book,
  };

  if (!hasIndexedDB()) {
    const existing = readLegacyStorage<any>(LEGACY_BOOKS_KEY).map(normalizeLegacyBookItem);
    const idx = existing.findIndex((i) => i.id === id);
    if (idx !== -1) existing[idx] = updated;
    else existing.unshift(updated);
    writeLegacyStorage(LEGACY_BOOKS_KEY, existing);
    return updated;
  }

  const db = await openDB();
  await putInStore(db, STORE_BOOKS, updated);
  return updated;
}

export async function deleteBookLibraryItem(id: string): Promise<void> {
  if (!hasIndexedDB()) {
    const existing = readLegacyStorage<any>(LEGACY_BOOKS_KEY).filter((i) => i.id !== id);
    writeLegacyStorage(LEGACY_BOOKS_KEY, existing);
    return;
  }

  const db = await openDB();
  await deleteFromStore(db, STORE_BOOKS, id);
}

export async function clearBookLibrary(): Promise<void> {
  if (!hasIndexedDB()) {
    writeLegacyStorage(LEGACY_BOOKS_KEY, []);
    return;
  }

  const db = await openDB();
  await clearStore(db, STORE_BOOKS);
}

export async function bulkPutBookLibraryItems(items: DBBookLibraryItem[]): Promise<void> {
  if (items.length === 0) return;

  if (!hasIndexedDB()) {
    const existing = readLegacyStorage<any>(LEGACY_BOOKS_KEY).map(normalizeLegacyBookItem);
    const map = new Map(existing.map((i) => [i.id, i]));
    for (const item of items) {
      map.set(item.id, item);
    }
    writeLegacyStorage(LEGACY_BOOKS_KEY, Array.from(map.values()));
    return;
  }

  const db = await openDB();
  await bulkPutInStore(db, STORE_BOOKS, items);
}
