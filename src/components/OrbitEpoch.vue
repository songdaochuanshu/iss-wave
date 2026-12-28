<script setup lang="ts">
import { computed } from 'vue'
import { epochWarning, type Orbit } from '../lib/ephemeris'

const props = defineProps<{ orbit: Orbit | null; now: number }>()
const warning = computed(() => props.orbit && epochWarning(props.orbit.epoch, props.now))
const date = computed(() => props.orbit ? new Date(props.orbit.epoch).toISOString() : '')
</script>

<template>
  <span class="epoch" :class="{ stale: warning }">
    <template v-if="orbit">
      <span>{{ orbit.source }}</span>
      <time :datetime="date">{{ date.slice(0,16).replace('T',' ') }} UTC</time>
      <strong v-if="warning">{{ warning }}</strong>
    </template>
    <strong v-else>星历不可用</strong>
  </span>
</template>

<style scoped>
.epoch { display:inline-flex; align-items:baseline; flex-wrap:wrap; gap:2px 10px; font-size:13px; color:#c0cfdf; font-variant-numeric:tabular-nums }
time { font-weight:600 }
.stale time,strong { color:#ffac70 }
strong { flex-basis:100% }
</style>
