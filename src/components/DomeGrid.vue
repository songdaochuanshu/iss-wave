<template>
  <svg viewBox="-500 -400 1000 400" preserveAspectRatio="none" aria-hidden="true">
    <g class="rim">
      <path d="M-480 0A480 377 0 0 1 480 0M-468 0A468 365 0 0 1 468 0"/>
      <g transform="scale(1 .7854)">
        <path v-for="n in 119" :key="n" :transform="'rotate('+(n*1.5-90)+')'"
          :d="n%5 ? 'M0 -480v7' : 'M0 -480v19'"/>
      </g>
    </g>
    <g class="net">
      <path d="M-468 0A468 116 0 0 1 468 0M-468 0A468 240 0 0 1 468 0"/>
      <path v-for="n in 5" :key="n" :d="'M0 -365A'+(Math.abs(3-n)*155)+' 365 0 0 '+(n>3 ? 1 : 0)+' '+((n-3)*155)+' 0'"/>
      <path d="M-496 0H496"/>
    </g>
    <path class="pole" d="M0 -399 5 -379 25 -375 5 -371 0 -351 -5 -371 -25 -375 -5 -379Z"/>
  </svg>
</template>

<style scoped>
svg { position:absolute; pointer-events:none; width:100%; top:2%; height:calc(var(--horizon) - 2%); fill:none; stroke:#c3e6ff }
path { vector-effect:non-scaling-stroke }
.rim { opacity:.42; stroke-width:.85 }
.net { stroke-dasharray:3 5; opacity:.26 }
.pole { fill:#ffd397; stroke:none }
</style>
