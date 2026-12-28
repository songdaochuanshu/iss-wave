<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import type { Forecast } from '../composables/useOrbit'
import { useMotion } from '../composables/useMotion'
import type { Place } from '../lib/places'
import { samplePath } from '../sky/path'
import { drawSky } from '../sky/render'

const props = defineProps<{ item: Forecast; place: Place; heading?: number; now: number }>()
const path = computed(() => samplePath(props.item,props.place))
const reduced = useMotion()
const canvas = ref<HTMLCanvasElement>()
const manual = ref<number>()
const center = computed(() => props.heading ?? path.value?.center ?? 0)
const bearing = computed(() => (((manual.value ?? center.value)%360)+360)%360)
let frame = 0, visible = true, start = performance.now()
let resize: ResizeObserver | undefined
let observer: IntersectionObserver | undefined
let drag: { id: number; x: number; bearing: number } | undefined
function begin(event: PointerEvent) {
  if (!event.isPrimary || event.button !== 0) return
  canvas.value?.setPointerCapture(event.pointerId)
  drag = { id: event.pointerId, x: event.clientX, bearing: bearing.value }
}
function move(event: PointerEvent) {
  if (!drag || event.pointerId !== drag.id || !canvas.value) return
  manual.value = drag.bearing+(drag.x-event.clientX)*(path.value?.field ?? 240)/canvas.value.clientWidth
}
function render(time: number) {
  frame = 0
  const el = canvas.value
  const ctx = el?.getContext('2d')
  if (!el || !ctx || !visible) return
  const w = el.clientWidth, h = el.clientHeight
  const scale = Math.min(2,devicePixelRatio)
  if (el.width!==Math.round(w*scale) || el.height!==Math.round(h*scale)) {
    el.width = Math.round(w*scale)
    el.height = Math.round(h*scale)
    ctx.scale(scale,scale)
  }
  const pass = props.item.pass
  const now = reduced.value ? props.now : Date.now()
  const live = !!pass && now >= pass.start && now < pass.end
  const fraction = live && pass ? (now-pass.start)/(pass.end-pass.start)
    : reduced.value ? .42 : ((time-start)/18000+.38)%1
  drawSky(ctx,w,h,pass && now >= pass.end ? null : path.value,bearing.value,fraction,live)
  if (!reduced.value && path.value) schedule()
}
function schedule() {
  if (!frame && visible) frame = requestAnimationFrame(render)
}
watch([bearing, reduced, () => props.now],schedule)
watch([() => props.item.body.id, () => props.item.pass?.start, () => props.place], () => {
  drag = undefined
  manual.value = undefined
  start = performance.now()
  schedule()
})
watch(() => props.heading === undefined, () => { drag = undefined; manual.value = undefined })
onMounted(() => {
  if (!canvas.value) return
  if (window.ResizeObserver) {
    resize = new ResizeObserver(schedule)
    resize.observe(canvas.value)
  }
  if (window.IntersectionObserver) {
    observer = new IntersectionObserver(([entry]) => { visible=entry.isIntersecting; schedule() })
    observer.observe(canvas.value)
  }
  schedule()
})
onUnmounted(() => {
  resize?.disconnect()
  observer?.disconnect()
  cancelAnimationFrame(frame)
})
</script>

<template>
  <div class="dome">
    <canvas ref="canvas" role="slider" :aria-label="path ? path.labels.join('，') + '，拖动查看方位' : '拖动查看方位'" tabindex="0"
      :aria-valuenow="Math.round(bearing)%360" aria-valuemin="0" aria-valuemax="359"
      @keydown.left.prevent="manual=bearing-5" @keydown.right.prevent="manual=bearing+5"
      @pointerdown="begin" @pointermove="move" @lostpointercapture="drag=undefined"/>
    <button @click="manual=undefined">{{ Math.round(bearing)%360 }}° · {{ manual != null ? '回正' : props.heading != null ? '罗盘' : '左右拖动' }}</button>
  </div>
</template>

<style scoped>
.dome { position:relative; height:clamp(288px,37svh,394px); max-width:960px; width:100%; margin:auto }
canvas { width:100%; height:100%; display:block; touch-action:pan-y; cursor:grab }
canvas:active { cursor:grabbing }
button { position:absolute; bottom:59px; left:50%; transform:translateX(-50%); font-size:12px; text-shadow:0 1px 4px #020914; color:#fff4df; letter-spacing:.06em }
.dome button:active { transform:translateX(-50%) }
</style>
