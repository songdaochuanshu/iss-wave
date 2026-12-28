<script setup lang="ts">
import { computed, onUnmounted, ref } from 'vue'
import type { Look } from '../lib/orbit'
import { direction } from '../lib/places'

const props = defineProps<{ target: Look | null; active: boolean }>()
const heading = defineModel<number>('heading')
const pose = ref<{ heading: number; tilt: number }>()
const status = ref('')
const listening = ref(false)
let timeout: number
let attempt = 0
let absolute = false
type Orientation = DeviceOrientationEvent & {
  webkitCompassHeading?: number
  webkitCompassAccuracy?: number
}
function stop() {
  attempt++
  window.removeEventListener('deviceorientationabsolute', read)
  window.removeEventListener('deviceorientation', read)
  clearTimeout(timeout)
  heading.value = undefined
  pose.value = undefined
  listening.value = false
  absolute = false
}
function unavailable() {
  stop()
  status.value = '无法读取罗盘'
}
function read(event: Event) {
  const e = event as Orientation
  if (e.beta == null || !Number.isFinite(e.beta)) return
  let rawHeading: number
  if (e.webkitCompassHeading != null && (e.webkitCompassAccuracy ?? 0) >= 0) {
    rawHeading = e.webkitCompassHeading
  } else if ((e.absolute || e.type === 'deviceorientationabsolute') && e.alpha != null) {
    rawHeading = 360 - e.alpha
    absolute = true
  } else return
  if (absolute && e.type === 'deviceorientation' && !e.absolute) return
  if (!Number.isFinite(rawHeading) || rawHeading < 0 || rawHeading > 360) return
  clearTimeout(timeout)
  timeout = window.setTimeout(unavailable, 5000)
  // The phone's top edge is the sight line in portrait orientation.
  const flipped = Math.abs(e.beta) > 90
  pose.value = {
    heading: rawHeading + (flipped ? 180 : 0),
    tilt: flipped ? Math.sign(e.beta)*(180-Math.abs(e.beta)) : e.beta,
  }
  heading.value = pose.value.heading
  status.value = '竖屏握持，屏幕朝上，手机顶端对准天空。'
}
async function enable() {
  const Sensor = window.DeviceOrientationEvent as typeof DeviceOrientationEvent & {
    requestPermission?: (absolute?: boolean) => Promise<string>
  }
  if (!Sensor) return unavailable()
  const id = ++attempt
  listening.value = true
  status.value = '正在读取罗盘…'
  try {
    const permission = Sensor.requestPermission ? await Sensor.requestPermission(true) : 'granted'
    if (id !== attempt) return
    if (permission !== 'granted') return unavailable()
    window.addEventListener('deviceorientationabsolute', read)
    window.addEventListener('deviceorientation', read)
    timeout = window.setTimeout(unavailable, 5000)
  } catch { if (id === attempt) unavailable() }
}
onUnmounted(stop)
const correction = computed(() => {
  if (!pose.value || !props.target) return null
  const x = ((props.target.az - pose.value.heading + 900) % 360) - 180
  const y = props.target.el - pose.value.tilt
  return { angle: Math.atan2(x,y)*180/Math.PI, aligned: Math.hypot(x,y) < 6 }
})
</script>

<template>
  <section class="guide">
    <header>
      <strong v-if="target">{{ active ? '朝向' : '升起' }} {{ direction(target.az) }} · 仰角 {{ Math.max(0, Math.round(target.el)) }}°</strong>
      <strong v-else>拖动天幕查看方位</strong>
      <button class="accent" @click="listening ? (stop(), status = '') : enable()">{{ listening ? '关闭罗盘' : '开启罗盘 ↗' }}</button>
    </header>
    <div v-if="correction" class="pointer">
      <span v-if="correction.aligned">◎ 已对准</span>
      <svg v-else :style="{ transform: 'rotate(' + correction.angle + 'deg)' }" viewBox="0 0 40 40"><path d="M20 36V5M6 19 20 5l14 14"/></svg>
    </div>
    <p v-if="status" role="status">
      {{ status }}<template v-if="!listening">{{ target ? '，请按上方文字方位和仰角观测。' : '，可左右拖动天幕查看方位。' }}</template>
    </p>
  </section>
</template>
