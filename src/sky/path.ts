import { look } from '../lib/orbit'
import type { Forecast } from '../composables/useOrbit'
import { direction, type Place } from '../lib/places'

export const wrap = (angle: number) => ((angle%360)+540)%360-180

// Unwrap north crossings once. Index is proportional to time, not arc length.
export function samplePath(item: Forecast, place: Place) {
  const { pass, orbit } = item
  if (!pass || !orbit) return null
  const points: { az: number; el: number }[] = []
  try {
    for (let i=0; i<=160; i++) {
      const { az, el } = look(orbit.sat, place, pass.start + (pass.end-pass.start)*i/160)
      const prev = points[i-1]?.az ?? az
      points.push({ az: prev+wrap(az-prev), el: Math.max(0,el) })
    }
  } catch { return null }
  const span = points[160].az-points[0].az
  return {
    labels: [direction(points[0].az,'升起'), direction(points[160].az,'落下')],
    points, center: points[0].az+span/2, field: Math.min(285, Math.max(48,Math.abs(span)*1.42)),
    peak: Math.max(1,pass.peak.el), code: item.body.code,
  }
}
export type Path = NonNullable<ReturnType<typeof samplePath>>
