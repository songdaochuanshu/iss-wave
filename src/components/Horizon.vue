<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import { landscape, randomSequence } from '../sky/landscape'

const sky = ref<HTMLCanvasElement>()
let resize: ResizeObserver | undefined
const random = randomSequence(20580)
const stars = Array.from({length: 58}, () => ({
  left: random()*100+'%', top: random()*76+'%', animationDelay: -random()*6+'s',
  animationDuration: 2+random()*4+'s', width: .9+random()*1.8+'px',
}))
function paint() {
  const el = sky.value
  const ctx = el?.getContext('2d')
  if (!el || !ctx || !el.clientWidth) return
  const scale = Math.min(2, devicePixelRatio)
  el.width = el.clientWidth*scale
  el.height = el.clientHeight*scale
  ctx.scale(scale,scale)
  landscape(ctx,el.clientWidth,el.clientHeight)
}
onMounted(() => {
  paint()
  if (window.ResizeObserver && sky.value) {
    resize = new ResizeObserver(paint)
    resize.observe(sky.value)
  }
})
onUnmounted(() => resize?.disconnect())
</script>

<template>
  <div class="scene" aria-hidden="true">
    <canvas ref="sky"/>
    <svg class="constellation" viewBox="0 0 200 100" fill="none">
      <path d="m8 16 35 4 22 17 30 9 53-12 30 32-56 16-27-36" stroke="#bed7f4" stroke-width=".7" opacity=".52"/>
      <g fill="#f4f9ff">
        <circle cx="8" cy="16" r="1.8"/><circle cx="43" cy="20" r="1.1"/><circle cx="65" cy="37" r="1.6"/>
        <circle cx="95" cy="46" r="1.5"/><circle cx="148" cy="34" r="2"/><circle cx="178" cy="66" r="1.4"/><circle cx="122" cy="82" r="1.7"/>
      </g>
    </svg>
    <i v-for="(star,i) in stars" :key="i" :style="star"/>
  </div>
</template>

<style scoped>
.scene,.scene canvas { position:absolute; inset:0; width:100%; height:100%; pointer-events:none }
.scene { z-index:-1; background:linear-gradient(#030915,#163354); animation:arrive 1.4s ease-out }
.constellation { position:absolute; left:4%; top:43%; width:clamp(89px,18vw,240px); transform:rotate(-22deg); opacity:.7 }
.scene i { position:absolute; aspect-ratio:1; border-radius:50%; background:#f2fbff; box-shadow:0 0 6px #9bc7ff; animation:blink infinite alternate }
.scene i:nth-child(9n)::before,.scene i:nth-child(9n)::after { content:''; position:absolute; background:#c1deff80; inset:-4px 35% }
.scene i:nth-child(9n)::after { transform:rotate(90deg) }
@keyframes blink { from { opacity:.16; transform:scale(.7) } to { opacity:1; transform:scale(1.1) } }
@keyframes arrive { from { opacity:0; transform:scale(1.05) } }
</style>
