<script setup lang="ts">
import { computed, toRef, onMounted, onUnmounted, ref, watch } from 'vue'
import type { Forecast } from '../composables/useOrbit'
import { useMotion } from '../composables/useMotion'
import type { Place } from '../lib/places'
import CraftIcon from './CraftIcon.vue'
import DomeGrid from './DomeGrid.vue'
import type { Path } from '../sky/path'
import { drawSky } from '../sky/render'

const props = defineProps<{ item: Forecast; path: Path | null; place: Place; heading?: number; now: number }>()
const emit = defineEmits<{ pan: [degrees: number] }>()
const anchor = ref<HTMLElement>()
function marker() {
  const pin = anchor.value
  if (visible && pin && !pin.hidden && Number(pin.style.opacity) > .1) return pin.getBoundingClientRect()
}
defineExpose({ marker })
const horizon = .61
const path = toRef(props,'path')
const reduced = useMotion()
const canvas = ref<HTMLCanvasElement>()
const manual = ref<number>()
const center = computed(() => props.heading ?? path.value?.center ?? 0)
const bearing = computed(() => (((manual.value ?? center.value)%360)+360)%360)
let frame = 0, visible = true, start = performance.now()
let lastDraw = -Infinity
let lastBearing: number | undefined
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
  if (!visible || document.hidden) return
  // Cap continuous drawing around 30 fps, also on high-refresh phones.
  if (!reduced.value && time-lastDraw < 32) return schedule()
  lastDraw = time
  const el = canvas.value
  const ctx = el?.getContext('2d')
  if (!el || !ctx || !anchor.value) return
  const w = el.clientWidth, h = el.clientHeight
  if (!w || !h) return
  const scale = Math.min(2,devicePixelRatio,Math.sqrt(1200000/(w*h)))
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
  const track = pass && now >= pass.end ? null : path.value
  const point = drawSky(ctx, {
    w, h, base:horizon*h, path:track, heading:bearing.value,
    progress:fraction, live, phase:reduced.value ? 0 : time-start,
  })
  if (lastBearing !== bearing.value) {
    lastBearing = bearing.value
    emit('pan',lastBearing)
  }
  const pin = anchor.value
  pin.hidden = !point
  if (point) {
    pin.style.transform = 'translate3d('+point.x+'px,'+point.y+'px,0)'
    pin.style.opacity = String(point.opacity)
    pin.style.setProperty('--shift', Math.max(60-point.x,Math.min(0,w-60-point.x))+'px')
  }
  if (!reduced.value && track) schedule()
}
function schedule() {
  if (!frame && visible && !document.hidden) frame = requestAnimationFrame(render)
}
watch([bearing,reduced],schedule)
watch(() => props.now, now => {
  const pass = props.item.pass
  if (pass && now >= pass.start) schedule()
})
watch(path,schedule)
watch([() => props.item.body.id, () => props.item.pass?.start, () => props.place], () => {
  drag = undefined
  manual.value = undefined
  start = performance.now()
  schedule()
})
watch(() => props.heading === undefined, () => { drag = undefined; manual.value = undefined })
onMounted(() => {
  if (!canvas.value) return
  document.addEventListener('visibilitychange',schedule)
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
  document.removeEventListener('visibilitychange',schedule)
  resize?.disconnect()
  observer?.disconnect()
  cancelAnimationFrame(frame)
})
</script>

<template>
  <div class="dome" :style="{ '--horizon':horizon*100+'%' }">
    <DomeGrid/>
    <canvas ref="canvas" role="slider" :aria-label="path ? path.labels.join('，') + '，拖动查看方位' : '拖动查看方位'" tabindex="0"
      :aria-valuenow="Math.round(bearing)%360" aria-valuemin="0" aria-valuemax="359"
      @keydown.left.prevent="manual=bearing-5" @keydown.right.prevent="manual=bearing+5"
      @pointerdown="begin" @pointermove="move" @lostpointercapture="drag=undefined"/>
    <div class="anchor" ref="anchor" hidden aria-hidden="true">
      <div class="beacon">
        <CraftIcon :code="item.body.code"/>
        {{ item.body.code }} · {{ item.pass && now >= item.pass.start ? '实时' : '预演' }}
      </div>
    </div>
    <button @click="manual=undefined">{{ Math.round(bearing)%360 }}° · {{ manual != null ? '回正' : props.heading != null ? '罗盘' : '左右拖动' }}</button>
  </div>
</template>

<style scoped>
.dome { position:relative; height:clamp(286px,37svh,420px); width:100%; margin:10px auto 0 }
canvas { position:relative; width:100%; height:100%; display:block; touch-action:pan-y; cursor:grab }
canvas:active { cursor:grabbing }
button { position:absolute; bottom:53px; left:50%; transform:translateX(-50%); font-size:12px; text-shadow:0 1px 3px #020914,0 0 5px #020914; color:#fff4df; letter-spacing:.06em }
.dome button:active { transform:translateX(-50%) }
.anchor { position:absolute; top:0; left:0; pointer-events:none }
.beacon {
  position:absolute; bottom:18px; left:var(--shift); transform:translateX(-50%);
  display:flex; align-items:center; gap:6px; white-space:nowrap;
  color:var(--ink); font:600 13px var(--mono); text-shadow:0 1px 4px #050f18;
}
.craft { width:39px; fill:#0e2738; stroke:var(--target) }
@media (min-width:940px) {
  .dome { margin:0; height:auto; align-self:stretch; margin-top:24px }
  canvas { position:absolute; inset:0 }
  .beacon { bottom:23px; font-size:15px }
  .craft { width:52px }
}
</style>
