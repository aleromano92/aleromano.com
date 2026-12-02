<script setup lang="ts">
import { computed } from 'vue'
import { configs, useSlideContext } from '@slidev/client'

interface AgendaItem {
  icon: string
  text: string
}

const props = defineProps<{ active?: number, reveal?: boolean }>()
const { $clicks, $nav, $page, $renderContext } = useSlideContext()

const items = computed(() => (configs as { agenda?: AgendaItem[] }).agenda ?? [])

const liveContexts = ['slide', 'presenter']

const hasArrived = computed(() =>
  !liveContexts.includes($renderContext.value) || $nav.value.currentPage === $page.value,
)

function isFocused(index: number) {
  if (props.reveal)
    return $clicks.value > index
  return hasArrived.value && props.active === index + 1
}
</script>

<template>
  <ol class="agenda" :class="{ dense: items.length > 3 }">
    <li
      v-for="(item, index) in items"
      :key="item.text"
      :class="{ focused: isFocused(index) }"
    >
      <span class="number">{{ index + 1 }}</span>
      <span class="text">{{ item.text }}</span>
      <span class="icon">{{ item.icon }}</span>
    </li>
  </ol>
</template>

<style scoped>
.agenda {
  list-style: none;
  padding: 0;
  margin: 2.5rem auto 0;
  display: flex;
  flex-direction: column;
  gap: 1.1rem;
  max-width: 46rem;
}

.agenda li {
  display: grid;
  grid-template-columns: 3rem 1fr auto;
  align-items: center;
  gap: 1.25rem;
  padding: 0.9rem 1.5rem;
  border-radius: 1rem;
  border: 2px solid transparent;
  font-size: 1.6rem;
  filter: blur(6px);
  opacity: 0.35;
  transform: scale(0.96);
  transition: filter 700ms ease, opacity 700ms ease, transform 700ms ease,
    border-color 700ms ease, background-color 700ms ease;
  transition-delay: 250ms;
}

.agenda.dense {
  margin-top: 1.5rem;
  gap: 0.7rem;
  max-width: 34rem;
}

.agenda.dense li {
  padding: 0.55rem 1.25rem;
  font-size: 1.35rem;
}

.agenda.dense .number {
  width: 2.4rem;
  height: 2.4rem;
}

.agenda li.focused {
  filter: none;
  opacity: 1;
  transform: scale(1.04);
  border-color: var(--ale-accent);
  background-color: var(--ale-surface);
}

.number {
  display: grid;
  place-items: center;
  width: 3rem;
  height: 3rem;
  border-radius: 999px;
  background: var(--ale-fg);
  color: var(--ale-bg);
  font-weight: 800;
}

.text {
  font-weight: 600;
  text-align: left;
}

.icon {
  font-size: 2rem;
}
</style>
