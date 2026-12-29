<script setup lang="ts">
import ClockFace from './ClockFace.vue'
import { computed } from 'vue'
import { displayPeak, remaining } from '../lib/orbit'
import { epochWarning } from '../lib/ephemeris'
import { timestamp } from '../lib/places'
import type { Forecast } from '../composables/useOrbit'

const props = defineProps<{ now: number; item: Forecast; active: boolean }>()
const pass = computed(() => props.item.pass)
const warning = computed(() => props.item.orbit && epochWarning(props.item.orbit.epoch, props.now))
const digits = computed(() => remaining(pass.value, props.now))
const finalMinute = computed(() => {
  const until = (pass.value?.start ?? Infinity)-props.now
  return until > 0 && until <= 60000
})
const progress = computed(() => {
  const event = pass.value
  if (!event) return 0
  if (finalMinute.value) return 1-(event.start-props.now)/60000
  return props.active ? (props.now-event.start)/(event.end-event.start) : 0
})
</script>

<template>
  <div class="countdown">
    <div class="catalog">{{ item.body.code }} <i/> NORAD {{ item.body.id }}</div>
    <h2>{{ item.body.name }}</h2>
    <div v-if="!pass" class="empty" role="status">
      <strong>{{ item.failed ? '轨道数据暂不可用' : '未来 48 小时暂无推荐过境' }}</strong>
      <p v-if="item.low" class="warning">{{ now >= item.low.start ? '正在过境' : timestamp(item.low.start) }} · 最高 {{ displayPeak(item.low.peak.el) }}° · 低仰角，难观测</p>
      <p v-else>{{ item.failed ? '请稍后再试或切换目标' : '可切换目标或更换观测地' }}</p>
    </div>
    <template v-else>
      <p class="phase">{{ active ? '正在过境 · 剩余时间' : finalMinute ? '即将升起 · 最后一分钟' : '距推荐过境还有' }}</p>
      <ClockFace :digits/>
      <div class="track" :key="pass.start + '-' + active" :class="{ closing:finalMinute }"
        role="progressbar" :aria-label="finalMinute ? '升起前最后一分钟' : '过境进度'" :aria-valuenow="Math.round(progress*100)">
        <i :style="{ transform:'scaleX('+progress+')' }"/>
      </div>
      <div class="time">
        <span>升起 <b>{{ timestamp(pass.start) }}</b></span>
        <span>最高仰角 <b>{{ displayPeak(pass.peak.el) }}°</b></span>
        <span>落下 <b>{{ timestamp(pass.end).slice(-5) }}</b></span>
      </div>
      <p v-if="item.low && now >= item.low.start" class="warning">
        当前低空过境 · 最高 {{ displayPeak(item.low.peak.el) }}° · 仅供记录
      </p>
    </template>
    <p v-if="warning" class="warning" role="status">{{ warning }}，预报可能有偏差</p>
    <slot :finalMinute="finalMinute"/>
  </div>
</template>

<style scoped>
.countdown {
  margin:18px auto 0; width:min(86%,334px); text-align:center;
  text-shadow:0 1px 6px #03131f; animation:reveal .48s both;
}
.catalog { display:none; color:var(--target); font:14px var(--mono); letter-spacing:.14em }
.catalog i { width:40px; height:1px; background:currentColor; opacity:.65 }
h2,.phase { display:inline-block; vertical-align:middle }
h2 { font-size:clamp(21px,6vw,28px); letter-spacing:.09em }
.phase { margin-left:10px; color:var(--target); font-size:13px; letter-spacing:.05em }
.timer { margin:7px 0 12px }
.track { height:1px; background:#c1dfdf66; position:relative; margin:0 3px }
.track::before,.track::after { position:absolute; content:''; width:5px; height:5px; top:-2px; background:var(--target); transform:rotate(45deg) }
.track::before { left:-2px }
.track::after { right:-2px }
.track i { display:block; height:100%; background:var(--target); transform-origin:left; transition:transform 1s linear }
.closing i { box-shadow:0 0 7px 1px var(--target) }
.time { display:flex; justify-content:space-between; text-align:left; font-size:12px; margin-top:9px; color:#c6d8de }
.time span:last-child { text-align:right }
b { display:block; font:15px/1.5 var(--mono); color:var(--ink) }
.warning,.empty p { margin-top:6px; font-size:13px }
.empty { padding:18px 0 }
@media (min-width:940px) {
  .countdown { text-align:left; width:100%; margin:0; padding:32px 0 72px }
  .catalog { display:flex; align-items:center; gap:14px }
  h2 { display:block; font-size:clamp(40px,3.8vw,64px); margin:12px 0 26px }
  .phase { margin:0; font-size:15px; letter-spacing:.16em }
  .timer { margin:10px -1% 24px }
  .time { font-size:14px; margin-top:14px }
  b { font-size:clamp(16px,1.4vw,21px) }
}
</style>
