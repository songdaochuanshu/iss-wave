<script setup lang="ts">
import { displayPeak } from '../lib/orbit'

defineProps<{ degrees: number }>()
</script>

<template>
  <span class="peak">
    <svg viewBox="0 0 26 26" aria-hidden="true">
      <path d="M3 3a20 20 0 0 1 20 20H3Z" opacity=".32"/>
      <g :transform="'rotate(' + -degrees + ' 3 23)'">
        <path d="M3 23h20"/>
        <circle cx="23" cy="23" r="2" fill="currentColor"/>
      </g>
    </svg>
    {{ displayPeak(degrees) }}°
    <small>最大仰角</small>
  </span>
</template>

<style scoped>
.peak { display:grid; grid-template-columns:auto auto; align-items:center; column-gap:5px; font-variant-numeric:tabular-nums }
.peak svg { color:var(--target); width:21px; height:21px }
small { grid-column:1/-1; text-align:center }
</style>
