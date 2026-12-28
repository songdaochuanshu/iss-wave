<script setup lang="ts">
import { ref } from 'vue'

defineProps<{
  diary: { total: number; entries: { target?: string; time: number; place: string; peak: number; waves: number }[] }
  persistent: boolean
}>()
const dialog = ref<HTMLDialogElement>()
</script>

<template>
  <button class="diary" @click="dialog?.showModal()">
    <svg viewBox="0 0 24 24"><rect x="5" y="3" width="15" height="18" rx="2"/><path d="M9 3v18M3 8h4M3 16h4m6-7h3"/></svg>日记
  </button>
  <dialog ref="dialog" aria-label="过境日记">
    <header><h2>过境日记</h2><button aria-label="关闭" @click="dialog?.close()">×</button></header>
    <p>{{ persistent ? '仅保存在这台设备' : '存储不可用，仅本次页面有效' }}</p>
    <h3>记录 {{ diary.entries.length }} 次过境 · 共挥手 {{ diary.total }} 次</h3>
    <p v-if="!diary.entries.length">过境时挥手或点「记下这次过境」，就能在这里回看。其他时间挥手只计入总数。</p>
    <article v-for="entry in diary.entries" :key="entry.time + entry.place + entry.target">
      <strong>{{ entry.target ?? '国际空间站' }} · {{ entry.place }} · 最高 {{ entry.peak }}° · 挥手 {{ entry.waves }} 次</strong>
      <p>{{ new Date(entry.time).toLocaleString('zh-CN') }}</p>
    </article>
  </dialog>
</template>
