<script setup lang="ts">
import { onMounted, onUnmounted, ref, watch } from 'vue'
import { landscape, randomSequence } from '../sky/landscape'
import { useMotion } from '../composables/useMotion'

const sky = ref<HTMLCanvasElement>()
const stars = ref<SVGSVGElement>()
const near = ref<HTMLElement>()
const reduced = useMotion()
// The brightest stars sit in front of the constellations.
const beacons = [[9,32],[28,78],[46,18],[55,68],[69,38],[82,85],[94,54]]
let resize: ResizeObserver | undefined
const random = randomSequence(20580)
const field = Array.from({length:160}, () => ({
  x:random()*100+'%', y:random()*100+'%', r:.4+random()**4*1.6, opacity:.35+random()*.65,
}))

function paint() {
  const el = sky.value
  const ctx = el?.getContext('2d')
  if (!el || !ctx || !el.clientWidth || !el.clientHeight) return
  const w = el.clientWidth, h = el.clientHeight
  const scale = Math.min(2,devicePixelRatio,Math.sqrt(2200000/(w*h)))
  el.width = Math.round(w*scale)
  el.height = Math.round(h*scale)
  ctx.scale(scale,scale)
  landscape(ctx,w,h)
}

// Only the foreground stars move. Periodic displacement keeps north seamless.
let lastBearing = 0
function pan(bearing: number) {
  lastBearing = bearing
  if (!stars.value || !near.value) return
  const angle = bearing*Math.PI/180
  const offset = (depth: number) => reduced.value ? '' :
    'translate3d('+(-24*depth*Math.sin(angle))+'px,'+(8*depth*Math.cos(angle))+'px,0)'
  stars.value.style.transform = offset(1)
  near.value.style.transform = offset(1.8)
}
watch(reduced, () => pan(lastBearing))
defineExpose({ pan })
onMounted(() => {
  if (window.ResizeObserver && sky.value) {
    resize = new ResizeObserver(paint)
    resize.observe(sky.value)
  } else {
    paint()
    window.addEventListener('resize',paint)
  }
})
onUnmounted(() => {
  resize?.disconnect()
  window.removeEventListener('resize',paint)
})
</script>

<template>
  <div class="scene" aria-hidden="true">
    <canvas ref="sky"/>
    <svg ref="stars" class="stars">
      <circle v-for="(star,i) in field" :key="i" :cx="star.x" :cy="star.y" :r="star.r" :opacity="star.opacity"/>
      <svg x="30%" y="22%" width="16%" height="24%" viewBox="0 0 200 100">
        <path d="m8 16 35 4 22 17 30 9 53-12 30 32-56 16-27-36"/>
        <circle cx="8" cy="16" r="1.8"/><circle cx="43" cy="20" r="1.1"/><circle cx="65" cy="37" r="1.6"/>
        <circle cx="95" cy="46" r="1.5"/><circle cx="148" cy="34" r="2"/><circle cx="178" cy="66" r="1.4"/><circle cx="122" cy="82" r="1.7"/>
      </svg>
      <svg x="78%" y="18%" width="16%" height="24%" viewBox="0 0 180 90">
        <path d="M6 60 62 23 87 56 125 42 166 81"/>
        <circle cx="6" cy="60" r="2"/><circle cx="62" cy="23" r="2.2"/><circle cx="87" cy="56" r="1.6"/>
        <circle cx="125" cy="42" r="1.8"/><circle cx="166" cy="81" r="2.5"/>
      </svg>
    </svg>
    <div class="near" ref="near">
      <i v-for="([x,y],i) in beacons" :key="i"
        :style="{ left:x+'%', top:y+'%', animationDelay:-i*1.7+'s' }"/>
    </div>
  </div>
</template>

<style scoped>
.scene,canvas { position:absolute; inset:0; width:100%; height:100%; pointer-events:none }
.scene { z-index:-1 }
.near,.stars { position:absolute; inset:0 -30px; width:calc(100% + 60px); height:73%; fill:#e2f5ff; transition:transform .36s ease-out }
.near { top:14%; height:62% }
.near i {
  position:absolute; width:3px; height:3px; border-radius:50%; background:#fffefa;
  color:#9bdbff; box-shadow:0 0 4px 1px,0 0 13px 3px;
  animation:glint 3.7s ease-in-out infinite alternate;
}
.near i:nth-child(odd) { color:#ffc583; animation-duration:5.2s }
.near i::before,.near i::after {
  content:''; position:absolute; inset:1px -5px; background:linear-gradient(90deg,transparent,currentColor,transparent);
}
.near i::after { transform:rotate(90deg) scaleX(1.5) }
.stars path { fill:none; stroke:#d1ebff; stroke-width:.8; opacity:.46 }
.stars svg { animation:glint 5s ease-in-out infinite alternate }
.stars svg:last-child { animation-delay:-4s }
@keyframes glint { from { opacity:.45 } to { opacity:.95 } }
@media (min-width:940px) {
  .near i:nth-child(-n+2) { display:none }
}
@media (max-width:939px) {
  .near,.stars { height:30%; top:54% }
  .near i:nth-child(3n) { display:none }
  .stars svg:first-of-type { transform:translate(-21%,27%) }
}
</style>
