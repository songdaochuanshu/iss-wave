<script setup lang="ts">
defineProps<{ code: string }>()
</script>

<template>
  <svg class="craft" viewBox="0 0 44 36" aria-hidden="true">
    <g transform="rotate(-24 22 18)" stroke-width="1.4">
      <template v-if="code === 'ISS'">
        <path d="M4 17h36M4 19h36M19 12h6M17 23h10M22 4v6m0 16v6"/>
        <path d="M4 7h9v22H4zM31 7h9v22h-9zM20 10h4v16h-4zM8.5 7v22m27-22v22"/>
      </template>
      <template v-else-if="code === 'CSS'">
        <path d="M3 13h13v6H3zM28 13h13v6H28zM16 14h12v4H16zM20 18v9h4v-9M22 10v4m0 13v4M8 13v6m28-6v6"/>
        <path d="M4 23h10v4H4zM30 23h10v4H30zM14 25h6m4 0h6"/>
      </template>
      <template v-else>
        <path d="M18 9h8v13h-8zM16 22h12v7H16zM18 9l-3-5h9l2 5M18 13h8M18 27h8M20 29v2h4v-2"/>
        <path d="M4 14h10v7H4zM30 14h10v7H30zM14 17h4m8 0h4M9 14v7m26-7v7"/>
      </template>
    </g>
  </svg>
</template>
