import type { D1Database, PagesFunction, Response as WorkerResponse } from '@cloudflare/workers-types'

const json = (body: object, status = 200) => Response.json(body, {
  status, headers: { 'Cache-Control': 'no-store' },
}) as unknown as WorkerResponse

async function fingerprint(ip: string, bucket: number) {
  const bytes = new TextEncoder().encode(bucket + '/' + ip)
  const hash = await crypto.subtle.digest('SHA-256', bytes)
  return Array.from(new Uint8Array(hash), b => b.toString(16).padStart(2, '0')).join('')
}

export const onRequest: PagesFunction<{ DB?: D1Database }> = async ({ request, env }) => {
  const db = env.DB
  if (!db) return json({ error: 'unavailable' }, 503)
  try {
    const total = db.prepare('SELECT total FROM wave_total WHERE id = 1')
    if (request.method === 'GET') return json({ total: await total.first<number>('total') })
    if (request.method !== 'POST') return json({ error: 'method' }, 405)
    const origin = request.headers.get('Origin')
    if (origin && origin !== new URL(request.url).origin) return json({ error: 'origin' }, 403)

    const bucket = Math.floor(Date.now()/3000)
    const key = await fingerprint(request.headers.get('CF-Connecting-IP') || 'local', bucket)
    const [, accepted, result] = await db.batch<{ total: number }>([
      db.prepare('DELETE FROM wave_window WHERE bucket < ?').bind(bucket-1),
      db.prepare('INSERT OR IGNORE INTO wave_window (bucket, fingerprint) VALUES (?, ?)').bind(bucket, key),
      total,
    ])
    return json({ total: result.results[0].total }, accepted.meta.changes ? 200 : 429)
  } catch {
    return json({ error: 'unavailable' }, 503)
  }
}
