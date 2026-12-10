import { defineAppSetup } from '@slidev/types'

export default defineAppSetup(() => {
  document.documentElement.dataset.theme = 'dark'
})
