<script setup lang="ts">
import { lowElevation, remaining } from '../lib/orbit'
import { timestamp } from '../lib/places'
import type { Forecast } from '../composables/useOrbit'
import CraftIcon from './CraftIcon.vue'
import OrbitEpoch from './OrbitEpoch.vue'

defineProps<{ items: Forecast[]; now: number; selected: number }>()
defineEmits<{ select: [id: number] }>()
</script>

<template>
  <section class="schedule">
    <header><h2>下一个过境</h2><small>未来 48 小时 · 设备时间</small></header>
    <p v-if="!items.some(item => item.pass)" role="status">
      {{ items.every(item => item.failed) ? '所有目标的轨道数据暂不可用' : '当前观测地暂无可推荐的过境' }}
    </p>
    <TransitionGroup name="order" tag="div">
      <button v-for="{ body, pass, low, failed, orbit } in items" :key="body.id"
        :aria-pressed="body.id === selected" @click="$emit('select', body.id)">
        <CraftIcon :code="body.code"/>
        <span>{{ body.name }}<small>{{ pass ? timestamp(pass.start) : low ? timestamp(low.start) : failed ? '轨道数据异常' : '暂无可观测过境' }}</small></span>
        <template v-if="pass">
          <span class="elevation">{{ Math.round(pass.peak.el) }}°<small>最大仰角</small></span>
          <span class="until">{{ remaining(pass,now) }}<small>{{ now >= pass.start ? '正在过境 · 剩余' : '倒计时' }}</small></span>
        </template>
        <span v-else-if="low" class="low">最高 {{ lowElevation(low.peak.el) }}<small>仰角低，难观测</small></span>
        <OrbitEpoch :orbit :now/>
      </button>
    </TransitionGroup>
    <p>按升起时间推荐最大仰角达到 10° 的过境。低仰角记录仅供参考。星历时间为 UTC。</p>
  </section>
</template>
