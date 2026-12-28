<script setup lang="ts">
import { ref, watch, onUnmounted } from 'vue'
import { useMotion } from '../composables/useMotion'

const emitter = ref<HTMLElement>()
const reduced = useMotion()
const animations: Animation[] = []
function stop() {
  for (const animation of animations) animation.cancel()
  animations.length = 0
}

function send(button: HTMLElement, destination?: DOMRect) {
  stop()
  const el = emitter.value
  if (!el?.animate || reduced.value) return
  const rect = button.getBoundingClientRect()
  const x = rect.x + rect.width/2, y = rect.y + rect.height/2
  el.style.left = x+'px'
  el.style.top = y+'px'
  // The ripples acknowledge the gesture. Only the response text confirms a count.
  const aim = destination && destination.top >= 0 && destination.bottom < y
  const dx = aim ? destination.left + destination.width/2 - x : 0
  const dy = aim ? destination.top + destination.height/2 - y : 0
  for (const [i, ring] of Array.from(el.children).entries()) {
    animations.push(ring.animate([
      { transform:'scale(.16)', opacity:0 },
      { transform:'scale(.55)', opacity:.85, offset:.18 },
      { transform:'translate('+dx*.65+'px,'+dy*.65+'px) scale(1)', opacity:.48, offset:.72 },
      { transform:'translate('+dx+'px,'+dy+'px) scale('+(aim ? .32 : 1.4)+')', opacity:0 },
    ], { duration:1250, delay:200*i, easing:'ease-out' }))
  }
}

watch(reduced,stop)
onUnmounted(stop)
defineExpose({ send, stop })
</script>

<template>
  <div class="signal" ref="emitter" aria-hidden="true">
    <i v-for="i in 3" :key="i"/>
  </div>
</template>

<style scoped>
.signal { position:fixed; pointer-events:none; z-index:5 }
i { position:absolute; inset:-80px; border-radius:50%; border:2px solid var(--target); box-shadow:0 0 12px var(--target); opacity:0 }
</style>
