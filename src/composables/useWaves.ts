import { onMounted, onUnmounted, ref, watch } from 'vue'
import type { Pass } from '../lib/orbit'
import type { Target } from '../lib/targets'
import { findEntry, isDiary, type Diary } from '../lib/diary'

const key = 'iss-wave.diary.v1'

async function request(method: 'GET' | 'POST') {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 5000)
  try {
    const response = await fetch('/api/wave', { method, signal: controller.signal, cache: 'no-store' })
    if (response.status !== 200 && response.status !== 429) return null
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
    const stored = localStorage.getItem(key)
    if (stored != null) {
      const data = JSON.parse(stored)
      if (isDiary(data)) diary.value = data
      else persistent.value = false
    }
  } catch { persistent.value = false }
  watch(diary, value => {
    // Never overwrite an unreadable legacy diary with a fresh empty one.
    if (!persistent.value) return
    try { localStorage.setItem(key, JSON.stringify(value)) }
    catch { persistent.value = false }
  }, { deep: true })

  function record(pass: Pass, place: string, target: Target, waved = false) {
    const entry = findEntry(diary.value, pass, place, target)
    if (entry) {
      if (waved) entry.waves++
      return
    }
    diary.value.entries.unshift({
      targetId: target.id, target: target.name, time: pass.start, place,
      peak: Math.round(pass.peak.el), waves: waved ? 1 : 0,
    })
  }

  const global = ref<number | null>(null)
  const feedback = ref('')
  const busy = ref(false)
  const cooling = ref(false)
  let cooldown: number
  let version = 0
  async function poll() {
    if (busy.value || cooling.value || document.hidden) return
    const id = ++version
    const data = await request('GET')
    if (id !== version) return
    global.value = data?.total ?? null
    if (!data) feedback.value = '全网计数暂不可用，当前显示本机次数'
    else if (!cooling.value) feedback.value = ''
  }
  let interval: number
  onMounted(() => {
    void poll()
    interval = window.setInterval(poll, 20000)
  })
  onUnmounted(() => {
    clearInterval(interval)
    clearTimeout(cooldown)
  })

  async function wave(pass: Pass | null, place: string, target: Target) {
    // Match the server window across all targets, including slow responses.
    if (busy.value || cooling.value) return
    version++
    busy.value = true
    cooling.value = true
    cooldown = window.setTimeout(() => { cooling.value = false }, 3000)
    feedback.value = '正在提交挥手…'
    diary.value.total++
    if (pass) record(pass, place, target, true)
    const result = await request('POST')
    global.value = result?.total ?? null
    feedback.value = !result ? '提交失败或超时，全网计数未确认，仅显示本机记录'
      : result.limited ? '已触发限频，本次只记在本机' : '挥手成功，已计入全网！'
    busy.value = false
  }
  return { diary, persistent, record, global, feedback, busy, cooling, wave }
}
