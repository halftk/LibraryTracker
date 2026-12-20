/**
 * Google Drive API Service — Sync & Automatic Backup for LibraryTracker
 * Uses appDataFolder (https://www.googleapis.com/auth/drive.appdata)
 * to store backups in the user's hidden private application folder.
 */

export interface DriveBackupFile {
  id: string;
  name: string;
  createdTime: string;
  size?: string;
  md5Checksum?: string;
}

const GDRIVE_SCOPE = 'https://www.googleapis.com/auth/drive.appdata';
const STORAGE_KEY_TOKEN = 'librarytracker_gdrive_token';
const STORAGE_KEY_LAST_BACKUP = 'librarytracker_gdrive_last_backup';
const STORAGE_KEY_LAST_SYNCED = 'librarytracker_gdrive_last_synced';
const STORAGE_KEY_AUTO_BACKUP = 'librarytracker_gdrive_auto_backup';
const STORAGE_KEY_CONNECTED = 'librarytracker_gdrive_is_connected';

export interface DriveTokenState {
  accessToken: string;
  expiresAt: number;
}

export function isDriveConnectedInStorage(): boolean {
  return localStorage.getItem(STORAGE_KEY_CONNECTED) === 'true';
}

export function setDriveConnectedInStorage(connected: boolean) {
  if (connected) {
    localStorage.setItem(STORAGE_KEY_CONNECTED, 'true');
  } else {
    localStorage.removeItem(STORAGE_KEY_CONNECTED);
  }
}

/**
 * Obtiene el token guardado en localStorage si aún no ha caducado
 */
export function getSavedDriveToken(): string | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_TOKEN);
    if (!raw) return null;
    const data: DriveTokenState = JSON.parse(raw);
    if (Date.now() >= data.expiresAt - 60000) {
      localStorage.removeItem(STORAGE_KEY_TOKEN);
      return null;
    }
    return data.accessToken;
  } catch {
    return null;
  }
}

/**
 * Guarda el token de acceso con su tiempo de expiración y marca Drive como conectado
 */
export function saveDriveToken(accessToken: string, expiresInSeconds: number = 3600) {
  const data: DriveTokenState = {
    accessToken,
    expiresAt: Date.now() + expiresInSeconds * 1000,
  };
  localStorage.setItem(STORAGE_KEY_TOKEN, JSON.stringify(data));
  setDriveConnectedInStorage(true);
}

/**
 * Elimina el token de acceso guardado y el estado de conexión
 */
export function clearDriveToken() {
  localStorage.removeItem(STORAGE_KEY_TOKEN);
  localStorage.removeItem(STORAGE_KEY_CONNECTED);
}

/**
 * Obtiene la fecha de la última copia realizada en Google Drive
 */
export function getLastBackupTimestamp(): string | null {
  return localStorage.getItem(STORAGE_KEY_LAST_BACKUP);
}

/**
 * Guarda la marca de tiempo de la última copia de seguridad
 */
export function setLastBackupTimestamp(isoDate: string) {
  localStorage.setItem(STORAGE_KEY_LAST_BACKUP, isoDate);
}

/**
 * Obtiene la fecha de la última sincronización (subida o restauración) con Google Drive
 */
export function getLastDriveSyncTimestamp(): string | null {
  return localStorage.getItem(STORAGE_KEY_LAST_SYNCED) || getLastBackupTimestamp();
}

/**
 * Guarda la marca de tiempo de la última sincronización con Google Drive
 */
export function setLastDriveSyncTimestamp(isoDate: string) {
  localStorage.setItem(STORAGE_KEY_LAST_SYNCED, isoDate);
}

/**
 * Comprueba si el auto-backup está activado
 */
export function isAutoBackupEnabled(): boolean {
  return localStorage.getItem(STORAGE_KEY_AUTO_BACKUP) === 'true';
}

/**
 * Configura la preferencia de auto-backup
 */
export function setAutoBackupEnabled(enabled: boolean) {
  localStorage.setItem(STORAGE_KEY_AUTO_BACKUP, enabled ? 'true' : 'false');
}

const STORAGE_KEY_CUSTOM_CLIENT_ID = 'librarytracker_custom_gdrive_client_id';

export function getCustomClientId(): string {
  return localStorage.getItem(STORAGE_KEY_CUSTOM_CLIENT_ID) || '';
}

export function setCustomClientId(clientId: string) {
  if (clientId.trim()) {
    localStorage.setItem(STORAGE_KEY_CUSTOM_CLIENT_ID, clientId.trim());
  } else {
    localStorage.removeItem(STORAGE_KEY_CUSTOM_CLIENT_ID);
  }
}

let cachedGoogleClientId: string | null = null;
let gisScriptPromise: Promise<void> | null = null;

