<script setup lang="ts">
import { computed } from 'vue'
import type { Pass } from '../lib/orbit'
import { timestamp } from '../lib/places'

const props = defineProps<{ now: number; pass: Pass | null; active: boolean; failed: boolean }>()
const digits = computed(() => {
  if (!props.pass) return ['--','--','--']
  const seconds = Math.max(0, Math.ceil(((props.active ? props.pass.end : props.pass.start) - props.now)/1000))
  return [Math.floor(seconds/3600), Math.floor(seconds/60)%60, seconds%60]
    .map(n => String(n).padStart(2,'0'))
})
</script>

<template>
  <div class="countdown">
    <div class="eyebrow"><i/>{{ active ? '正在过境 · 剩余时间' : '距离国际空间站过境' }}</div>
    <div class="timer" role="timer" :aria-label="digits.join(':')">
      <template v-for="(part,index) in digits" :key="index">
        <b v-if="index">:</b><span>{{ part }}</span>
      </template>
    </div>
    <div v-if="pass" class="time">
      {{ timestamp(pass.start) }} — {{ timestamp(pass.end).slice(-5) }}
      <small>设备时间</small>
    </div>
    <div v-else class="time">{{ failed ? '暂时无法计算轨道' : '未来 48 小时暂无过境' }}</div>
  </div>
</template>
