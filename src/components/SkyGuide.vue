<script setup lang="ts">
import { computed, onUnmounted, ref } from 'vue'
import type { Look } from '../lib/orbit'
import { direction } from '../lib/places'
import { wrap } from '../sky/path'

const props = defineProps<{ target: Look | null; active: boolean }>()
const heading = defineModel<number>('heading')
const pose = ref<{ heading: number; tilt: number }>()
const status = ref('')
const listening = ref(false)
let timeout: number
let attempt = 0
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
}
function unavailable(reason = '无法读取罗盘') {
  stop()
  status.value = reason
}
function read(event: Event) {
  const e = event as Orientation
  if (e.beta == null || !Number.isFinite(e.beta) || Math.abs(e.beta) > 180) return
  let rawHeading: number
  if (e.webkitCompassHeading != null) {
    if ((e.webkitCompassAccuracy ?? 0) < 0) return
    rawHeading = e.webkitCompassHeading
  } else if ((e.absolute || e.type === 'deviceorientationabsolute') && e.alpha != null) {
    rawHeading = 360 - e.alpha
  } else return
  if (!Number.isFinite(rawHeading) || rawHeading < 0 || rawHeading > 360) return
  clearTimeout(timeout)
  timeout = window.setTimeout(unavailable, 5000)
  if ((screen.orientation?.angle ?? window.orientation ?? 0) !== 0) {
    heading.value = undefined
    pose.value = undefined
    status.value = '请转回竖屏，再用手机顶端对准目标。'
    return
  }
  // The phone's top edge is the sight line in portrait orientation.
  const flipped = Math.abs(e.beta) > 90
  const bearing = (rawHeading + (flipped ? 180 : 0)) % 360
  const previous = pose.value?.heading ?? bearing
  pose.value = {
    heading: (previous + wrap(bearing - previous)*.35 + 360) % 360,
    tilt: flipped ? Math.sign(e.beta)*(180-Math.abs(e.beta)) : e.beta,
  }
  heading.value = pose.value.heading
  status.value = '竖屏握持，屏幕朝上，手机顶端对准天空。'
}
async function enable() {
  const Sensor = window.DeviceOrientationEvent as typeof DeviceOrientationEvent & {
    requestPermission?: (absolute?: boolean) => Promise<string>
  }
  if (!window.isSecureContext) return unavailable('罗盘需要安全连接')
  if (!Sensor) return unavailable('设备不支持罗盘')
  const id = ++attempt
  listening.value = true
  status.value = '正在读取罗盘…'
  try {
    const permission = Sensor.requestPermission ? await Sensor.requestPermission(true) : 'granted'
    if (id !== attempt) return
    if (permission !== 'granted') return unavailable('未获罗盘权限')
    window.addEventListener('deviceorientationabsolute', read)
    window.addEventListener('deviceorientation', read)
    timeout = window.setTimeout(unavailable, 5000)
  } catch { if (id === attempt) unavailable('罗盘授权失败') }
}
onUnmounted(stop)
const correction = computed(() => {
  if (!pose.value || !props.target) return null
  // Azimuth lines converge overhead. Compare the actual sight lines on the sphere.
  const rad = Math.PI / 180
  const delta = wrap(props.target.az - pose.value.heading)
  const tilt = pose.value.tilt * rad, elevation = props.target.el * rad
  const dot = Math.sin(tilt)*Math.sin(elevation) + Math.cos(tilt)*Math.cos(elevation)*Math.cos(delta*rad)
  const x = delta * Math.cos((tilt+elevation)/2)
  return { angle: Math.atan2(x, props.target.el-pose.value.tilt)/rad, aligned: dot > Math.cos(6*rad) }
})
</script>

<template>
  <section class="guide">
    <header>
      <strong v-if="target">{{ active ? '朝向' : '升起' }} {{ direction(target.az) }} · 仰角 {{ Math.max(0, Math.round(target.el)) }}°</strong>
      <strong v-else>拖动天幕查看方位</strong>
      <button class="accent" :aria-pressed="listening" @click="listening ? (stop(), status = '') : enable()">{{ listening ? '关闭罗盘' : '开启罗盘 ↗' }}</button>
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
