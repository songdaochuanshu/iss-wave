<script setup lang="ts">
import { ref, onUnmounted } from 'vue'
import { useMotion } from '../composables/useMotion'

const surface = ref<HTMLCanvasElement>()
const reduced = useMotion()
let frame = 0
function send(button: HTMLElement) {
  const el = surface.value
  const ctx = el?.getContext('2d')
  if (!el || !ctx || reduced.value) return
  cancelAnimationFrame(frame)
  const rect = button.getBoundingClientRect()
  const w = innerWidth, h = innerHeight
  // Limit fill rate on high-DPI and wide displays. Reuse the backing store.
  const scale = Math.min(devicePixelRatio, 1.5, Math.sqrt(1500000/(w*h)))
  if (el.width !== Math.round(w*scale) || el.height !== Math.round(h*scale)) {
    el.width = Math.round(w*scale)
    el.height = Math.round(h*scale)
  }
  ctx.setTransform(scale,0,0,scale,0,0)
  const burst = Array.from({length:w < 600 ? 54 : 86}, () => ({
    origin: rect.x+Math.random()*rect.width, delay: Math.random()*.4,
    size: Math.random()*2.4+.7, spread: (Math.random()-.5)*w,
    duration: .85+Math.random()*.95,
  }))
  const start = performance.now()
  function animate(time: number) {
    const elapsed = Math.max(0,time-start)/1000
    ctx!.clearRect(0,0,w+1,h+1)
    if (elapsed>2.2 || reduced.value) return
    burst.forEach(({ origin,delay,size,spread,duration }, index) => {
      const p = (elapsed-delay)/duration
      if (p<=0 || p>=1) return
      const arc = Math.sin(p*Math.PI)
      const x = origin*(1-p)+w*.5*p+spread*arc
      const y = (rect.y+rect.height/2)*(1-p)+arc*.12*h
      ctx!.globalAlpha = arc**.55
      ctx!.fillStyle = index%3 ? '#ff973e' : '#ffefb3'
      ctx!.beginPath()
      ctx!.ellipse(x,y,size/2,size*(1+p*3),-spread/w*.5,0,Math.PI*2)
      ctx!.fill()
    })
    frame = requestAnimationFrame(animate)
  }
  frame = requestAnimationFrame(animate)
}
defineExpose({send})
onUnmounted(() => cancelAnimationFrame(frame))
</script>

<template><canvas ref="surface" aria-hidden="true" class="signal-burst"/></template>
<style scoped>
.signal-burst { position:fixed; inset:0; width:100%; height:100%; z-index:5; pointer-events:none }
</style>
