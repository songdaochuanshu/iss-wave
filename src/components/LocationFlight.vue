<script setup lang="ts">
import { onUnmounted, ref, watch } from 'vue'
import type { Place } from '../lib/places'
import { useMotion } from '../composables/useMotion'
import WorldLayer from './WorldLayer.vue'

const props = defineProps<{ place: Place }>()
const visible = ref(false)
const reduced = useMotion()
let timer: number
watch(() => props.place, (next, previous) => {
  if (next.lat === previous.lat && next.lon === previous.lon && next.name === previous.name) return
  clearTimeout(timer)
  visible.value = true
  timer = window.setTimeout(() => visible.value = false, 2250)
})
function skip(event: KeyboardEvent) {
  if (event.key === 'Escape') visible.value = false
}
watch(visible, open => {
  if (open) window.addEventListener('keydown', skip)
  else window.removeEventListener('keydown', skip)
})
onUnmounted(() => {
  clearTimeout(timer)
  window.removeEventListener('keydown', skip)
})
</script>

<template>
  <Transition name="fade">
    <div class="arrival" v-if="visible" :class="{ compact: reduced }" @click="visible=false">
      <div v-if="!reduced" class="flight" :key="place.lat + '/' + place.lon">
        <WorldLayer :place :style="{ '--x': -place.lon/3.6+'%', '--y': place.lat/1.8+'%' }"/>
      </div>
      <button v-if="!reduced" class="skip">跳过 ×</button>
      <div class="destination" role="status">
        <span>观测地已更新</span>
        <strong>{{ place.name }}</strong>
        <template v-if="!reduced">
          {{ Math.abs(place.lat).toFixed(2) }}° {{ place.lat>=0?'N':'S' }}　
          {{ Math.abs(place.lon).toFixed(2) }}° {{ place.lon>=0?'E':'W' }}
        </template>
      </div>
    </div>
  </Transition>
</template>
<style scoped>
.arrival { position:fixed; inset:0; z-index:10; overflow:hidden; background:#040c17; display:grid; place-items:center }
.flight { position:relative; width:min(96vw,170svh,900px); aspect-ratio:2 }
.flight :deep(.plane) { transform:scale(3) translate(var(--x),var(--y)); animation:fly 1.55s cubic-bezier(.32,.05,.16,1) both }
.destination { position:absolute; top:min(63%,100svh - 112px); text-align:center; font-size:14px; text-shadow:0 2px 8px #040c17; animation:reveal .45s 1s both }
.destination span { color:var(--orange); letter-spacing:.22em }
strong { display:block; font-size:32px }
.skip { position:absolute; top:max(10px,env(safe-area-inset-top)); right:5%; color:var(--muted) }
.compact { inset:auto 0 max(18px,env(safe-area-inset-bottom)); margin:auto; width:max-content; padding:10px 18px; border:1px solid var(--line); border-radius:14px; pointer-events:none }
.compact .destination { position:static }
.compact strong { display:inline; font-size:15px; margin-left:8px }
@keyframes fly { from { transform:scale(.88) translate(0,0) } }
</style>
