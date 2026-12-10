<script setup lang="ts">
import { useEventListener } from '@vueuse/core'
import { computed } from 'vue'
import { configs, useDrawings, useNav } from '@slidev/client'
import {
  fullscreen,
  isInputting,
  showGotoDialog,
  showInfoDialog,
  showOverview,
  showRecordingDialog,
} from '@slidev/client/state/storage.ts'
import { pageBefore } from '../src/scripts/back-link'
import { postUrlOfDeck } from '../src/utils/deck-url'

const LABELS = { en: 'Back to the post', it: 'Torna al post' }

const post = postUrlOfDeck(import.meta.env.BASE_URL)
const label = LABELS[(configs as { language?: 'en' | 'it' }).language ?? 'en']
const { isPlaying, isEmbedded } = useNav()
const { drawingEnabled } = useDrawings()

const shown = computed(() => post !== null && isPlaying.value && !isEmbedded.value && !fullscreen.isFullscreen.value)
const busy = computed(
  () =>
    showOverview.value
    || showGotoDialog.value
    || showInfoDialog.value
    || showRecordingDialog.value
    || isInputting.value
    || drawingEnabled.value,
)

function cameFromPost(): boolean {
  return pageBefore(window.navigation, location.href) === post
}

function leave(click?: MouseEvent) {
  if (cameFromPost()) {
    click?.preventDefault()
    history.back()
  }
  else if (!click && post) {
    location.assign(post)
  }
}

useEventListener(
  window,
  'keydown',
  (event: KeyboardEvent) => {
    if (event.key === 'Escape' && !event.repeat && shown.value && !busy.value)
      leave()
  },
  { capture: true },
)
</script>

<template>
  <Teleport to="body">
    <a
      v-if="shown && post"
      class="deck-exit"
      :href="post"
      :aria-label="label"
      :title="`${label} (Esc)`"
      @click.exact="leave"
    >
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
    </a>
  </Teleport>
</template>

<style scoped>
.deck-exit {
  position: fixed;
  top: var(--sp-16);
  right: var(--sp-16);
  z-index: var(--z-header);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: var(--tap);
  height: var(--tap);
  border: var(--bw-1) solid var(--line);
  border-radius: var(--r-pill);
  background: color-mix(in oklch, var(--bg) var(--glass), transparent);
  color: var(--ink-2);
  transition:
    color var(--dur) var(--ease),
    border-color var(--dur) var(--ease);
}

.deck-exit:hover {
  border-color: var(--line-strong);
  color: var(--ink);
}

.deck-exit:focus-visible {
  outline: var(--bw-3) solid var(--accent);
  outline-offset: var(--bw-3);
}

.deck-exit svg {
  width: 1.25rem;
  height: 1.25rem;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.8;
  stroke-linecap: round;
}

@media print {
  .deck-exit {
    display: none;
  }
}
</style>