function getSyncGoogleClientId(clientId?: string): string {
  const winClientId = typeof window !== 'undefined' ? (window as any).__GOOGLE_CLIENT_ID : '';
  return (
    clientId ||
    getCustomClientId() ||
    cachedGoogleClientId ||
    winClientId ||
    import.meta.env.GOOGLE_CLIENT_ID ||
    import.meta.env.PUBLIC_GOOGLE_CLIENT_ID ||
    ''
  ).trim();
}

function loadGisScript(): Promise<void> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Google Identity Services solo está disponible en el navegador.'));
  }
  if (typeof (window as any).google !== 'undefined' && (window as any).google.accounts?.oauth2) {
    return Promise.resolve();
  }
  if (gisScriptPromise) return gisScriptPromise;

  gisScriptPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector('script[src="https://accounts.google.com/gsi/client"]') as HTMLScriptElement | null;
    if (existing) {
      if (typeof (window as any).google !== 'undefined' && (window as any).google.accounts?.oauth2) {
        resolve();
        return;
      }
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener('error', () => {
        gisScriptPromise = null;
        reject(new Error('No se pudo cargar la librería Google Identity Services.'));
      }, { once: true });
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => {
      gisScriptPromise = null;
      reject(new Error('No se pudo cargar la librería Google Identity Services.'));
    };
    document.head.appendChild(script);
  });

  return gisScriptPromise;
}

/**
 * Precarga el Client ID y la librería Google Identity Services en segundo plano
 * para que al pulsar "Conectar Google Drive" el popup se abra de forma síncrona
 * dentro del gesto del usuario (evitando el bloqueo de popups en Chrome de escritorio).
 */
export async function preloadGoogleDriveAuth(): Promise<void> {
  if (typeof window === 'undefined') return;
  const tasks: Promise<unknown>[] = [loadGisScript().catch(() => {})];

  if (!getSyncGoogleClientId()) {
    tasks.push(
      fetch('/api/config/google-client-id')
        .then(async (res) => {
          if (res.ok) {
            const data = await res.json();
            if (data.clientId) cachedGoogleClientId = String(data.clientId).trim();
          }
        })
        .catch(() => {})
    );
  }

  await Promise.all(tasks);
}

/**
 * Solicita autorización del usuario con Google Identity Services (GIS)
 * Abre el popup oficial de Google OAuth o intenta renovación silenciosa si silent = true
 */
export function requestGoogleDriveAccess(clientId?: string, silent: boolean = false): Promise<string> {
  const syncClientId = getSyncGoogleClientId(clientId);
  const gisReady =
    typeof window !== 'undefined' &&
    typeof (window as any).google !== 'undefined' &&
    Boolean((window as any).google.accounts?.oauth2);

  // Camino rápido síncrono: preserva el gesto de clic del usuario para Chrome Desktop
  if (syncClientId && gisReady) {
    return new Promise((resolve, reject) => {
      initOAuthFlow(syncClientId, resolve, reject, silent);
    });
  }

  // Fallback asíncrono si aún no se había precargado
  return (async () => {
    let gClientId = syncClientId;

    if (!gClientId) {
      try {
        const res = await fetch('/api/config/google-client-id');
        if (res.ok) {
          const data = await res.json();
          if (data.clientId) {
            gClientId = String(data.clientId).trim();
            cachedGoogleClientId = gClientId;
          }
        }
      } catch {
        // Fallback
      }
    }

    if (!gClientId) {
      throw new Error(
        'Falta la clave Client ID de Google OAuth. Configura GOOGLE_CLIENT_ID en tu archivo .env o en Vercel.'
      );
    }

    await loadGisScript();

    return new Promise<string>((resolve, reject) => {
      initOAuthFlow(gClientId, resolve, reject, silent);
    });
  })();
}

