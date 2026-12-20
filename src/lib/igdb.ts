/**
 * IGDB API Client — Server-side only
 * Handles Twitch OAuth2 token acquisition and IGDB API requests.
 */

let cachedToken: string | null = null;
let tokenExpiresAt = 0;

interface TwitchTokenResponse {
  access_token: string;
  expires_in: number;
  token_type: string;
}

export interface CoopModes {
  offlinecoop: boolean;
  offlinecoopmax: number;
  onlinecoop: boolean;
  onlinecoopmax: number;
  campaigncoop: boolean;
}

export interface IGDBMultiplayerMode {
  offlinecoop?: boolean;
  offlinecoopmax?: number;
  onlinecoop?: boolean;
  onlinecoopmax?: number;
  campaigncoop?: boolean;
}

export interface IGDBGame {
  id: number;
  name: string;
  cover?: { url: string };
  first_release_date?: number;
  genres?: { name: string }[];
  involved_companies?: { company: { name: string }; developer: boolean }[];
  platforms?: { name: string; abbreviation?: string }[];
  summary?: string;
  external_games?: { category: number; uid: string }[];
  alternative_names?: { name: string; comment?: string }[];
  multiplayer_modes?: IGDBMultiplayerMode[];
}

export interface IGDBGameFormatted {
  igdb_id: number;
  title: string;
  cover_url: string | null;
  release_year: number | null;
  genres: string[];
  developers: string[];
  platforms: string[];
  summary: string | null;
  steam_appid: number | null;
  coop_modes: CoopModes | null;
}

async function getTwitchToken(): Promise<string> {
  const now = Date.now();
  if (cachedToken && now < tokenExpiresAt) {
    return cachedToken;
  }

  const clientId = import.meta.env.TWITCH_CLIENT_ID;
  const clientSecret = import.meta.env.TWITCH_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    throw new Error('Missing TWITCH_CLIENT_ID or TWITCH_CLIENT_SECRET environment variables');
  }

  const response = await fetch('https://id.twitch.tv/oauth2/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      grant_type: 'client_credentials',
    }),
  });

  if (!response.ok) {
    throw new Error(`Twitch OAuth failed: ${response.status} ${response.statusText}`);
  }

  const data = (await response.json()) as TwitchTokenResponse;
  cachedToken = data.access_token;
  tokenExpiresAt = now + (data.expires_in - 60) * 1000;

  return cachedToken;
}

async function igdbRequest(endpoint: string, body: string): Promise<unknown> {
  const token = await getTwitchToken();
  const clientId = import.meta.env.TWITCH_CLIENT_ID;

  const response = await fetch(`https://api.igdb.com/v4/${endpoint}`, {
    method: 'POST',
    headers: {
      'Client-ID': clientId,
      Authorization: `Bearer ${token}`,
      'Content-Type': 'text/plain',
    },
    body,
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`IGDB API error [${endpoint}]: ${response.status} — ${errorText}`);
  }

  return response.json();
}

function formatCoverUrl(url?: string): string | null {
  if (!url) return null;
  return url.replace('//images.igdb.com/igdb/image/upload/t_thumb', 'https://images.igdb.com/igdb/image/upload/t_cover_big');
}

function formatCoopModes(modes?: IGDBMultiplayerMode[]): CoopModes | null {
  if (!modes || modes.length === 0) return null;

  const offlinecoop = modes.some((m) => Boolean(m.offlinecoop));
  const onlinecoop = modes.some((m) => Boolean(m.onlinecoop));
  const campaigncoop = modes.some((m) => Boolean(m.campaigncoop));

  if (!offlinecoop && !onlinecoop && !campaigncoop) {
    return null;
  }

  const offlinecoopmax = Math.max(0, ...modes.map((m) => m.offlinecoopmax || 0));
  const onlinecoopmax = Math.max(0, ...modes.map((m) => m.onlinecoopmax || 0));

  return {
    offlinecoop,
    offlinecoopmax,
    onlinecoop,
    onlinecoopmax,
    campaigncoop,
  };
}

