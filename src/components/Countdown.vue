<script setup lang="ts">
import { computed } from 'vue'
import { displayPeak, remaining } from '../lib/orbit'
import { epochWarning } from '../lib/ephemeris'
import { timestamp } from '../lib/places'
import type { Forecast } from '../composables/useOrbit'

const props = defineProps<{ now: number; item: Forecast; active: boolean }>()
const pass = computed(() => props.item.pass)
const warning = computed(() => props.item.orbit && epochWarning(props.item.orbit.epoch, props.now))
const digits = computed(() => remaining(pass.value, props.now))
</script>

<template>
  <div class="countdown">
    <div v-if="!pass" class="empty" role="status">
      <div class="eyebrow">{{ item.body.name }}</div>
      <h2>{{ item.failed ? '轨道数据暂不可用' : '未来 48 小时暂无推荐过境' }}</h2>
      <p v-if="item.low" class="warning">{{ now >= item.low.start ? '正在过境' : timestamp(item.low.start) }} · 最高 {{ displayPeak(item.low.peak.el) }}° · 低仰角，难观测</p>
      <p v-else>{{ item.failed ? '请稍后再试或切换目标' : '可切换目标或更换观测地' }}</p>
    </div>
    <template v-else>
      <div class="eyebrow"><i/>{{ item.body.name }} · {{ active ? '正在过境，剩余' : '推荐过境倒计时' }}</div>
      <div class="timer" role="timer" :aria-label="digits">
        <template v-for="(digit,index) in digits" :key="index">
          <b v-if="digit === ':'">:</b>
          <span v-else aria-hidden="true"><Transition name="roll"><em :key="digit">{{ digit }}</em></Transition></span>
        </template>
      </div>
      <div class="time">
        {{ timestamp(pass.start) }} <i/> 最高 {{ displayPeak(pass.peak.el) }}°
      </div>
      <p v-if="item.low && now >= item.low.start" class="warning">
        当前低空过境 · 最高 {{ displayPeak(item.low.peak.el) }}° · 仅供记录
      </p>
    </template>
    <p v-if="warning" class="warning" role="status">{{ warning }}，预报可能有偏差</p>
  </div>
</template>
