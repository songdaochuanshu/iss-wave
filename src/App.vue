<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import Countdown from './components/Countdown.vue'
import CraftIcon from './components/CraftIcon.vue'
import Diary from './components/Diary.vue'
import Horizon from './components/Horizon.vue'
import LocationFlight from './components/LocationFlight.vue'
import OrbitEpoch from './components/OrbitEpoch.vue'
import OrbitMap from './components/OrbitMap.vue'
import PassList from './components/PassList.vue'
import PlacePicker from './components/PlacePicker.vue'
import SkyDome from './components/SkyDome.vue'
import SkyGuide from './components/SkyGuide.vue'
import WaveSignal from './components/WaveSignal.vue'
import { useMotion } from './composables/useMotion'
import { useOrbit } from './composables/useOrbit'
import { useWaves } from './composables/useWaves'
import { findEntry } from './lib/diary'
import { timestamp } from './lib/places'
import { targets } from './lib/targets'

const { now, pass, observing, active, place, station, selected, chosen, sorted, target } = useOrbit()
const { global, feedback, busy, cooldown, diary, persistent, record, wave } = useWaves()
const body = computed(() => selected.value.body)
const orbit = computed(() => selected.value.orbit)
const recorded = computed(() => observing.value &&
  !!findEntry(diary.value, observing.value, place.value.name, body.value))
const progress = computed(() => pass.value && active.value
  ? (now.value-pass.value.start)/(pass.value.end-pass.value.start) : 0)
const heading = ref<number>()
const signal = ref<InstanceType<typeof WaveSignal>>()
const reduced = useMotion()
const view = ref<HTMLElement>()
let transition: Animation | undefined
watch([body, reduced], ([current, reduce], [previous]) => {
  transition?.cancel()
  if (reduce || current === previous) return
  transition = view.value?.animate?.([
    { opacity: .74, transform: 'translateY(5px)' },
    { opacity: 1, transform: 'translateY(0)' },
  ], { duration: 280, easing: 'ease-out' })
}, { flush: 'post' })

function select(id: number) {
  chosen.value = id
  window.scrollTo({ top:0, behavior:reduced.value ? 'instant' : 'smooth' })
}
function send(event: MouseEvent) {
  if (busy.value || cooldown.value) return
  signal.value?.send(event.currentTarget as HTMLElement)
  void wave(observing.value, place.value.name, body.value)
}
</script>

<template>
  <main :style="{ '--target': body.accent }">
    <div class="hero">
      <Horizon/>
      <header class="nav">
        <h1><img src="/orbit.svg" alt="">对空间站挥手</h1>
        <PlacePicker v-model="place"/>
        <Diary :diary :persistent/>
      </header>
      <nav aria-label="切换观测目标">
        <button v-for="item in targets" :key="item.id" :aria-pressed="item.id === body.id"
          :style="{ '--target': item.accent }" :aria-label="item.name" @click="chosen=item.id">
          <CraftIcon :code="item.code"/>{{ item.short }}
        </button>
      </nav>
      <div ref="view" class="view">
        <Countdown :key="body.id" :now :item="selected" :active/>
        <SkyDome :item="selected" :place :heading :now/>
      </div>
    </div>
    <div class="controls">
      <div class="observation">
        <div v-if="pass" class="progress" :key="pass.start">
          <span>{{ timestamp(pass.start).slice(-5) }} 升起</span>
          <div role="progressbar" aria-label="过境进度" :aria-valuenow="Math.round(progress*100)">
            <i :style="{ transform:'scaleX('+progress+')' }"/>
          </div>
          <span>{{ timestamp(pass.end).slice(-5) }} 落下</span>
        </div>
        <SkyGuide v-model:heading="heading" :active :target/>
        <div class="data">
          <strong>{{ body.code }} 星历</strong>
          <OrbitEpoch :orbit :now/>
        </div>
      </div>
      <div class="actions">
        <button class="primary wave" :disabled="busy || cooldown > 0" :aria-busy="busy" @click="send">
          <svg viewBox="0 0 32 32" aria-hidden="true">
            <g transform="rotate(-24 16 16)"><path d="M8 17V8a2 2 0 0 1 4 0v6-9a2 2 0 0 1 4 0v9-8a2 2 0 0 1 4 0v9-6a2 2 0 0 1 4 0v11c0 11-13 12-17 4l-4-8c-1-3 2-4 4-1l3 4"/></g>
            <path d="M21 2q5 1 7 6M23 6l2 2M3 24q2 4 6 5"/>
          </svg>
          {{ busy ? '信号发送中…' : cooldown ? cooldown + ' 秒后可再挥手' : '向' + body.short + '挥手' }}
        </button>
        <p class="total">{{ global === null ? '本机已挥手' : '全网已挥手' }}
          <strong :key="(global === null ? 'local-' : 'network-') + (global ?? diary.total)">{{ (global ?? diary.total).toLocaleString('zh-CN') }}</strong> 次
        </p>
        <p class="feedback" role="status" aria-atomic="true">{{ feedback }}</p>
        <p v-if="!persistent">本机存储不可用，记录仅本次页面有效</p>
        <button v-if="observing" class="accent" :disabled="!!recorded" @click="record(observing,place.name,body)">
          {{ recorded ? '已记入过境日记 ✓' : active ? '记下这次过境' : '记下当前低空过境' }}
        </button>
      </div>
    </div>
    <PassList :items="sorted" :now :selected="body.id" @select="select"/>
    <OrbitMap :station :orbit :place :now :code="body.code"/>
    <footer>
      <h2>观测指南</h2>
      <p>选择城市或使用定位。天幕按观测地的方位与仰角绘制，弧线高度会按本次过境缩放。过境前亮点循环预演，过境时按真实时间移动。左右拖动查看方位，点击角度回正。</p>
      <p>开启罗盘后，竖屏握持，屏幕朝上，让手机顶端随箭头指向目标。也可按文字方向寻找匀速移动的亮点。仰角 0° 为地平线，90° 是头顶。世界轨道图可拖动、双指缩放。</p>
      <p v-if="pass && body.id === 25544">国际空间站最高点预计亮度为 {{ pass.light }}。星等越小越亮，「昼」表示太阳在地平线上方。</p>
      <p>白天、地影、低仰角和云层都可能影响观测。所有目标共用全网挥手总数，日记按目标保存在本机。</p>
      <small>ISS WAVE　/　{{ body.code }}　·　NORAD {{ body.id }}</small>
    </footer>
  </main>
  <LocationFlight :place/>
  <WaveSignal ref="signal"/>
</template>
