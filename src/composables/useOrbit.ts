import { computed, onMounted, onUnmounted, ref, shallowRef, watch } from 'vue'
import { fallback, refresh, type Orbit } from '../lib/ephemeris'
import { ground, look, minElevation, preferredPass, type Pass } from '../lib/orbit'
import { cities, type Place } from '../lib/places'
import { targets, type Target } from '../lib/targets'

export interface Forecast {
  body: Target
  orbit: Orbit | null
  pass: Pass | null
  low: Pass | null
  failed: boolean
  nextSearch: number
}

export function useOrbit() {
  const place = ref<Place>(cities[0])
  const now = ref(Date.now())
  const chosen = ref<number>()
  function predict(body: Target, orbit: Orbit | null): Forecast {
    let pass: Pass | null = null
    let failed = !orbit
    try {
      if (orbit) pass = preferredPass(orbit.sat, place.value, now.value)
    } catch { failed = true }
    const low = pass && pass.peak.el < minElevation ? pass : null
    return {
      body, orbit, pass: low ? null : pass, low, failed,
      nextSearch: low || !pass ? Math.min(pass?.end ?? Infinity, now.value+3600000) : pass.end,
    }
  }
  const forecasts = shallowRef(targets.map(body => predict(body, fallback(body))))
  const sorted = computed(() => [...forecasts.value].sort((a,b) => {
    if (!!a.pass !== !!b.pass) return a.pass ? -1 : 1
    return (a.pass?.start ?? a.low?.start ?? Infinity) - (b.pass?.start ?? b.low?.start ?? Infinity)
  }))
  const selected = computed(() => sorted.value.find(item => item.body.id === chosen.value)
    ?? sorted.value[0])
  const pass = computed(() => selected.value.pass)

  function tick(force = false) {
    const previous = now.value
    now.value = Date.now()
    const due = (item: Forecast) => force || now.value < previous-1000 || now.value >= item.nextSearch
    if (forecasts.value.some(due)) {
      forecasts.value = forecasts.value.map(item => due(item) ? predict(item.body, item.orbit) : item)
    }
  }
  watch(place, () => tick(true))
  async function update() {
    await Promise.all(targets.map(async body => {
      const fresh = await refresh(body)
      if (!fresh) return
      forecasts.value = forecasts.value.map(item => {
        if (body.id !== item.body.id) return item
        const previous = item.orbit
        if (previous && previous.epoch <= Date.now()+86400000 && fresh.epoch < previous.epoch) return item
        if (previous?.epoch === fresh.epoch) return { ...item, orbit: { ...previous, source: fresh.source } }
        return predict(body, fresh)
      })
    }))
  }
  let clock: number, reload: number
  const resume = () => tick()
  onMounted(() => {
    void update()
    clock = window.setInterval(resume, 1000)
    reload = window.setInterval(update, 4*3600000)
    document.addEventListener('visibilitychange', resume)
  })
  onUnmounted(() => {
    clearInterval(clock)
    clearInterval(reload)
    document.removeEventListener('visibilitychange', resume)
  })

  // A grazing pass can still be logged, without featuring it in the dome.
  const observing = computed(() => {
    const event = pass.value ?? selected.value.low
    return event && now.value >= event.start && now.value < event.end ? event : null
  })
  const active = computed(() => !!pass.value && !!observing.value)
  const target = computed(() => {
    const { orbit, pass } = selected.value
    if (!pass || !orbit) return null
    if (!active.value) return pass.rise
    try { return look(orbit.sat, place.value, now.value) }
    catch { return null }
  })
  const station = computed(() => {
    const { orbit } = selected.value
    if (!orbit) return null
    try { return ground(orbit.sat, now.value) }
    catch { return null }
  })
  return { place, sorted, chosen, selected, pass, observing, now, active, target, station }
}
