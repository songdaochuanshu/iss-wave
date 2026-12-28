<script setup lang="ts">
import { displayPeak, remaining } from '../lib/orbit'
import { timestamp } from '../lib/places'
import type { Forecast } from '../composables/useOrbit'
import CraftIcon from './CraftIcon.vue'
import OrbitEpoch from './OrbitEpoch.vue'
import PeakAngle from './PeakAngle.vue'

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
      <button v-for="{ body, pass, low, failed, orbit } in items" :key="body.id" :style="{ '--target': body.accent }"
        :aria-pressed="body.id === selected" @click="$emit('select', body.id)">
        <CraftIcon :code="body.code"/>
        <span>{{ body.name }}
          <small v-if="pass">{{ timestamp(pass.start) }}</small>
          <small v-else-if="low">{{ now >= low.start ? '正在过境' : timestamp(low.start) }}</small>
          <small v-else>{{ failed ? '轨道数据异常' : '暂无过境' }}</small>
        </span>
        <template v-if="pass">
          <PeakAngle :degrees="pass.peak.el"/>
          <span class="until">{{ remaining(pass,now) }}<small>{{ now >= pass.start ? '过境剩余' : '倒计时' }}</small></span>
        </template>
        <span v-else-if="low" class="low">最高 {{ displayPeak(low.peak.el) }}°<small>低仰角，难观测</small></span>
        <OrbitEpoch :orbit :now/>
      </button>
    </TransitionGroup>
    <p>按升起时间推荐最大仰角达到 10° 的过境。低仰角记录仅供参考。星历时间为 UTC。</p>
  </section>
</template>
