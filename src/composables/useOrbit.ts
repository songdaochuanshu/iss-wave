import { computed, onMounted, onUnmounted, ref, shallowRef, watch } from 'vue'
import { fallback, refresh } from '../lib/ephemeris'
import { ground, look, nextPass, type Pass } from '../lib/orbit'
import { cities, type Place } from '../lib/places'

export function useOrbit() {
  const place = ref<Place>(cities[0])
  const orbit = shallowRef(fallback())
  const now = ref(Date.now())
  const pass = shallowRef<Pass | null>(null)
  const nextSearch = ref(0)
  const failed = ref(false)
  function predict() {
    try {
      pass.value = orbit.value ? nextPass(orbit.value.sat, place.value, now.value) : null
      failed.value = !orbit.value
    } catch {
      failed.value = true
      pass.value = null
    }
    nextSearch.value = pass.value?.end ?? now.value + 3600000
  }
  watch([place, orbit], predict, { immediate: true })

  function tick() {
    const previous = now.value
    now.value = Date.now()
    if (now.value >= nextSearch.value || now.value < previous - 1000) predict()
  }
  async function update() {
    const fresh = await refresh()
    if (!fresh) return
    const previous = orbit.value
    if (!previous || previous.epoch > Date.now()+86400000 || fresh.epoch >= previous.epoch) {
      orbit.value = fresh
    }
  }
  let clock: number, reload: number
  onMounted(() => {
    void update()
    clock = window.setInterval(tick, 1000)
    reload = window.setInterval(update, 4*3600000)
    document.addEventListener('visibilitychange', tick)
  })
  onUnmounted(() => {
    clearInterval(clock)
    clearInterval(reload)
    document.removeEventListener('visibilitychange', tick)
  })

  const active = computed(() => !!pass.value && now.value >= pass.value.start && now.value < pass.value.end)
  const target = computed(() => {
    if (!pass.value || !orbit.value) return null
    if (!active.value) return pass.value.rise
    try { return look(orbit.value.sat, place.value, now.value) }
    catch { return null }
  })
  const station = computed(() => {
    if (!orbit.value) return null
    try { return ground(orbit.value.sat, now.value) }
    catch { return null }
  })
  return { place, orbit, pass, now, active, target, station, failed }
}
