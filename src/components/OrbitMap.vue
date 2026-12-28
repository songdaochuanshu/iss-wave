<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import type { Point } from '../lib/places'
import type { Orbit } from '../lib/ephemeris'
import WorldLayer from './WorldLayer.vue'

const props = defineProps<{
  orbit: Orbit | null
  station: (Point & { height: number }) | null
  place: Point
  now: number
  code: string
  accent: string
}>()
const viewport = ref<HTMLDivElement>()
const camera = ref({ x: 0, y: 0, z: 1 })
const transform = computed(() => {
  const { x,y,z } = camera.value
  return { transform: 'translate('+x+'px,'+y+'px) scale('+z+')', '--marker': 1/z }
})
const touches = new Map<number, {x: number; y: number}>()
function reset() {
  touches.clear()
  camera.value = { x:0, y:0, z:1 }
}
watch(() => props.place, reset)
function focus() {
  const [a,b] = touches.values()
  if (!b) return { ...a, distance: 0 }
  return { x: (a.x+b.x)/2, y: (a.y+b.y)/2, distance: Math.hypot(a.x-b.x,a.y-b.y) }
}
function zoom(ratio: number, x=0, y=0, dx=0, dy=0) {
  const el = viewport.value
  if (!el) return
  const { width, height } = el.getBoundingClientRect()
  const old = camera.value
  const z = Math.max(1,Math.min(5,old.z*ratio))
  const limit = (offset: number, size: number) => {
    const max = size*(z-1)/2
    return Math.min(max,Math.max(-max,offset))
  }
  camera.value = {
    z, x: limit(x+(old.x-x)*z/old.z+dx, width),
    y: limit(y+(old.y-y)*z/old.z+dy, height),
  }
}
let resize: ResizeObserver | undefined
function constrain() {
  touches.clear()
  zoom(1)
}
onMounted(() => {
  if (window.ResizeObserver && viewport.value) {
    resize = new ResizeObserver(constrain)
    resize.observe(viewport.value)
  } else window.addEventListener('resize', constrain)
})
onUnmounted(() => {
  resize?.disconnect()
  window.removeEventListener('resize', constrain)
})
function point(e: MouseEvent) {
  const rect = viewport.value!.getBoundingClientRect()
  return { x:e.clientX-rect.left-rect.width/2, y:e.clientY-rect.top-rect.height/2 }
}
function down(e: PointerEvent) {
  if (touches.size >= 2 || e.button !== 0) return
  viewport.value?.setPointerCapture(e.pointerId)
  touches.set(e.pointerId,point(e))
}
function move(e: PointerEvent) {
  if (!touches.has(e.pointerId)) return
  const before = focus()
  touches.set(e.pointerId,point(e))
  const after = focus()
  zoom(before.distance ? after.distance/before.distance : 1, before.x,before.y,after.x-before.x,after.y-before.y)
}
function wheel(e: WheelEvent) {
  const p = point(e)
  zoom(Math.exp(-e.deltaY*.002),p.x,p.y)
}
</script>

<template>
  <section class="world">
    <header><h2>世界轨道</h2><small>{{ code }} · {{ station ? Math.round(station.height)+' km' : '轨道暂不可用' }}</small></header>
    <div class="viewport" ref="viewport" role="img" :aria-label="station ? '目标纬度 ' + station.lat.toFixed(1) + ' 经度 ' + station.lon.toFixed(1) : '观测地'"
      @pointerdown="down" @pointermove="move" @pointerup="touches.delete($event.pointerId)"
      @pointercancel="touches.delete($event.pointerId)" @lostpointercapture="touches.delete($event.pointerId)" @wheel.prevent="wheel">
      <WorldLayer :accent :orbit :station :place :now :style="transform"/>
    </div>
    <header>
      <small>● 观测地　<span class="legend">● {{ code }}　┄ 未来轨迹</span></small>
      <div class="tools">
        <button aria-label="缩小" @click="zoom(1/1.4)">−</button>
        <button @click="reset">复位</button>
        <button aria-label="放大" @click="zoom(1.4)">＋</button>
      </div>
    </header>
  </section>
</template>

<style scoped>
.legend { color:var(--target) }
.viewport { overflow:hidden; position:relative; aspect-ratio:2; touch-action:none; cursor:grab; margin-top:14px; background:#06101d }
.viewport:active { cursor:grabbing }
.tools button { min-width:36px; font-size:14px }
</style>
