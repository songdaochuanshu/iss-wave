<script setup lang="ts">
import { onMounted, onUnmounted, ref, watch } from 'vue'
import land from '../lib/land.json'
import type { Point } from '../lib/places'
import type { Orbit } from '../lib/ephemeris'
import { ground } from '../lib/orbit'

const props = defineProps<{
  accent?: string
  orbit?: Orbit | null
  station?: (Point & { height: number }) | null
  place: Point
  now?: number
}>()
const canvas = ref<HTMLCanvasElement>()
let resize: ResizeObserver | undefined
let observer: IntersectionObserver | undefined
let visible = true
const terrain = document.createElement('canvas')
terrain.width = 0

function drawTerrain(width: number, height: number, scale: number) {
  if (terrain.width === width && terrain.height === height) return
  terrain.width = width
  terrain.height = height
  const ctx = terrain.getContext('2d')
  if (!ctx) return
  ctx.scale(scale, scale)
  ctx.strokeStyle = '#afcad120'
  ctx.lineWidth = .8
  ctx.beginPath()
  for (let x=0; x<=720; x+=60) {
    ctx.moveTo(x,0)
    ctx.lineTo(x,360)
  }
  for (let y=0; y<=360; y+=60) {
    ctx.moveTo(0,y)
    ctx.lineTo(720,y)
  }
  ctx.stroke()
  ctx.fillStyle = '#48667e'
  ctx.beginPath()
  // Inclusive row spans sampled from Natural Earth land at 1.5°.
  land.forEach((row,i) => {
    for (let j=0; j<row.length; j+=2) {
      for (let x=row[j]; x<=row[j+1]; x++) {
        ctx.moveTo(x*3+1.04, 12+i*3)
        ctx.arc(x*3,12+i*3,1.04,0,Math.PI*2)
      }
    }
  })
  ctx.fill()
}

function draw() {
  const el = canvas.value
  const ctx = el?.getContext('2d')
  if (!visible || !el || !ctx || !el.clientWidth) return
  const scale = el.clientWidth * Math.min(3, devicePixelRatio) / 720
  const width = Math.round(720*scale), height = Math.round(360*scale)
  if (width !== el.width || height !== el.height) {
    el.width = width
    el.height = height
  }
  drawTerrain(width,height,scale)
  ctx.setTransform(1,0,0,1,0,0)
  ctx.clearRect(0,0,width,height)
  ctx.drawImage(terrain,0,0)
  ctx.scale(scale,scale)
  function dot(x: number, y: number, r: number) {
    ctx!.beginPath()
    ctx!.arc(x, y, r, 0, Math.PI*2)
    ctx!.fill()
  }
  const project = (p: Point) => [360 + p.lon*2, 180 - p.lat*2]
  const sat = props.orbit?.sat
  if (sat && props.station) {
    for (const future of [false, true]) {
      ctx.strokeStyle = props.accent ?? '#ffbf78'
      ctx.lineWidth = 2
      ctx.setLineDash(future ? [6,6] : [])
      ctx.beginPath()
      let last = Infinity
      for (let i=0; i<=94; i++) {
        try {
          const [x,y] = project(ground(sat, (props.now ?? 0) + (future ? i : -i)*30000))
          if (Math.abs(x-last)>360) ctx.moveTo(x,y)
          else ctx.lineTo(x,y)
          last=x
        } catch { break }
      }
      ctx.stroke()
    }
  }
  function marker(p: Point, color: string, size: number) {
    const [x,y] = project(p)
    ctx!.fillStyle = color + '38'
    dot(x,y,size*2.5)
    ctx!.fillStyle = '#07111e'
    dot(x,y,size+2)
    ctx!.fillStyle = color
    dot(x,y,size)
  }

  if (props.station) marker(props.station, props.accent ?? '#ffbf78', 7)
}
onMounted(() => {
  if (window.IntersectionObserver && canvas.value) {
    visible = false
    observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      if (visible) draw()
    })
    observer.observe(canvas.value)
  } else draw()
  if (window.ResizeObserver && canvas.value) {
    resize = new ResizeObserver(draw)
    resize.observe(canvas.value)
  }
})
watch(() => [props.now, props.orbit, props.place, props.accent], draw, { flush: 'post' })
onUnmounted(() => {
  resize?.disconnect()
  observer?.disconnect()
})
</script>

<template>
  <div class="plane">
    <canvas ref="canvas" aria-hidden="true"/>
    <i :style="{ left: (place.lon+180)/3.6+'%', top: (90-place.lat)/1.8+'%' }"/>
  </div>
</template>
<style scoped>
.plane,canvas { position:absolute; inset:0; width:100%; height:100%; pointer-events:none }
i { position:absolute; width:7px; height:7px; margin:-3.5px; border-radius:50%; background:#fff9e5; box-shadow:0 0 10px #fff4c0; transform:scale(var(--marker,1)) }
i::before,i::after { content:''; position:absolute; inset:-5px; border:1px solid #fff5ce; border-radius:50%; animation:pulse 2s infinite ease-out }
i::after { animation-delay:-1s }
@keyframes pulse { from { opacity:1; transform:scale(.5) } to { opacity:0; transform:scale(2) } }
</style>
