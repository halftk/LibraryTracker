import type { APIRoute } from 'astro';
import { getCoopModesByIds } from '../../../lib/igdb';

export const POST: APIRoute = async ({ request }) => {
  try {
    const body = await request.json();
    const ids = Array.isArray(body?.ids) ? body.ids.map(Number).filter((n: number) => Number.isInteger(n) && n > 0) : [];

    if (ids.length === 0) {
      return new Response(JSON.stringify({ coopModes: {} }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const coopModes = await getCoopModesByIds(ids);

    return new Response(JSON.stringify({ coopModes }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    console.error('[API /igdb/coop-batch] Error:', message);
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};
