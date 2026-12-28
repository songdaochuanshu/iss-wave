import { ref, onUnmounted } from 'vue'

export function useMotion() {
  const media = window.matchMedia('(prefers-reduced-motion: reduce)')
  const reduced = ref(media.matches)
  const update = () => { reduced.value = media.matches }
  media.addEventListener?.('change', update)
  onUnmounted(() => media.removeEventListener?.('change', update))
  return reduced
}
