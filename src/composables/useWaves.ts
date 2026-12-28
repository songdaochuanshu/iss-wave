import { onMounted, onUnmounted, ref, watch } from 'vue'
import type { Pass } from '../lib/orbit'

interface Entry { target?: string; time: number; place: string; peak: number; waves: number }
interface Diary { total: number; entries: Entry[] }
const key = 'iss-wave.diary.v1'

async function request(method: 'GET' | 'POST') {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 5000)
  try {
    const response = await fetch('/api/wave', { method, signal: controller.signal, cache: 'no-store' })
    if (!response.ok && response.status !== 429) return null
    const { total } = await response.json()
    if (!Number.isSafeInteger(total) || total < 0) return null
    return { total: total as number, limited: response.status === 429 }
  } catch { return null }
  finally { clearTimeout(timeout) }
}

export function useWaves() {
  const diary = ref<Diary>({ total: 0, entries: [] })
  const persistent = ref(true)
  try {
    const data = JSON.parse(localStorage.getItem(key) || 'null')
    if (Number.isSafeInteger(data?.total) && Array.isArray(data.entries) &&
        data.entries.every((e: Entry) => e && Number.isFinite(e.time) && typeof e.place === 'string'
          && Number.isFinite(e.peak) && Number.isSafeInteger(e.waves))) diary.value = data
  } catch { persistent.value = false }
  watch(diary, value => {
    try { localStorage.setItem(key, JSON.stringify(value)); persistent.value = true }
    catch { persistent.value = false }
  }, { deep: true })

  function record(pass: Pass, place: string, target: string, waved = false) {
    let entry = diary.value.entries.find(e => (e.target ?? '国际空间站') === target && e.place === place && Math.abs(e.time-pass.start) < 120000)
    if (!entry) {
      entry = { target, time: pass.start, place, peak: Math.round(pass.peak.el), waves: 0 }
      diary.value.entries.unshift(entry)
    }
    if (waved) entry.waves++
  }

  const global = ref<number | null>(null)
  const feedback = ref('')
  const busy = ref(false)
  let version = 0
  async function poll() {
    if (busy.value || document.hidden) return
    const id = ++version
    const data = await request('GET')
    if (id === version) global.value = data?.total ?? null
  }
  let interval: number
  onMounted(() => {
    void poll()
    interval = window.setInterval(poll, 20000)
  })
  onUnmounted(() => clearInterval(interval))

  async function wave(pass: Pass | null, place: string, target: string) {
    if (busy.value) return
    version++
    busy.value = true
    diary.value.total++
    if (pass) record(pass, place, target, true)
    feedback.value = '正在挥手…'
    const [result] = await Promise.all([request('POST'), new Promise(resolve => setTimeout(resolve, 900))])
    global.value = result?.total ?? null
    feedback.value = !result ? '已在本机记录，全网计数暂不可用'
      : result.limited ? '挥手太快啦，本次只记在本机' : '挥手成功，已计入全网！'
    busy.value = false
  }
  return { diary, persistent, record, global, feedback, busy, wave }
}
