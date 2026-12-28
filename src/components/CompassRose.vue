<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { wrap } from '../sky/path'

const props = defineProps<{ azimuth?: number; correction?: { angle: number; aligned: boolean } | null }>()
const turn = ref(0)
const angle = computed(() => props.correction?.angle ?? props.azimuth)
watch(angle, next => {
  if (next != null && !props.correction?.aligned) turn.value += wrap(next - turn.value)
}, { immediate:true })
</script>

<template>
  <svg class="rose" :class="{ locked:correction?.aligned }" viewBox="-52 -52 104 104" aria-hidden="true">
    <g v-once>
      <circle r="49" stroke-opacity=".55"/>
      <circle r="28" stroke-dasharray="1 3"/>
      <path v-for="i in 72" :key="i" :d="i%9 ? 'M0 -46v3' : 'M0 -48v6'" :transform="'rotate('+i*5+')'"/>
    </g>
    <g v-if="!correction" class="directions">
      <text y="-33">N</text><text x="36" y="3">E</text><text y="39">S</text><text x="-36" y="3">W</text>
    </g>
    <path v-else d="M0 -40v13 M0 40v-13 M-40 0h13 M40 0h-13"/>
    <g v-if="correction?.aligned" class="lock">
      <circle r="20"/><circle r="10"/><circle r="4" fill="currentColor"/>
    </g>
    <g v-else-if="angle != null" class="needle" :style="{ transform:'rotate('+turn+'deg)' }">
      <path d="M0 -26 8 4 0 0 -8 4Z" fill="currentColor"/>
      <path d="M-7 8 0 25 7 8 0 5Z"/>
    </g>
    <circle v-else r="4"/>
  </svg>
</template>

<style scoped>
.rose { display:block; color:#a6bbca; stroke:currentColor; fill:none; width:clamp(70px,10vw,106px); flex:none }
.directions { font:bold 11px var(--mono); fill:var(--ink); stroke:none; text-anchor:middle }
.needle,.locked { color:var(--target) }
.needle { transition:transform .32s cubic-bezier(.21,.8,.35,1) }
.lock { animation:acquire .5s ease-out }
@keyframes acquire { from { transform:scale(1.6); opacity:.2 } }
</style>
