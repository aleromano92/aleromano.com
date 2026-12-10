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
  left: var(--sp-24);
  right: var(--sp-24);
  bottom: var(--sp-16);
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  font-family: var(--font-body);
  font-size: var(--fs-deck-1);
  font-weight: 600;
  letter-spacing: var(--track-label);
  text-transform: uppercase;
  color: var(--ink-2);
  opacity: 0.7;
  pointer-events: none;
  z-index: 1;
}

.page {
  font-variant-numeric: tabular-nums;
  letter-spacing: var(--track-caption);
}

.total {
  opacity: 0.6;
}
</style>
