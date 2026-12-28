<script setup lang="ts">
import { ref } from 'vue'
import { cities, type Place } from '../lib/places'

const place = defineModel<Place>({ required: true })
const dialog = ref<HTMLDialogElement>()
const waiting = ref(false)
const message = ref('')
let request = 0

function choose(city: Place) {
  cancel()
  place.value = city
  message.value = ''
  dialog.value?.close()
}
function cancel() {
  request++
  waiting.value = false
}
function locate() {
  const id = ++request
  message.value = ''
  waiting.value = true
  function fail(error?: GeolocationPositionError) {
    if (request !== id) return
    waiting.value = false
    message.value = error?.code === 1
      ? '定位权限已拒绝，仍使用' + place.value.name + '。请在下方手动选择城市。'
      : '暂时无法定位，仍使用' + place.value.name + '。请在下方手动选择城市。'
  }
  try {
    if (!navigator.geolocation) return fail()
    navigator.geolocation.getCurrentPosition(({ coords }) => {
      if (!dialog.value?.open || request !== id) return
      if (!Number.isFinite(coords.latitude) || !Number.isFinite(coords.longitude)) return fail()
      choose({ name: '我的位置', lat: coords.latitude, lon: coords.longitude })
    }, fail, { timeout: 10000, maximumAge: 120000 })
  } catch { fail() }
}
</script>

<template>
  <button class="location" @click="dialog?.showModal()" :aria-label="'选择观测地点，当前' + place.name">
    <svg viewBox="0 0 24 24"><path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>
    {{ place.name }}
    <svg viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></svg>
  </button>
  <dialog ref="dialog" @close="cancel" aria-label="观测地点">
    <header><h2>观测地点</h2><button aria-label="关闭" @click="dialog?.close()">×</button></header>
    <p>坐标只在此设备上计算，不会上传。时间按设备时区显示。</p>
    <button class="primary" :disabled="waiting" @click="locate">{{ waiting ? '正在定位…' : '使用当前位置' }}</button>
    <p role="status">{{ message }}</p>
    <h3>手动选择城市</h3>
    <div class="cities">
      <button v-for="city in cities" :key="city.name" :aria-pressed="place.name === city.name" @click="choose(city)">{{ city.name }}</button>
    </div>
  </dialog>
</template>
