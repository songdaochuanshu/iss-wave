import { propagate, twoline2satrec } from 'satellite.js'

import type { Target } from './targets'

function parse(text: string, id: number) {
  const lines = text.trim().split(/\r?\n/)
  const index = lines.findIndex(line => line.startsWith(`1 ${id}U`))
  const a = lines[index], b = lines[index + 1]
  if (!a || !b?.startsWith(`2 ${id} `) || [a,b].some(line => {
    const sum = [...line.slice(0,68)].reduce((n,c) => n + (c === '-' ? 1 : Number(c) || 0), 0)
    return line.length < 69 || String(sum % 10) !== line[68]
  })) throw new Error('Invalid TLE')
  const sat = twoline2satrec(a,b)
  const epoch = Math.round((sat.jdsatepoch - 2440587.5) * 86400000)
  const p = propagate(sat, new Date())?.position
  if (!Number.isFinite(epoch) || !p || !(Math.abs(Math.hypot(p.x,p.y,p.z)-6790) < 250)) {
    throw new Error('Invalid orbit')
  }
  return { sat, epoch }
}

export function fallback(target: Target) {
  try { return { ...parse(target.snapshot, target.id), source: '内置备用星历' } }
  catch { return null }
}
export type Orbit = NonNullable<ReturnType<typeof fallback>>

async function fetchOrbit(id: number, url: string, source: string) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 7000)
  try {
    const response = await fetch(url, {
      signal: controller.signal, credentials: 'omit',
    })
    if (!response.ok) return null
    const data = parse(await response.text(), id)
    if (futureEpoch(data.epoch, Date.now())) return null
    return { ...data, source }
  } catch { return null }
  finally { clearTimeout(timer) }
}

export function futureEpoch(epoch: number, now: number) {
  return epoch > now + 86400000
}

export function epochWarning(epoch: number, now: number) {
  if (futureEpoch(epoch, now)) return '星历时间异常'
  if (now - epoch > 48*3600000) return '星历已过期 · 超过 48 小时'
  return ''
}

export async function refresh({ id, group }: Target) {
  const primary = await fetchOrbit(id,
    `https://celestrak.org/NORAD/elements/gp.php?CATNR=${id}&FORMAT=TLE`, 'CelesTrak',
  )
  if (primary && !epochWarning(primary.epoch, Date.now())) return primary
  const mirror = await fetchOrbit(id,
    `https://raw.githubusercontent.com/astrion-tech/celestrak-mirror/main/tle/${group}.tle`, 'CelesTrak 镜像',
  )
  if (primary && (!mirror || primary.epoch > mirror.epoch)) return primary
  return mirror
}
