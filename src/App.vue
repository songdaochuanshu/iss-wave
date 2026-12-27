<script setup lang="ts">
import { computed } from 'vue'
import Countdown from './components/Countdown.vue'
import Diary from './components/Diary.vue'
import Horizon from './components/Horizon.vue'
import OrbitMap from './components/OrbitMap.vue'
import PlacePicker from './components/PlacePicker.vue'
import SkyGuide from './components/SkyGuide.vue'
import { useOrbit } from './composables/useOrbit'
import { useWaves } from './composables/useWaves'
import { direction } from './lib/places'

const { now, pass, active, place, station, orbit, target, failed } = useOrbit()
const { global, feedback, busy, diary, persistent, record, wave } = useWaves()
const recorded = computed(() => diary.value.entries.some(entry =>
  pass.value && entry.place === place.value.name && Math.abs(entry.time-pass.value.start) < 120000))
const near = computed(() => pass.value && pass.value.start-now.value <= 15*60000)
const stale = computed(() => orbit.value && Math.abs(now.value-orbit.value.epoch) > 7*86400000)
</script>

<template>
  <div class="hero">
    <Horizon/>
    <header class="nav">
      <h1><img src="/orbit.svg" alt="">对空间站挥手</h1>
      <PlacePicker v-model="place"/>
      <Diary :diary :persistent/>
    </header>
    <Countdown :now :pass :active :failed/>
  </div>

  <main>
    <dl class="stats">
      <div><dt>升起方位</dt><dd>{{ pass ? direction(pass.rise.az) : '—' }}</dd></div>
      <div><dt>最大仰角</dt><dd>{{ pass ? Math.round(pass.peak.el) + '°' : '—' }}</dd></div>
      <div><dt>预计亮度</dt><dd>{{ pass?.light ?? '—' }}</dd></div>
    </dl>
    <div class="data" :class="{ warning: stale }">
      <template v-if="orbit">
        {{ orbit.source }} · {{ orbit.epoch ? new Date(orbit.epoch).toISOString().slice(0,16).replace('T',' ') : '—' }} UTC
        <div v-if="stale">星历时间相差超过 7 天，预报可能严重偏离</div>
      </template>
      <template v-else>星历暂不可用，仍可挥手</template>
    </div>

    <SkyGuide v-if="near && target" :active :target/>
    <div class="actions">
      <button class="primary wave" :disabled="busy" @click="wave(active ? pass : null, place.name)">
        <svg viewBox="0 0 32 32" aria-hidden="true">
          <g transform="rotate(-24 16 16)"><path d="M8 17V8a2 2 0 0 1 4 0v6-9a2 2 0 0 1 4 0v9-8a2 2 0 0 1 4 0v9-6a2 2 0 0 1 4 0v11c0 11-13 12-17 4l-4-8c-1-3 2-4 4-1l3 4"/></g>
          <path d="M21 2q5 1 7 6M23 6l2 2M3 24q2 4 6 5"/>
        </svg>
        {{ busy ? '挥手中…' : '向空间站挥手' }}
      </button>
      <p class="total">{{ global === null ? '本机已挥手' : '全网已挥手' }}
        <strong>{{ (global ?? diary.total).toLocaleString('zh-CN') }}</strong> 次
      </p>
      <p v-if="feedback" role="status">{{ feedback }}</p>
      <p v-if="!persistent">本机存储不可用，记录仅本次页面有效</p>
      <button v-if="active && pass" class="accent" :disabled="recorded" @click="record(pass, place.name)">
        {{ recorded ? '已记入过境日记 ✓' : '记下这次过境' }}
      </button>
    </div>

    <OrbitMap :station :orbit :place :now/>
    <footer>
      <h2>如何找到空间站</h2>
      <p>点上方地点选择城市或使用定位。过境前 15 分钟，抬头指引会出现在挥手按钮上方。过境时跟随箭头，或按文字方位寻找匀速移动的亮点。</p>
      <p>仰角 0° 是地平线，90° 是头顶。星等数字越小越亮。「昼」表示最高点时太阳在地平线上方。白天、云层遮挡或空间站进入地影时，可能无法看见。</p>
      <small>ISS WAVE　/　NORAD 25544</small>
    </footer>
  </main>
</template>