function formatGame(game: IGDBGame, lang: 'es' | 'en' = 'es'): IGDBGameFormatted {
  const steamEntry = game.external_games?.find((eg) => eg.category === 1);

  // Default title is the canonical master title (English / International)
  let title = game.name;
  const summary = game.summary ?? null;

  if (lang === 'es' && game.alternative_names?.length) {
    // Look specifically for a Spanish alternative name in comments
    const esAlt = game.alternative_names.find((alt) => {
      const c = alt.comment?.toLowerCase() ?? '';
      return (
        c.includes('spanish') ||
        c.includes('spain') ||
        c.includes('español') ||
        c.includes('espanol') ||
        c.includes('latam') ||
        c.includes('hispanic')
      );
    });
    if (esAlt?.name) {
      title = esAlt.name;
    }
  }

  return {
    igdb_id: game.id,
    title,
    cover_url: formatCoverUrl(game.cover?.url),
    release_year: game.first_release_date
      ? new Date(game.first_release_date * 1000).getFullYear()
      : null,
    genres: game.genres?.map((g) => g.name) ?? [],
    developers:
      game.involved_companies
        ?.filter((ic) => ic.developer)
        .map((ic) => ic.company.name) ?? [],
    platforms: game.platforms?.map((p) => p.abbreviation ?? p.name) ?? [],
    summary,
    steam_appid: steamEntry ? parseInt(steamEntry.uid, 10) : null,
    coop_modes: formatCoopModes(game.multiplayer_modes),
  };
}

const FIELDS_QUERY = `
  fields name, cover.url, first_release_date, genres.name,
         involved_companies.company.name, involved_companies.developer,
         platforms.name, platforms.abbreviation, summary,
         external_games.category, external_games.uid,
         alternative_names.name, alternative_names.comment,
         multiplayer_modes.offlinecoop, multiplayer_modes.offlinecoopmax,
         multiplayer_modes.onlinecoop, multiplayer_modes.onlinecoopmax,
         multiplayer_modes.campaigncoop;
`;

export async function searchGames(query: string, limit = 20, lang: 'es' | 'en' = 'es'): Promise<IGDBGameFormatted[]> {
  const body = `
    search "${query}";
    ${FIELDS_QUERY}
    where version_parent = null;
    limit ${limit};
  `;

  const results = (await igdbRequest('games', body)) as IGDBGame[];
  return results.map(g => formatGame(g, lang));
}

export async function getGameById(id: number, lang: 'es' | 'en' = 'es'): Promise<IGDBGameFormatted | null> {
  const body = `
    ${FIELDS_QUERY}
    where id = ${id};
  `;

  const results = (await igdbRequest('games', body)) as IGDBGame[];
  return results.length > 0 ? formatGame(results[0], lang) : null;
}

/**
 * Obtiene en bloque los modos cooperativos (multiplayer_modes) para una lista de IDs de IGDB.
 * Útil para enriquecer bibliotecas importadas previamente sin metadatos de Co-Op.
 */
export async function getCoopModesByIds(ids: number[]): Promise<Record<number, CoopModes | null>> {
  const uniqueIds = Array.from(new Set(ids.filter((id) => Number.isInteger(id) && id > 0)));
  const result: Record<number, CoopModes | null> = {};
  if (uniqueIds.length === 0) return result;

  const CHUNK_SIZE = 200;
  for (let i = 0; i < uniqueIds.length; i += CHUNK_SIZE) {
    const chunk = uniqueIds.slice(i, i + CHUNK_SIZE);
    const body = `
      fields id,
             multiplayer_modes.offlinecoop, multiplayer_modes.offlinecoopmax,
             multiplayer_modes.onlinecoop, multiplayer_modes.onlinecoopmax,
             multiplayer_modes.campaigncoop;
      where id = (${chunk.join(',')});
      limit ${chunk.length};
    `;
    const games = (await igdbRequest('games', body)) as Pick<IGDBGame, 'id' | 'multiplayer_modes'>[];
    for (const g of games) {
      result[g.id] = formatCoopModes(g.multiplayer_modes);
    }
  }

  return result;
}
