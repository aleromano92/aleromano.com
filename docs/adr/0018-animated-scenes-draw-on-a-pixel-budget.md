# Animated scenes draw on a pixel budget

The home page Horizon and the 404 page are Scenes: canvases redrawn on every frame. Drawn at the
screen's native resolution, they were smooth at 1280 pixels wide and visibly slow in a large
window (2560×1440, worse at 2x), where each frame fills several times more pixels. The motion is
the point of these pages, so a Scene that stutters is worse than a slightly softer one.

## Decisions

- **Every canvas has a pixel budget.** Its backing store is scaled by
  `min(devicePixelRatio, 2, sqrt(budget / cssArea))`, so the work per frame stays roughly
  constant whatever the window size. The Horizon band gets 2.6 megapixels and its light beams
  0.9; the 404 Scene gets 1.6 ([ADR-0019](0019-the-404-black-hole-is-simulated-not-drawn.md)).
- **Whatever does not move is painted once, and not on a canvas as large as the page.** The
  Horizon's stars are a few dozen dots in an SVG. A full-size canvas that never changes still has to be composited
  on every frame: as a third canvas, the Horizon's stars cost a third of the frame rate at
  2560×1440 in software rendering (37 frames per second instead of 60).
- **The Horizon draws in a worker.** Its band is drawn once, but with dozens of blurred strokes
  on 2.6 megapixels. On the page's own thread, through the GPU, that one drawing stalled
  everything for about a quarter of a second on a fast laptop, compositor animations
  included: the headline's intro stuttered. Delaying the Scene until the intro was over
  avoided the stutter and made the horizon appear late instead. So the two canvases are handed
  to a worker (`transferControlToOffscreen`), the band is rastered on the CPU
  (`willReadFrequently`), and the beams animate on the worker's own frames. A CSS ring holds
  the place from the first paint and cross-fades into the Scene when its first frame is ready.
  The worker starts once the browser reports the portrait as painted (its largest paint, with
  a two-second limit), so on a small machine it does not take the CPU from the first paint.
- **A load guard sheds work.** Each Scene tracks a running average of its frame time. Above
  about 25 ms the Horizon drops a share of its particles and carries on, instead of slowing
  down. The 404 Scene gives up pixels instead (ADR-0019).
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
  Scene as it was then. Before the budget, the large window was the case reported as slow.
- Measured on the site in the same environment, with the Horizon in its worker: 61 frames per
  second at 1280×800 and 60 at 2560×1440, and the first and the largest paint arrive at the
  same time with the worker blocked (about 1.05 and 1.5 seconds there).
- A browser without workers or `OffscreenCanvas` keeps the CSS ring: a still horizon, no
  beams. The 404 Scene still draws on the page's own thread; it is alone on its page, and
  nothing else animates while it sets up.
- Code that runs in the worker cannot read the page: Tokens, sizes and the motion switches
  are read by the page (`scene.ts`) and sent as messages; the worker's logic (`painter.ts`)
  takes its clock and canvases as arguments and is unit-tested without a browser.
- The budgets are constants of each Scene, not Tokens: changing one is a performance decision
  and is measured at 2560×1440 before it ships.
