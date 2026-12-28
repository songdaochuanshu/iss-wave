<script setup lang="ts">
import { targets } from '../lib/targets'
import CraftIcon from './CraftIcon.vue'

defineProps<{ selected: number }>()
defineEmits<{ select: [id: number] }>()
</script>

<template>
  <nav aria-label="切换观测目标">
    <button v-for="item in targets" :key="item.id" :aria-pressed="item.id === selected"
      :style="{ '--target': item.accent }" :aria-label="item.name" @click="$emit('select',item.id)">
      <CraftIcon :code="item.code"/>{{ item.short }}
    </button>
  </nav>
</template>

<style scoped>
nav { grid-area:targets; display:flex; justify-content:space-evenly; gap:1rem }
button { position:relative; color:#bbcbd2; transition:color .25s; min-height:50px }
button:hover,button[aria-pressed=true] { color:var(--target) }
button::after {
  position:absolute; content:''; inset:auto 0 -1px; height:2px;
  background:currentColor; transform:scaleX(0); transition:transform .35s;
}
button[aria-pressed=true]::after { transform:scaleX(1) }
button[aria-pressed=true] .craft { transform:translateY(-2px) rotate(8deg) }
.craft { transition:transform .5s cubic-bezier(.2,.9,.3,1.6) }
@media (min-width:940px) {
  nav { align-self:stretch; justify-content:center; gap:clamp(24px,3vw,56px) }
  button { gap:10px; font-size:16px }
}
</style>
