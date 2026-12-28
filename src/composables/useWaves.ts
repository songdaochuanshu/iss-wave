import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { displayPeak, type Pass } from '../lib/orbit'
import type { Target } from '../lib/targets'
import { findEntry, isDiary, type Diary } from '../lib/diary'

const key = 'iss-wave.diary.v1'

type Reply = { total: number; limited: boolean } | { error: string }

async function request(method: 'GET' | 'POST'): Promise<Reply> {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 5000)
  try {
    const response = await fetch('/api/wave', { method, signal: controller.signal, cache: 'no-store' })
    if (response.status !== 200 && response.status !== 429) return { error: '全网计数暂不可用' }
    const { total } = await response.json()
    if (!Number.isSafeInteger(total) || total < 0) return { error: '全网计数返回异常' }
    return { total: total as number, limited: response.status === 429 }
  } catch {
    return { error: controller.signal.aborted ? '请求超时，全网计数未确认' : '未能确认全网计数' }
  } finally { clearTimeout(timeout) }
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
      peak: displayPeak(pass.peak.el), waves: waved ? 1 : 0,
    })
  }

  const global = ref<number | null>(null)
  const resultMessage = ref('')
  const offline = ref(false)
  const feedback = computed(() => resultMessage.value ||
    (offline.value ? '全网计数暂不可用，当前显示本机次数' : ''))
  const busy = ref(false)
  const cooldown = ref(0)
  let timer: number, dismiss: number
  function coolDown() {
    clearTimeout(timer)
    const until = performance.now() + 3000
    function update() {
      const left = until - performance.now()
      cooldown.value = Math.max(0, Math.ceil(left/1000))
      if (left > 0) timer = window.setTimeout(update, Math.ceil(left - (cooldown.value-1)*1000))
    }
    update()
  }
  let version = 0
  async function poll() {
    if (busy.value || cooldown.value || document.hidden) return
    const id = ++version
    const data = await request('GET')
    if (id !== version) return
    global.value = 'total' in data ? data.total : null
    offline.value = 'error' in data
  }
  let interval: number
  onMounted(() => {
    void poll()
    interval = window.setInterval(poll, 20000)
  })
  onUnmounted(() => {
    clearInterval(interval)
    version++
    clearTimeout(timer)
    clearTimeout(dismiss)
  })

  async function wave(pass: Pass | null, place: string, target: Target) {
    // Match the server window across all targets, including slow responses.
    if (busy.value || cooldown.value) return
    const id = ++version
    busy.value = true
    clearTimeout(dismiss)
    coolDown()
    resultMessage.value = '正在提交挥手…'
    diary.value.total++
    if (pass) record(pass, place, target, true)
    const result = await request('POST')
    if (id !== version) return
    offline.value = 'error' in result
    if ('error' in result) {
      global.value = null
      resultMessage.value = result.error + '，本机已记录，不会自动补传'
    } else {
      global.value = result.total
      if (result.limited) coolDown()
      resultMessage.value = result.limited ? '全网限频，本次只记在本机' : '挥手成功，已计入全网！'
    }
    dismiss = window.setTimeout(() => { resultMessage.value = '' }, 6500)
    busy.value = false
  }
  return { diary, persistent, record, global, feedback, busy, cooldown, wave }
}
