<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import StationArt from './StationArt.vue'

const sky = ref<HTMLCanvasElement>()
let watcher: ResizeObserver | undefined

// Seeded stars and scattered night lights stay still as the countdown changes.
function paint() {
  const el = sky.value
  const ctx = el?.getContext('2d')
  if (!el || !ctx) return
  const w = el.clientWidth, h = el.clientHeight
  const scale = Math.min(devicePixelRatio, 2)
  el.width = w*scale
  el.height = h*scale
  ctx.scale(scale,scale)
  let seed = 25544
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  function glow(x: number, y: number, size: number, color: string) {
    const g = ctx!.createRadialGradient(x,y,0,x,y,size)
    g.addColorStop(0,color)
    g.addColorStop(1,'transparent')
    ctx!.fillStyle = g
    ctx!.fillRect(x-size,y-size,size*2,size*2)
  }
  for (let i=0; i<w*h/380; i++) {
    const x = w*random(), y = h*random()
    const r = .2 + random()**6 * 1.4
    if (r>1.45) glow(x,y,5,'#9cceff70')
    ctx.fillStyle = random()>.5 ? '#fff4df' : '#aed7ff'
    ctx.globalAlpha = .24 + random()*.7
    ctx.fillRect(x,y,r,r)
    ctx.globalAlpha = 1
  }

  const top = h-123, radius = Math.max(w*1.16,680)
  const limb = (x: number) => top + radius - Math.sqrt(radius**2-(x-w/2)**2)
  const earth = ctx.createRadialGradient(w/2,top+radius, radius-128,w/2,top+radius,radius+130)
  for (const [distance,color] of [
    [-128,'#050c17'],[-77,'#071222'],[-33,'#112943'],[-10,'#245280'],
    [-3,'#6eb8fe'],[0,'#dcf4ff'],[1,'#92cdff'],[4,'#3c97f3cc'],
    [18,'#1a69be6b'],[50,'#1263b531'],[130,'#0d3e7500'],
  ] as const) earth.addColorStop((distance+128)/258,color)
  ctx.fillStyle = earth
  ctx.fillRect(0,top-130,w,260)
  ctx.globalCompositeOperation = 'lighter'
  for (let i=0; i<w*.13; i++) {
    const center = w*random(), depth = 8+random()**1.8*86
    const spread = 6+random()*34
    for (let j=0; j<100; j++) {
      const offset = (random()-random())*spread
      const x = center+offset
      const y = limb(x) + depth + Math.sin(offset*.2)*2 + (random()-random())*depth*.24
      ctx.fillStyle = random()>.24 ? '#ffb365' : '#ffe7bc'
      ctx.globalAlpha = (1-depth/105)*random()*.8
      ctx.fillRect(x,y,random()*1.6,random()*.95)
      if (j%12===0) glow(x,y,6,'#f2955030')
    }
  }
  ctx.globalAlpha = 1
  glow(w*.5,top,85,'#69baff52')
  ctx.globalCompositeOperation = 'source-over'
  const fade = ctx.createLinearGradient(0,top,0,h)
  fade.addColorStop(0,'#050c1700')
  fade.addColorStop(1,'#050c17')
  ctx.fillStyle = fade
  ctx.fillRect(0,top,w,h-top)
}
onMounted(() => {
  paint()
  if (window.ResizeObserver && sky.value) {
    watcher = new ResizeObserver(paint)
    watcher.observe(sky.value)
  }
})
onUnmounted(() => watcher?.disconnect())
</script>

<template>
  <div class="scene" aria-hidden="true"><canvas ref="sky"></canvas>
    <svg class="flight" viewBox="0 0 600 150" preserveAspectRatio="none">
      <path d="M-10 146Q280 12 610 11" fill="none" stroke="#f9ca95" stroke-opacity=".52" stroke-dasharray="4 6"/>
    </svg>
    <StationArt/>
  </div>
</template>
