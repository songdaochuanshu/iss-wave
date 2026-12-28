<script setup lang="ts">
import { useMotion } from '../composables/useMotion'

const reduced = useMotion()
defineProps<{ digits: string }>()

// A fixed advance keeps the reticle still when several wheels turn together.
const figures: Record<string, string> = {
  0: 'M5 15Q5 5 15 5H23Q33 5 33 15V45Q33 55 23 55H15Q5 55 5 45Z M5 45L33 15',
  1: 'M8 15L19 5H21V55 M9 55H33',
  2: 'M5 16Q5 5 16 5H23Q33 5 33 15V19Q33 24 27 29L10 43Q5 47 5 52V55H33',
  3: 'M5 5H32V8L15 28H23Q33 28 33 38V45Q33 55 23 55H15Q5 55 5 45',
  4: 'M26 55V5H23L4 37V40H35',
  5: 'M32 5H6V28Q9 25 16 25H23Q33 25 33 35V45Q33 55 23 55H15Q5 55 5 45',
  6: 'M32 13Q31 5 22 5H16Q5 5 5 17V45Q5 55 15 55H23Q33 55 33 45V37Q33 27 23 27H15Q5 27 5 37',
  7: 'M4 5H33V9L12 55',
  8: 'M15 29Q6 29 6 20V14Q6 5 15 5H23Q32 5 32 14V20Q32 29 23 29H15Q5 29 5 39V45Q5 55 15 55H23Q33 55 33 45V39Q33 29 23 29',
  9: 'M6 47Q7 55 16 55H22Q33 55 33 43V15Q33 5 23 5H15Q5 5 5 15V23Q5 33 15 33H23Q33 33 33 23',
}
</script>

<template>
  <div class="timer" role="timer" :aria-label="digits">
    <template v-for="(digit,index) in digits" :key="index">
      <i v-if="digit === ':'" aria-hidden="true"/>
      <span v-else aria-hidden="true">
        <Transition name="turn" :css="!reduced">
          <svg :key="digit" viewBox="0 0 38 60"><path :d="figures[digit]"/></svg>
        </Transition>
      </span>
    </template>
  </div>
</template>

<style scoped>
.timer { display:flex; align-items:center; gap:1%; filter:drop-shadow(0 2px 5px #04121e66) }
span { flex:1; aspect-ratio:38/60; position:relative; overflow:hidden; perspective:160px }
svg { position:absolute; inset:0; fill:none; stroke:currentColor; stroke-width:3.4; stroke-linejoin:round }
i { width:6%; color:var(--target) }
i::before,i::after { content:''; display:block; width:32%; aspect-ratio:1; background:currentColor; margin:64% auto; transform:rotate(45deg) }
.turn-enter-active,.turn-leave-active { transition:transform .38s cubic-bezier(.3,.8,.32,1),opacity .3s }
.turn-enter-from { transform:translateY(-96%) rotateX(60deg); opacity:0 }
.turn-leave-to { transform:translateY(96%) rotateX(-60deg); opacity:0 }
</style>
