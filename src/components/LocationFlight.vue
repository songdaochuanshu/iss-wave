<script setup lang="ts">
import { onUnmounted, ref, watch } from 'vue'
import type { Place } from '../lib/places'
import { useMotion } from '../composables/useMotion'
import WorldLayer from './WorldLayer.vue'

const props = defineProps<{ place: Place }>()
const visible = ref(false)
const reduced = useMotion()
let timer: number
watch(() => props.place, () => {
  clearTimeout(timer)
  visible.value = true
  timer = window.setTimeout(() => visible.value = false, reduced.value ? 700 : 2250)
})
onUnmounted(() => clearTimeout(timer))
</script>

<template>
  <Transition name="fade">
    <div class="arrival" v-if="visible" role="status" @click="visible=false">
      <div class="flight">
        <WorldLayer :place :style="{ '--x': -place.lon/3.6+'%', '--y': place.lat/1.8+'%' }"/>
      </div>
      <div class="destination">
        <span>观测地已更新</span>
        <strong>{{ place.name }}</strong>
        {{ Math.abs(place.lat).toFixed(2) }}° {{ place.lat>=0?'N':'S' }}　
        {{ Math.abs(place.lon).toFixed(2) }}° {{ place.lon>=0?'E':'W' }}
      </div>
    </div>
  </Transition>
</template>
<style scoped>
.arrival { position:fixed; inset:0; z-index:10; overflow:hidden; background:#040c17; display:grid; place-items:center }
.flight { position:relative; width:min(96vw,900px); aspect-ratio:2 }
.flight :deep(.plane) { transform:scale(3) translate(var(--x),var(--y)); animation:fly 1.55s cubic-bezier(.32,.05,.16,1) both }
.destination { position:absolute; top:63%; text-align:center; font-size:14px; text-shadow:0 2px 8px #040c17; animation:reveal .45s 1s both }
.destination span { color:var(--orange); letter-spacing:.22em }
strong { display:block; font-size:32px }
@keyframes fly { from { transform:scale(.88) translate(0,0) } }
</style>
