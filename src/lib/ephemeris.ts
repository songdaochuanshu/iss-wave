import { propagate, twoline2satrec } from 'satellite.js'

const snapshot = `1 25544U 98067A   26360.66968306  .00005637  00000+0  10664-3 0  9991
2 25544  51.6322  67.3895 0006566 170.3643 189.7473 15.50007816601599`

function parse(text: string) {
  const lines = text.trim().split(/\r?\n/)
  const index = lines.findIndex(line => line.startsWith('1 25544U'))
  const a = lines[index], b = lines[index + 1]
  if (!a || !b?.startsWith('2 25544 ') || [a,b].some(line => {
    const sum = [...line.slice(0,68)].reduce((n,c) => n + (c === '-' ? 1 : Number(c) || 0), 0)
    return line.length < 69 || String(sum % 10) !== line[68]
  })) throw new Error('Invalid ISS TLE')
  const sat = twoline2satrec(a,b)
  const epoch = Math.round((sat.jdsatepoch - 2440587.5) * 86400000)
  const p = propagate(sat, new Date())?.position
  if (!Number.isFinite(epoch) || !p || !(Math.abs(Math.hypot(p.x,p.y,p.z)-6790) < 250)) {
    throw new Error('Invalid orbit')
  }
  return { sat, epoch }
}

export function fallback() {
  try { return { ...parse(snapshot), source: '内置备用星历' } }
  catch { return null }
}
export type Orbit = NonNullable<ReturnType<typeof fallback>>

async function fetchOrbit(url: string, source: string) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 7000)
  try {
    const response = await fetch(url, {
      signal: controller.signal, credentials: 'omit',
    })
    if (!response.ok) return null
    const data = parse(await response.text())
    if (data.epoch > Date.now() + 86400000) return null
    return { ...data, source }
  } catch { return null }
  finally { clearTimeout(timer) }
}

export async function refresh() {
  const primary = await fetchOrbit(
    'https://celestrak.org/NORAD/elements/gp.php?CATNR=25544&FORMAT=TLE', 'CelesTrak',
  )
  if (primary && Date.now()-primary.epoch < 7*86400000) return primary
  const mirror = await fetchOrbit(
    'https://raw.githubusercontent.com/TukhaTukha/iss-tle/main/iss.txt', 'CelesTrak 镜像',
  )
  if (primary && (!mirror || primary.epoch > mirror.epoch)) return primary
  return mirror
}
