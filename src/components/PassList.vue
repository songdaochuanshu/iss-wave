<script setup lang="ts">
import { remaining } from '../lib/orbit'
import { timestamp } from '../lib/places'
import type { Forecast } from '../composables/useOrbit'
import CraftIcon from './CraftIcon.vue'

defineProps<{ items: Forecast[]; now: number; selected: number }>()
defineEmits<{ select: [id: number] }>()
</script>

<template>
  <section class="schedule">
    <header><h2>下一个过境</h2><small>未来 48 小时 · 设备时间</small></header>
    <TransitionGroup name="order" tag="div">
      <button v-for="{ body, pass, failed } in items" :key="body.id"
        :aria-pressed="body.id === selected" @click="$emit('select', body.id)">
        <CraftIcon :code="body.code"/>
        <span>{{ body.name }}<small>{{ pass ? timestamp(pass.start) : failed ? '星历不可用' : '暂无近期过境' }}</small></span>
        <template v-if="pass">
          <span class="elevation">{{ Math.round(pass.peak.el) }}°<small :class="{ warning: pass.peak.el < 10 }">{{ pass.peak.el < 10 ? '仰角低，难观测' : '最大仰角' }}</small></span>
          <span class="until">{{ remaining(pass,now) }}<small>{{ now >= pass.start ? '正在过境 · 剩余' : '倒计时' }}</small></span>
        </template>
        <span v-else class="until">—</span>
      </button>
    </TransitionGroup>
    <p>各目标优先显示下一次仰角达到 10° 的过境，仅有低仰角过境时保留提示。</p>
  </section>
</template>
