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
  margin: var(--sp-40) auto 0;
  display: flex;
  flex-direction: column;
  gap: var(--sp-18);
  max-width: var(--deck-measure);
}

.agenda li {
  display: grid;
  grid-template-columns: var(--sp-48) 1fr auto;
  align-items: center;
  gap: var(--sp-20);
  padding: var(--sp-14) var(--sp-24);
  border-radius: var(--r-lg);
  border: var(--bw-2) solid transparent;
  font-size: var(--fs-deck-6);
  filter: blur(var(--sp-6));
  opacity: 0.35;
  transform: scale(0.96);
  transition: filter var(--dur-theme) var(--ease), opacity var(--dur-theme) var(--ease),
    transform var(--dur-theme) var(--ease), border-color var(--dur-theme) var(--ease),
    background-color var(--dur-theme) var(--ease);
  transition-delay: var(--dur);
}

.agenda.dense {
  margin-top: var(--sp-24);
  gap: var(--sp-12);
  max-width: var(--deck-measure-dense);
}

.agenda.dense li {
  padding: var(--sp-8) var(--sp-20);
  font-size: var(--fs-deck-4);
}

.agenda.dense .number {
  width: var(--sp-40);
  height: var(--sp-40);
}

.agenda li.focused {
  filter: none;
  opacity: 1;
  transform: scale(1.04);
  border-color: var(--accent);
  background-color: var(--surface);
}

.number {
  display: grid;
  place-items: center;
  width: var(--sp-48);
  height: var(--sp-48);
  border-radius: var(--r-pill);
  background: var(--ink);
  color: var(--bg);
  font-weight: 800;
}

.text {
  font-weight: 600;
  text-align: left;
}

.icon {
  font-size: var(--fs-deck-9);
}
</style>
