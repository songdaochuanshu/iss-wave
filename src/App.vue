<script setup lang="ts">
import { computed, ref } from 'vue'
import Countdown from './components/Countdown.vue'
import Diary from './components/Diary.vue'
import Horizon from './components/Horizon.vue'
import LocationFlight from './components/LocationFlight.vue'
import OrbitEpoch from './components/OrbitEpoch.vue'
import OrbitMap from './components/OrbitMap.vue'
import PassChart from './components/PassChart.vue'
import PassList from './components/PassList.vue'
import PlacePicker from './components/PlacePicker.vue'
import SkyDome from './components/SkyDome.vue'
import SkyGuide from './components/SkyGuide.vue'
import TargetNav from './components/TargetNav.vue'
import WaveControl from './components/WaveControl.vue'
import { useMotion } from './composables/useMotion'
import { useOrbit } from './composables/useOrbit'
import { useWaves } from './composables/useWaves'
import { samplePath } from './sky/path'
import { findEntry } from './lib/diary'

const { now, pass, observing, active, place, station, selected, chosen, sorted, target } = useOrbit()
const { global, feedback, busy, cooldown, diary, persistent, record, wave } = useWaves()
const body = computed(() => selected.value.body)
const orbit = computed(() => selected.value.orbit)
// Share the same samples between the fixed-scale chart and the zoomed dome.
// Neither the one-second clock nor a change of selection invalidates them.
const tracks = computed(() => sorted.value.map(item => ({
  body: item.body, path: samplePath(item, place.value),
})))
const path = computed(() => tracks.value.find(track => track.body.id === body.value.id)?.path ?? null)
const recorded = computed(() => observing.value &&
  !!findEntry(diary.value, observing.value, place.value.name, body.value))
const heading = ref<number>()
const dome = ref<InstanceType<typeof SkyDome>>()
const horizon = ref<InstanceType<typeof Horizon>>()
const reduced = useMotion()

function select(id: number) {
  chosen.value = id
  window.scrollTo({ top:0, behavior:reduced.value ? 'instant' : 'smooth' })
}
</script>

<template>
  <main :style="{ '--target': body.accent }">
    <div class="hero">
      <Horizon ref="horizon"/>
      <header class="nav wrap">
        <h1>
          <svg viewBox="0 0 48 48" aria-hidden="true">
            <circle cx="24" cy="24" r="16"/>
            <path d="M10 16C-16 53 56 22 44 10Q41 7 34 10M17 25l7-2 2-8 2 8 7 2-7 2-2 7-2-7Z"/>
          </svg>
          对空间站挥手
        </h1>
        <TargetNav :selected="body.id" @select="chosen=$event"/>
        <PlacePicker v-model="place"/>
        <Diary :diary :persistent/>
      </header>
      <div class="view wrap">
        <Countdown :key="body.id" :now :item="selected" :active v-slot="{ finalMinute }">
          <PassChart :tracks :selected="body.id" :active :final-minute="finalMinute"
            :sight="active || finalMinute ? target : pass?.peak"/>
        </Countdown>
        <SkyDome ref="dome" :item="selected" :path :place :heading :now
          @pan="horizon?.pan($event)"/>
      </div>
    </div>
    <div class="controls wrap">
      <SkyGuide v-model:heading="heading" :active :target/>
      <div class="data">
        <strong>{{ body.code }} 星历</strong>
        <OrbitEpoch :orbit :now/>
      </div>
      <WaveControl :body :busy :cooldown :feedback :persistent :global :total="diary.total"
        :destination="dome?.marker" @wave="wave(observing,place.name,body)">
        <button v-if="observing" class="accent" :disabled="!!recorded" @click="record(observing,place.name,body)">
          {{ recorded ? '已记入过境日记 ✓' : active ? '记下这次过境' : '记下当前低空过境' }}
        </button>
      </WaveControl>
    </div>
    <div class="atlas wrap">
      <PassList :items="sorted" :now :selected="body.id" @select="select"/>
      <OrbitMap :station :orbit :place :now :code="body.code" :accent="body.accent"/>
    </div>
    <footer class="wrap">
      <h2>观测指南</h2>
      <p>选择城市或使用定位。圆图叠加各目标的下一次推荐过境。北朝上，外圈是地平线，向内每圈升高 30°，中心是头顶。空心圆是升起点。亮点平时标出最高点，最后一分钟移到升起点，过境时跟随目标。</p>
      <p>左右拖动天幕查看方位，点击角度回正。弧线按本次过境的方位与仰角缩放，亮点在过境前循环预演，过境时按真实时间移动。背景星野仅作装饰。</p>
      <p>罗盘关闭时，指针以北为上。开启后请竖屏握持，屏幕朝上，按箭头转动或抬低手机顶端。也可按文字方向寻找匀速移动的亮点。仰角 0° 为地平线，90° 是头顶。世界轨道图可拖动、双指缩放。</p>
      <p v-if="pass && body.id === 25544">国际空间站最高点预计亮度为 {{ pass.light }}。星等越小越亮，「昼」表示太阳在地平线上方。</p>
      <p>白天、地影、低仰角和云层都可能影响观测。所有目标共用全网挥手总数，日记按目标保存在本机。</p>
      <small>ISS WAVE　/　{{ body.code }}　·　NORAD {{ body.id }}</small>
    </footer>
  </main>
  <LocationFlight :place/>
</template>
