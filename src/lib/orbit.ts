import {
  propagate, gstime, eciToGeodetic, eciToEcf, ecfToLookAngles, geodeticToEcf,
  sunPos, jday, type SatRec,
} from 'satellite.js'
import type { Point } from './places'

const rad = Math.PI / 180
export interface Look { az: number; el: number; range: number }
export interface Pass {
  start: number
  end: number
  rise: Look
  peak: Look
  light: string
}

function position(sat: SatRec, time: number) {
  const date = new Date(time)
  const pos = propagate(sat, date)?.position
  if (!pos || !Number.isFinite(pos.x + pos.y + pos.z)) throw new Error('No position')
  return { pos, sidereal: gstime(date) }
}

export function ground(sat: SatRec, time: number): Point & { height: number } {
  const { pos, sidereal } = position(sat, time)
  const geo = eciToGeodetic(pos, sidereal)
  return { lat: geo.latitude / rad, lon: geo.longitude / rad, height: geo.height }
}

function site(point: Point) {
  return { latitude: point.lat * rad, longitude: point.lon * rad, height: 0 }
}

export function look(sat: SatRec, observer: Point, time: number): Look {
  const { pos, sidereal } = position(sat, time)
  const angles = ecfToLookAngles(site(observer), eciToEcf(pos, sidereal))
  return { az: angles.azimuth / rad, el: angles.elevation / rad, range: angles.rangeSat }
}

// Cylindrical Earth shadow and a Lambertian phase approximation at culmination.
function brightness(sat: SatRec, observer: Point, time: number, range: number) {
  const { pos, sidereal } = position(sat, time)
  const sun = sunPos(jday(new Date(time))).rsun
  const length = Math.hypot(...sun)
  const [x,y,z] = sun.map(v => v / length)
  const along = pos.x*x + pos.y*y + pos.z*z
  if (along < 0 && pos.x**2 + pos.y**2 + pos.z**2 - along**2 < 6371**2) return '地影中'
  const dir = eciToEcf({ x,y,z }, sidereal)
  const here = geodeticToEcf(site(observer))
  const iss = eciToEcf(pos, sidereal)
  const cosine = ((here.x-iss.x)*dir.x + (here.y-iss.y)*dir.y + (here.z-iss.z)*dir.z) / range
  const phase = Math.acos(Math.max(-1, Math.min(1, cosine)))
  const flux = (Math.sin(phase) + (Math.PI-phase)*Math.cos(phase)) / Math.PI
  const mag = -1.8 + 5*Math.log10(range/1000) - 2.5*Math.log10(Math.max(flux, 0.0001))
  const daylight = here.x*dir.x + here.y*dir.y + here.z*dir.z > 0
  return mag.toFixed(1) + ' 等' + (daylight ? ' · 昼' : '')
}

export function nextPass(sat: SatRec, observer: Point, now: number, limit = now + 48*3600000): Pass | null {
  const at = (time: number) => look(sat, observer, time)
  const step = 20000
  let t = now
  // Include a pass already underway, even if the page opens after culmination.
  while (t > now - 1800000 && at(t).el >= 0) t -= step
  // A rise in the final partial step still belongs to this search window.
  while (at(t).el < 0) {
    if (t >= limit) return null
    t = Math.min(t + step, limit)
  }

  function crossing(high: number, up: boolean) {
    let low = high - step
    while (high - low > 1) {
      const mid = Math.floor((high + low) / 2)
      if ((at(mid).el >= 0) === up) high = mid
      else low = mid
    }
    return high
  }
  const start = crossing(t, true)
  let best = t
  let peak = at(t)
  while (t < start + 1800000) {
    t += step
    const sample = at(t)
    if (sample.el < 0) break
    if (sample.el > peak.el) { peak = sample; best = t }
  }
  const end = crossing(t, false)
  // Refine the peak before applying the recommendation threshold.
  let left = Math.max(start, best-step), right = Math.min(end, best+step)
  while (right-left > 50) {
    const third = Math.floor((right-left)/3)
    if (at(left+third).el < at(right-third).el) left += third
    else right -= third
  }
  const middle = Math.round((left+right)/2)
  const refined = at(middle)
  if (refined.el > peak.el) { best = middle; peak = refined }
  return { start, end, rise: at(start), peak, light: brightness(sat, observer, best, peak.range) }
}

export const minElevation = 10

export function displayPeak(el: number) {
  // Never round a grazing pass up to the recommendation threshold.
  return el < minElevation ? Math.floor(el*10)/10 : Math.round(el)
}

// Keep the first grazing pass for the diary even if a better pass follows.
export function preferredPass(sat: SatRec, observer: Point, now: number) {
  const limit = now + 48*3600000
  let low: Pass | null = null
  for (let from = now; from < limit;) {
    const pass = nextPass(sat, observer, from, limit)
    if (!pass) break
    if (pass.peak.el >= minElevation) return { pass, low }
    low ??= pass
    from = pass.end + 1000
  }
  return { pass: null, low }
}

export function remaining(pass: Pass | null, now: number) {
  if (!pass) return '--:--:--'
  const seconds = Math.max(0, Math.ceil(((now >= pass.start ? pass.end : pass.start)-now)/1000))
  return [Math.floor(seconds/3600), Math.floor(seconds/60)%60, seconds%60]
    .map(n => String(n).padStart(2, '0')).join(':')
}
