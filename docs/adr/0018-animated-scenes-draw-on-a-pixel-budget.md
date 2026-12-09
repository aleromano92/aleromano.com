# Animated scenes draw on a pixel budget

The home page Horizon and the 404 page are Scenes: canvases redrawn on every frame. Drawn at the
screen's native resolution, they were smooth at 1280 pixels wide and visibly slow in a large
window (2560×1440, worse at 2x), where each frame fills several times more pixels. The motion is
the point of these pages, so a Scene that stutters is worse than a slightly softer one.

## Decisions

- **Every canvas has a pixel budget.** Its backing store is scaled by
  `min(devicePixelRatio, 2, sqrt(budget / cssArea))`, so the work per frame stays roughly
  constant whatever the window size. The Horizon band gets 2.6 megapixels, its light beams 0.9
  and the star layer 1.5; the 404 sky and flow get 0.7 each and its far star sheet 1.6.
- **Whatever does not move is painted once.** Star fields are rendered to an image and set as a
  CSS background, so they cost nothing per frame.
- **A load guard sheds work.** Each Scene tracks a running average of its frame time. Above
  about 25 ms it drops a share of its particles and carries on, instead of slowing down.
- **A Scene only runs when it can be seen and motion is wanted.** It stops when the tab is
  hidden, when it is scrolled out of view, under `prefers-reduced-motion: reduce` and when the
  visitor pauses motion. In the last two cases it shows a still frame.
- **Scene code is tested TypeScript.** The logic lives in `.ts` modules, so the complexity gate
  measures it and the geometry is unit-tested; `.astro` files only mount it.

## Consequences

- On very large or high-density screens the band is rendered below native resolution. It is a
  soft glow, so the loss is hard to see; text and the portrait are DOM and stay sharp.
- Measured on the prototype in headless Chromium with software rendering on two cores: 61
  frames per second at 1280×800 and 59 at 2560×1440 for the Horizon, 56 and 53 for the 404
  Scene. Before the budget, the large window was the case reported as slow.
- The budgets are constants of each Scene, not Tokens: changing one is a performance decision
  and is measured at 2560×1440 before it ships.
