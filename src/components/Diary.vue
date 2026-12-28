<script setup lang="ts">
import { computed, ref } from 'vue'
import { targetId, targetName, type Diary } from '../lib/diary'
import { targets } from '../lib/targets'

const props = defineProps<{ diary: Diary; persistent: boolean }>()
const filter = ref(0)
const entries = computed(() => props.diary.entries.filter(e => !filter.value || targetId(e) === filter.value))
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
    <label v-if="diary.entries.length">按目标查看　
      <select v-model="filter">
        <option :value="0">全部目标</option>
        <option v-for="item in targets" :key="item.id" :value="item.id">{{ item.name }}</option>
      </select>
    </label>
    <p v-if="diary.entries.length && !entries.length">此目标暂无记录</p>
    <article v-for="entry in entries" :key="entry.time + entry.place + targetName(entry)">
      <strong>{{ targetName(entry) }} · {{ entry.place }} · 最高 {{ entry.peak }}° · 挥手 {{ entry.waves }} 次</strong>
      <p>{{ new Date(entry.time).toLocaleString('zh-CN') }}</p>
    </article>
  </dialog>
</template>

<style scoped>
label { display:block; margin-bottom:18px }
select { padding:7px 12px; background:#13243a; color:inherit; border:1px solid var(--line); border-radius:6px; font:inherit }
</style>
