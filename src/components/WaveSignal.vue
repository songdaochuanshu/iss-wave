<script setup lang="ts">
import { onUnmounted, ref, watch } from 'vue'
import { useMotion } from '../composables/useMotion'
import { drawSignal, duration } from '../sky/signal'

const props = defineProps<{ accent: string; destination?: () => DOMRect | undefined }>()
const canvas = ref<HTMLCanvasElement>()
const reduced = useMotion()
let frame = 0

function stop() {
  cancelAnimationFrame(frame)
  document.removeEventListener('visibilitychange',stop)
  window.removeEventListener('resize',stop)
  if (canvas.value) canvas.value.width = canvas.value.height = 0
}

// The gesture is local. Only the response text confirms a count.
function send(button: HTMLElement) {
  stop()
  const el = canvas.value
  if (!el || reduced.value || document.hidden) return
  const ctx = el.getContext('2d')
  const w = el.clientWidth, h = el.clientHeight
  if (!ctx || !w || !h) return
  const scale = Math.min(2,devicePixelRatio,Math.sqrt(1100000/(w*h)))
  el.width = Math.round(w*scale)
  el.height = Math.round(h*scale)
  ctx.scale(scale,scale)
  let previous: DOMRect | undefined
  let last = -Infinity
  const start = performance.now()
  const tick = (time: number) => {
    const elapsed = time-start
    if (elapsed >= duration || document.hidden) return stop()
    frame = requestAnimationFrame(tick)
    if (time-last < 32) return
    if (!previous && elapsed > 1020) return stop()
    const hand = button.getBoundingClientRect()
    const from = { x:hand.left+hand.width/2, y:hand.top+hand.height/2 }
    const mark = props.destination?.()
    // Do not retarget a wave across a rehearsal reset or a projection seam.
    const visible = mark && mark.top >= 0 && mark.top < Math.min(h,from.y) && mark.left >= 0 && mark.left <= w
    const continuous = last === -Infinity || (previous && mark && Math.abs(mark.left-previous.left) < Math.min(200,w*.4))
    previous = visible && continuous ? mark : undefined
    last = time
    ctx.clearRect(0,0,w,h)
    drawSignal(ctx,elapsed,from,previous,props.accent,w < 700)
  }
  document.addEventListener('visibilitychange',stop)
  window.addEventListener('resize',stop)
  frame = requestAnimationFrame(tick)
}

watch(reduced,stop)
onUnmounted(stop)
defineExpose({ send })
</script>

<template>
  <canvas ref="canvas" width="0" height="0" aria-hidden="true"/>
</template>

<style scoped>
canvas { position:fixed; inset:0; width:100%; height:100%; pointer-events:none; z-index:5 }
</style>
