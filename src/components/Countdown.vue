<script setup lang="ts">
import { computed } from 'vue'
import { remaining } from '../lib/orbit'
import { timestamp } from '../lib/places'
import type { Forecast } from '../composables/useOrbit'

const props = defineProps<{ now: number; item: Forecast; active: boolean }>()
const pass = computed(() => props.item.pass)
const digits = computed(() => remaining(pass.value, props.now))
</script>

<template>
  <div class="countdown">
    <div class="eyebrow"><i/>{{ active ? item.body.name + '正在过境 · 剩余' : '距离' + item.body.name + '过境' }}</div>
    <div class="timer" role="timer" :aria-label="digits">
      <template v-for="(digit,index) in digits" :key="index">
        <b v-if="digit === ':'">:</b>
        <span v-else aria-hidden="true"><Transition name="roll"><em :key="digit">{{ digit }}</em></Transition></span>
      </template>
    </div>
    <div v-if="pass" class="time">
      {{ timestamp(pass.start) }} <i/> 最高 {{ Math.round(pass.peak.el) }}°
      <div v-if="pass.peak.el < 10" class="warning">仰角低，难观测</div>
    </div>
    <div v-else class="time">{{ item.failed ? '轨道数据暂不可用' : '未来 48 小时暂无过境' }}</div>
  </div>
</template>
