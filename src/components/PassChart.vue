<script setup lang="ts">
import { computed } from 'vue'
import type { Look } from '../lib/orbit'
import { direction } from '../lib/places'
import type { Target } from '../lib/targets'
import type { Path } from '../sky/path'

const props = defineProps<{
  tracks: { body: Target; path: Path | null }[]
  selected: number
  active: boolean
  finalMinute: boolean
  sight?: Look | null
}>()

// One radius for every pass. Polar coordinates also join 359° to 0° naturally.
function project({ az, el }: Pick<Look,'az' | 'el'>) {
  const r = 54 * (1-Math.min(90,Math.max(0,el))/90)
  const a = az*Math.PI/180
  return { x:r*Math.sin(a), y:-r*Math.cos(a) }
}
const lines = computed(() => props.tracks.flatMap(({body,path}) => {
  if (!path) return []
  const points = path.points.map(project)
  const dash = body.code === 'ISS' ? 'none' : body.code === 'CSS' ? '5 3' : '1 3'
  return [{
    body, dash, rise:points[0], labels:path.labels,
    d:'M'+points.map(p => p.x.toFixed(2)+','+p.y.toFixed(2)).join('L'),
  }]
}))
const current = computed(() => lines.value.find(line => line.body.id === props.selected))
const pin = computed(() => props.sight && project(props.sight))
const description = computed(() => lines.value.map(line =>
  line.body.name + '，' + line.labels.join('，')).join('。'))
</script>

<template>
  <div v-if="lines.length" class="chart">
    <svg class="plot" viewBox="-70 -70 140 140" role="img" :aria-label="'各目标推荐过境，北朝上。'+description">
      <g v-once class="grid">
        <circle r="54" fill="#081b2e99"/>
        <circle r="36" stroke-dasharray="2 3"/>
        <circle r="18" stroke-dasharray="2 3"/>
        <path d="M-54 0H54M0 -54V54"/>
        <path v-for="i in 36" :key="i" :transform="'rotate('+i*10+')'" :d="i%3 ? 'M0 -54v2' : 'M0 -54v5'"/>
        <path d="M-4 0H4M0 -4V4" stroke="#fff4d8"/>
        <text y="-58">北</text><text x="63" y="4">东</text>
        <text y="67">南</text><text x="-63" y="4">西</text>
      </g>
      <path v-for="line in lines" :key="line.body.id" :d="line.d" :stroke="line.body.accent"
        :stroke-dasharray="line.dash"
        :stroke-width="line.body.id === selected ? 2.4 : 1.7" :opacity="line.body.id === selected ? 1 : .8"/>
      <g v-if="current" stroke="var(--target)">
        <path :d="current.d" stroke-width="5" opacity=".25"/>
        <path :d="current.d" class="trace" pathLength="1" stroke="#fff9df"/>
        <circle :cx="current.rise.x" :cy="current.rise.y" r="3" fill="var(--night)" stroke-width="1.5"/>
        <g v-if="pin">
          <line :x2="pin.x" :y2="pin.y" stroke-dasharray="2 2"/>
          <g :transform="'translate('+pin.x+' '+pin.y+')'">
            <circle r="6" class="ring" :class="{ live:active }"/>
            <circle r="3" stroke-width="1.5" fill="#fff9df"/>
          </g>
        </g>
      </g>
    </svg>
    <div>
      <div>过境预告线</div>
      <div class="key">
        <span v-for="{body,dash} in lines" :key="body.id" :style="{ color:body.accent }">
          <svg viewBox="0 0 17 6" aria-hidden="true">
            <path d="M1 3H16" :stroke-dasharray="dash" stroke="currentColor" stroke-width="2"/>
          </svg>{{ body.id === 25544 ? body.code : body.short }}
        </span>
      </div>
      <div v-if="sight && current" class="angles">
        <span>{{ active ? '当前' : finalMinute ? '升起' : '最高点' }}方位<b>{{ direction(sight.az) }}</b></span>
        <span>仰角<b>{{ Math.max(0,Math.round(sight.el)) }}°</b></span>
      </div>
      <p v-else-if="current">当前方位暂不可用</p>
      <p v-else>所选目标暂无预告线</p>
    </div>
  </div>
</template>

<style scoped>
.chart {
  display:grid; grid-template-columns:42% minmax(0,1fr); gap:5%; align-items:center;
  margin-top:12px; text-align:left; font-size:12px; color:#bed2e1;
}
svg { fill:none; stroke-linecap:round; display:block }
.plot { width:100%; max-width:174px; justify-self:center; overflow:visible }
.grid { stroke:#aacee577; stroke-width:.8 }
text { stroke:none; fill:#d5e5f2; font:11px system-ui; text-anchor:middle }
.trace { stroke-width:2; stroke-dasharray:.16 1; opacity:0; animation:inscribe 1.45s ease-out }
.ring { fill:var(--target); fill-opacity:.22 }
.live { animation:locate 1.8s ease-out infinite }
.key,.key span,.angles { display:flex; align-items:center; flex-wrap:wrap }
.key { gap:3px 10px; margin:3px 0 8px; font-weight:600 }
.key span { gap:4px }
.key svg { width:17px }
.angles { gap:0 1.4em }
b { display:block; color:var(--ink); font:600 clamp(15px,1.4vw,20px)/1.6 var(--mono) }
.angles span:last-child b { color:var(--target) }
@keyframes inscribe {
  from { stroke-dashoffset:.16; opacity:0 }
  20%,75% { opacity:1 }
  to { stroke-dashoffset:-1; opacity:0 }
}
@keyframes locate { to { transform:scale(1.8); opacity:0 } }
@media (min-width:940px) {
  .chart { margin-top:20px; font-size:clamp(12px,1vw,15px); position:relative; isolation:isolate }
  .chart::before {
    content:''; position:absolute; inset:-12% -12% -18%; z-index:-1; pointer-events:none;
    background:radial-gradient(ellipse closest-side,#041324e0 22%,#04132499 68%,transparent);
  }
}
@media (max-width:345px), (min-width:940px) and (max-width:1000px) {
  .key { column-gap:6px }
  .key svg { width:11px }
  .angles { column-gap:8px }
}
</style>
