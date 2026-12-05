<script setup lang="ts">
import { computed } from 'vue'
import { configs, useSlideContext } from '@slidev/client'

interface AgendaItem {
  icon: string
  text: string
}

const { $nav } = useSlideContext()

const layoutsWithoutFooter = ['cover', 'full', 'end']

const agenda = computed(() => (configs as { agenda?: AgendaItem[] }).agenda ?? [])

const visible = computed(() =>
  !layoutsWithoutFooter.includes($nav.value.currentLayout)
  && $nav.value.currentFrontmatter?.footer !== false,
)

const chapter = computed(() => {
  const seen = $nav.value.slides.slice(0, $nav.value.currentSlideNo)
  const start = seen.findLast(route => typeof route.meta?.slide?.frontmatter?.chapter === 'number')
  const index = start?.meta?.slide?.frontmatter?.chapter as number | undefined
  return index ? agenda.value[index - 1] : undefined
})

const page = computed(() => $nav.value.currentSlideNo)
const total = computed(() => $nav.value.slides.length)
</script>

<template>
  <footer v-if="visible" class="deck-footer">
    <span class="chapter">
      <template v-if="chapter">{{ chapter.icon }} {{ chapter.text }}</template>
    </span>
    <span class="page">{{ page }}<span class="total"> / {{ total }}</span></span>
  </footer>
</template>

<style scoped>
.deck-footer {
  position: absolute;
  left: 1.5rem;
  right: 1.5rem;
  bottom: 1rem;
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  font-family: 'Nunito Sans Variable', sans-serif;
  font-size: 0.8rem;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--ale-fg-dim);
  opacity: 0.7;
  pointer-events: none;
  z-index: 10;
}

.page {
  font-variant-numeric: tabular-nums;
  letter-spacing: 0.04em;
}

.total {
  opacity: 0.6;
}
</style>
