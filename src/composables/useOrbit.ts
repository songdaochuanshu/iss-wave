import { computed, onMounted, onUnmounted, ref, shallowRef, watch } from 'vue'
import { fallback, refresh, type Orbit } from '../lib/ephemeris'
import { ground, look, preferredPass, type Pass } from '../lib/orbit'
import { cities, type Place } from '../lib/places'
import { targets, type Target } from '../lib/targets'

export interface Forecast {
  body: Target
  orbit: Orbit | null
  pass: Pass | null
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
    return { body, orbit, pass, failed, nextSearch: pass?.end ?? now.value+3600000 }
  }
  const forecasts = shallowRef(targets.map(body => predict(body, fallback(body))))
  const sorted = computed(() => [...forecasts.value].sort((a,b) =>
    (a.pass?.start ?? Infinity) - (b.pass?.start ?? Infinity)))
  const selected = computed(() => sorted.value.find(item => item.body.id === chosen.value)
    ?? sorted.value.find(item => item.pass && item.pass.peak.el >= 10)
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

  const active = computed(() => !!pass.value && now.value >= pass.value.start && now.value < pass.value.end)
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
  return { place, sorted, chosen, selected, pass, now, active, target, station }
}