function initOAuthFlow(
  clientId: string,
  resolve: (token: string) => void,
  reject: (err: Error) => void,
  silent: boolean = false
) {
  let settled = false;
  let timer: ReturnType<typeof setTimeout> | null = null;

  const finishResolve = (token: string) => {
    if (settled) return;
    settled = true;
    if (timer) clearTimeout(timer);
    resolve(token);
  };

  const finishReject = (err: Error) => {
    if (settled) return;
    settled = true;
    if (timer) clearTimeout(timer);
    reject(err);
  };

  if (silent) {
    timer = setTimeout(() => {
      finishReject(new Error('Tiempo de espera agotado al renovar la sesión de Google Drive.'));
    }, 8000);
  }

  try {
    const tokenClient = (window as any).google.accounts.oauth2.initTokenClient({
      client_id: clientId,
      scope: GDRIVE_SCOPE,
      callback: (response: any) => {
        if (response.error) {
          finishReject(new Error(`Error de autenticación con Google: ${response.error}`));
          return;
        }
        if (response.access_token) {
          const expiresIn = response.expires_in ? parseInt(response.expires_in, 10) : 3600;
          saveDriveToken(response.access_token, expiresIn);
          finishResolve(response.access_token);
        } else {
          finishReject(new Error('No se recibió el token de acceso de Google.'));
        }
      },
      error_callback: (err: any) => {
        if (err?.type === 'popup_failed_to_open') {
          finishReject(
            new Error(
              'El navegador bloqueó la ventana emergente de Google. Permite los popups para este sitio en la barra de direcciones y vuelve a intentarlo.'
            )
          );
          return;
        }
        if (err?.type === 'popup_closed') {
          finishReject(
            new Error('Se cerró la ventana de Google antes de completar la conexión.')
          );
          return;
        }
        finishReject(
          new Error(err?.message || `Error al abrir el inicio de sesión de Google (${err?.type || 'desconocido'}).`)
        );
      },
    });

    if (silent) {
      tokenClient.requestAccessToken({ prompt: '' });
    } else {
      tokenClient.requestAccessToken({ prompt: 'consent' });
    }
  } catch (err: any) {
    finishReject(err instanceof Error ? err : new Error(String(err)));
  }
}

/**
 * Garantiza la obtención de un token válido de Google Drive.
 * 1. Si existe un token válido en localStorage, lo devuelve inmediatamente.
 * 2. Si el token caducó pero el usuario ya estaba conectado, intenta refrescarlo de forma silenciosa.
 * 3. Si no es posible renovar en segundo plano, devuelve null.
 */
export async function ensureValidDriveToken(silentIfPossible: boolean = true): Promise<string | null> {
  const existingToken = getSavedDriveToken();
  if (existingToken) {
    return existingToken;
  }

  if (isDriveConnectedInStorage() && silentIfPossible) {
    try {
      const newToken = await requestGoogleDriveAccess(undefined, true);
      return newToken;
    } catch (err) {
      console.warn('⚡ No se pudo renovar silenciosamente el token de Google Drive:', err);
      return null;
    }
  }

  return null;
}

/**
 * Lista todos los archivos de backup guardados en appDataFolder ordenados por fecha descendente
 */
export async function listDriveBackups(token: string): Promise<DriveBackupFile[]> {
  const url =
    'https://www.googleapis.com/drive/v3/files?' +
    new URLSearchParams({
      spaces: 'appDataFolder',
      fields: 'files(id, name, createdTime, size, md5Checksum)',
      orderBy: 'createdTime desc',
      pageSize: '20',
    });

  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!res.ok) {
    if (res.status === 401) {
      clearDriveToken();
      throw new Error('La sesión de Google Drive ha expirado. Por favor, vuelve a conectar.');
    }
    const errText = await res.text();
    throw new Error(`Error al consultar Google Drive: ${errText}`);
  }

  const data = await res.ok ? await res.json() : { files: [] };
  return (data.files || []).filter((f: any) => f.name.startsWith('librarytracker-backup-'));
}

/**
 * Sube un archivo JSON de copia de seguridad a appDataFolder y aplica rotación (máx 5 copias)
 */
export async function uploadDriveBackup(
  token: string,
  backupData: object,
  customFilename?: string
): Promise<DriveBackupFile> {
  const now = new Date();
  const timestampStr = now.toISOString().replace(/[:.]/g, '-').slice(0, 19);
  const filename = customFilename || `librarytracker-backup-${timestampStr}.json`;

  const metadata = {
    name: filename,
    parents: ['appDataFolder'],
    mimeType: 'application/json',
  };

  const fileContent = JSON.stringify(backupData, null, 2);

  const form = new FormData();
  form.append('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }));
  form.append('file', new Blob([fileContent], { type: 'application/json' }));

  const res = await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: form,
  });

  if (!res.ok) {
    if (res.status === 401) {
      clearDriveToken();
      throw new Error('Sesión de Google expirada. Vuelve a conectar tu cuenta.');
    }
    const errText = await res.text();
    throw new Error(`No se pudo subir la copia a Google Drive: ${errText}`);
  }

  const uploadedFile: DriveBackupFile = await res.json();
  const syncTimestamp = uploadedFile.createdTime || now.toISOString();
  setLastBackupTimestamp(syncTimestamp);
  setLastDriveSyncTimestamp(syncTimestamp);

  // Aplicar rotación: Conservar solo las últimas 5 copias
  try {
    await rotateDriveBackups(token, 5);
  } catch (rotateErr) {
    console.warn('⚠️ No se pudo rotar las copias antiguas de Google Drive:', rotateErr);
  }

  return uploadedFile;
}

