<script setup lang="ts">
import { onMounted, onUnmounted, ref, watch } from 'vue'
import land from '../lib/land.json'
import type { Point } from '../lib/places'
import type { Orbit } from '../lib/ephemeris'
import { ground } from '../lib/orbit'

const props = defineProps<{
  orbit: Orbit | null
  station: (Point & { height: number }) | null
  place: Point
  now: number
}>()
const canvas = ref<HTMLCanvasElement>()
let resize: ResizeObserver | undefined

function draw() {
  const el = canvas.value
  const ctx = el?.getContext('2d')
  if (!el || !ctx || !el.clientWidth) return
  const scale = el.clientWidth * Math.min(3, devicePixelRatio) / 720
  el.width = Math.round(720*scale)
  el.height = Math.round(360*scale)
  ctx.scale(scale,scale)
  function dot(x: number, y: number, r: number) {
    ctx!.beginPath()
    ctx!.arc(x, y, r, 0, Math.PI*2)
    ctx!.fill()
  }
  // Inclusive row spans sampled from Natural Earth land at 1.5°.
  ctx.fillStyle = '#405977'
  land.forEach((row, i) => {
    for (let j=0; j<row.length; j+=2) {
      for (let x=row[j]; x<=row[j+1]; x++) dot(x*3, 12+i*3, 1.04)
    }
  })
  const project = (p: Point) => [360 + p.lon*2, 180 - p.lat*2]
  const sat = props.orbit?.sat
  if (sat && props.station) {
    for (const future of [false, true]) {
      ctx.strokeStyle = '#ff924d'
      ctx.lineWidth = 2
      ctx.setLineDash(future ? [6,6] : [])
      ctx.beginPath()
      let last = Infinity
      for (let i=0; i<=94; i++) {
        try {
          const [x,y] = project(ground(sat, props.now + (future ? i : -i)*30000))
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
  marker(props.place, '#fff7e5', 5)
  if (props.station) marker(props.station, '#ff883c', 7)
}
onMounted(() => {
  draw()
  if (window.ResizeObserver && canvas.value) {
    resize = new ResizeObserver(draw)
    resize.observe(canvas.value)
  }
})
watch(() => [props.now, props.orbit, props.place], draw, { flush: 'post' })
onUnmounted(() => resize?.disconnect())
</script>

<template>
  <section>
    <header><h2>实时轨道</h2><span class="signal" v-if="station">ISS · {{ Math.round(station.height) }} km</span></header>
    <canvas ref="canvas" role="img" :aria-label="station ? '空间站纬度 ' + station.lat.toFixed(1) + ' 经度 ' + station.lon.toFixed(1) : '空间站位置暂不可用'"></canvas>
    <div class="legend"><span>● 观测地</span><span>● 国际空间站</span><span>┄ 未来轨迹</span></div>
  </section>
</template>
