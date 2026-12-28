<script setup lang="ts">
import { computed } from 'vue'
import { lowElevation, remaining } from '../lib/orbit'
import { timestamp } from '../lib/places'
import type { Forecast } from '../composables/useOrbit'

const props = defineProps<{ now: number; item: Forecast; active: boolean }>()
const pass = computed(() => props.item.pass)
const digits = computed(() => remaining(pass.value, props.now))
</script>

<template>
  <div class="countdown">
    <div v-if="!pass" class="empty" role="status">
      <div class="eyebrow">{{ item.body.name }}</div>
      <h2>{{ item.failed ? '轨道数据暂不可用' : '未来 48 小时暂无可观测过境' }}</h2>
      <p v-if="item.low" class="warning">{{ timestamp(item.low.start) }} · 最高 {{ lowElevation(item.low.peak.el) }} · 仰角低，难观测</p>
      <p v-else>{{ item.failed ? '请稍后再试或切换目标' : '可切换目标或更换观测地' }}</p>
    </div>
    <template v-else>
      <div class="eyebrow"><i/>{{ active ? item.body.name + '正在过境 · 剩余' : '距离' + item.body.name + '过境' }}</div>
      <div class="timer" role="timer" :aria-label="digits">
        <template v-for="(digit,index) in digits" :key="index">
          <b v-if="digit === ':'">:</b>
          <span v-else aria-hidden="true"><Transition name="roll"><em :key="digit">{{ digit }}</em></Transition></span>
        </template>
      </div>
      <div class="time">
        {{ timestamp(pass.start) }} <i/> 最高 {{ Math.round(pass.peak.el) }}°
      </div>
    </template>
  </div>
</template>