/**
 * Descarga y parsea el contenido JSON de una copia desde Google Drive
 */
export async function downloadDriveBackup(token: string, fileId: string): Promise<any> {
  const url = `https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`;
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!res.ok) {
    if (res.status === 401) {
      clearDriveToken();
      throw new Error('Sesión de Google expirada.');
    }
    throw new Error(`Error al descargar la copia desde Google Drive (Status ${res.status})`);
  }

  return await res.json();
}

/**
 * Elimina una copia de seguridad específica de Google Drive
 */
export async function deleteDriveBackup(token: string, fileId: string): Promise<void> {
  const url = `https://www.googleapis.com/drive/v3/files/${fileId}`;
  const res = await fetch(url, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!res.ok && res.status !== 404) {
    throw new Error(`No se pudo eliminar el archivo de Google Drive.`);
  }
}

/**
 * Rotación de versiones: Conservar como máximo N copias (por defecto 5), eliminando las más antiguas
 */
export async function rotateDriveBackups(token: string, maxFiles: number = 5): Promise<number> {
  const files = await listDriveBackups(token);
  if (files.length <= maxFiles) return 0;

  const filesToDelete = files.slice(maxFiles);
  let deletedCount = 0;

  for (const file of filesToDelete) {
    try {
      await deleteDriveBackup(token, file.id);
      deletedCount++;
    } catch (e) {
      console.warn(`Falló la eliminación del backup antiguo ${file.id}:`, e);
    }
  }

  return deletedCount;
}

/**
 * Dispara de forma silenciosa e ininterrumpida un auto-backup en segundo plano si está activado
 */
export async function triggerAutoDriveBackupIfEnabled() {
  try {
    if (!isAutoBackupEnabled()) return;
    const token = getSavedDriveToken();
    if (!token) return;

    // Importaciones dinámicas para evitar dependencias circulares
    const { getLibraryItems, getBookLibraryItems } = await import('./localDb');
    const { createBackupPayload } = await import('./backupService');

    const [items, books] = await Promise.all([getLibraryItems(), getBookLibraryItems()]);
    const payload = await createBackupPayload(items, books);
    await uploadDriveBackup(token, payload);
    console.log('☁️ Copia de seguridad automática en Google Drive realizada en segundo plano.');
  } catch (err) {
    console.warn('⚠️ No se pudo completar la copia automática silenciosa:', err);
  }
}

/**
 * Comprueba silenciosamente al abrir la app si existe una copia en Google Drive
 * más reciente que la última sincronización de este dispositivo.
 * Nunca abre popups de OAuth; devuelve null si no está conectado o no hay token silencioso.
 */
export async function checkNewerDriveBackup(): Promise<DriveBackupFile | null> {
  try {
    if (typeof window === 'undefined' || !isDriveConnectedInStorage()) return null;

    const token = await ensureValidDriveToken(true);
    if (!token) return null;

    const files = await listDriveBackups(token);
    if (files.length === 0) return null;

    const latest = files[0];
    const latestTime = new Date(latest.createdTime).getTime();
    if (isNaN(latestTime)) return null;

    const lastSyncedIso = getLastDriveSyncTimestamp();
    if (!lastSyncedIso) {
      return latest;
    }

    const lastSyncedTime = new Date(lastSyncedIso).getTime();
    // Tolerancia de 5 segundos para evitar falsos positivos tras una subida reciente
    if (isNaN(lastSyncedTime) || latestTime > lastSyncedTime + 5000) {
      return latest;
    }

    return null;
  } catch (err) {
    console.warn('⚠️ No se pudo comprobar si hay copias más recientes en Google Drive:', err);
    return null;
  }
}

/**
 * Descarga, valida y restaura una copia concreta de Google Drive en la BD local.
 */
export async function restoreDriveBackupById(
  file: DriveBackupFile
): Promise<{ added: number; updated: number; booksRestored: number }> {
  let token = await ensureValidDriveToken(true);
  if (!token) {
    token = await requestGoogleDriveAccess();
  }

  const rawData = await downloadDriveBackup(token, file.id);
  const { validateBackupPayload, executeRestore } = await import('./backupService');

  const validation = await validateBackupPayload(rawData);
  if (!validation.valid || !validation.payload) {
    throw new Error(validation.error || 'La copia de Google Drive no es válida.');
  }

  const res = await executeRestore(
    validation.payload.items,
    'overwrite',
    undefined,
    validation.payload.books || []
  );

  setLastDriveSyncTimestamp(file.createdTime || new Date().toISOString());
  return {
    added: res.added,
    updated: res.updated,
    booksRestored: res.booksRestored,
  };
}
