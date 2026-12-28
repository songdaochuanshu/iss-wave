<script setup lang="ts">
import { ref, watch } from 'vue'
import type { Target } from '../lib/targets'
import WaveSignal from './WaveSignal.vue'

const props = defineProps<{
  body: Target
  busy: boolean
  cooldown: number
  feedback: string
  persistent: boolean
  global: number | null
  total: number
  destination?: () => DOMRect | undefined
}>()
const emit = defineEmits<{ wave: [] }>()
const signal = ref<InstanceType<typeof WaveSignal>>()
watch(() => props.body.id, () => signal.value?.stop())
function send(event: MouseEvent) {
  if (props.busy || props.cooldown) return
  emit('wave')
  signal.value?.send(event.currentTarget as HTMLElement, props.destination?.())
}
</script>

<template>
  <div class="actions">
    <button class="wave" :disabled="busy || cooldown > 0" :aria-busy="busy" @click="send">
      <svg viewBox="0 0 32 32" aria-hidden="true">
        <g transform="rotate(-24 16 16)"><path d="M8 17V8a2 2 0 0 1 4 0v6-9a2 2 0 0 1 4 0v9-8a2 2 0 0 1 4 0v9-6a2 2 0 0 1 4 0v11c0 11-13 12-17 4l-4-8c-1-3 2-4 4-1l3 4"/></g>
        <path d="M21 2q5 1 7 6M23 6l2 2M3 24q2 4 6 5"/>
      </svg>
      {{ busy ? '信号发送中…' : cooldown ? cooldown + ' 秒后可再挥手' : '向' + body.short + '挥手' }}
    </button>
    <p class="total">{{ global === null ? '本机已挥手' : '全网已挥手' }}
      <strong :key="(global === null ? 'local-' : 'network-') + (global ?? total)">{{ (global ?? total).toLocaleString('zh-CN') }}</strong> 次
    </p>
    <p class="feedback" role="status" aria-atomic="true">{{ feedback }}</p>
    <p v-if="!persistent">本机存储不可用，记录仅本次页面有效</p>
    <slot/>
    <WaveSignal ref="signal"/>
  </div>
</template>

<style scoped>
.actions { grid-area:wave; text-align:center; padding-top:8px }
.wave {
  width:100%; min-height:56px; color:#07151e; background:var(--orange);
  gap:12px; font-size:18px; font-weight:650; letter-spacing:.08em;
  clip-path:polygon(12px 0,100% 0,100% calc(100% - 12px),calc(100% - 12px) 100%,0 100%,0 12px);
}
.wave:focus-visible { box-shadow:inset 0 0 0 4px var(--night),inset 0 0 0 6px white }
.wave:not(:disabled):hover { background:#ffda9f }
.wave:disabled { background:#d8b587 }
.wave svg { width:28px; height:28px; transform-origin:bottom center }
.wave:disabled svg { animation:wave .4s ease-in-out 4 alternate }
.total { margin-top:7px; letter-spacing:.06em }
.total strong { display:inline-block; font:17px var(--mono); color:var(--ink); animation:count .45s }
.feedback { min-height:1.65em; font-size:13px; text-wrap:balance; color:#bfd2dc }
@keyframes wave { from { transform:rotate(-12deg) } to { transform:rotate(20deg) } }
@keyframes count { 45% { transform:translateY(-3px); color:var(--orange) } }
</style>
