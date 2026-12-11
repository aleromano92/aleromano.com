# The 404 black hole is simulated, not drawn

The 404 Scene was an illustration: the Mark, streaks of light following its drawn streamlines,
a star field pushed aside by a formula, and page elements moved by CSS transforms along spirals
invented for the purpose. Alessandro judges space imagery against the real thing and asked for
it here: light bent around the hole, mirror images, and the page's own words pulled apart as
they fall in.

## Decisions

- **The picture is ray-traced, one light ray per pixel.** A fragment shader follows each ray
  backwards from the camera through the geometry of a non-rotating black hole (lengths in units
  of its mass: horizon 2, photon sphere 3, innermost stable orbit 6). The ray falls in, crosses
  the disc, or escapes to the sky. Nothing else is painted: the size of the shadow, the far
  side of the disc lifted over the top, its underside appearing below, the thin photon ring and
  the brighter side that turns towards the camera are all consequences of the rays.
- **The hole does not rotate.** A rotating hole is what astronomers expect, but its orbits are
  not flat and each pixel would need a far heavier integration. Around a non-rotating one every
  orbit lies in a plane, and one cheap equation (`x'' = -3h²x/r⁵`) gives exact light paths.
- **The disc is thin gas on circular orbits**, from the innermost stable orbit out to 21
  masses. Its brightness follows the standard thin-disc law, and each point is shifted by its
  orbital speed and by gravity (brightness goes with the cube of the shift). The colours come
  from the `--tone-*` Tokens, not from a temperature: the brand's gold and violet stay.
- **Stars are points, magnified by the lens.** Each pixel knows how much sky it covers (the
  derivative of its ray's direction), so a star gets brighter where the hole magnifies it and
  stretches into an arc near the Einstein ring. Their second images crowd around the shadow.
  The brightness is computed as a sum of squares on purpose: written with a subtraction, 32-bit
  GPU arithmetic produced a blinding pixel where the magnification is extreme.
- **The page falls as dust on real orbits.** Each word, Button and icon is redrawn into a
  texture and cut into a small mesh. Every corner of the mesh is a free particle that starts at
  rest and follows its own orbit, with just less swing than it would need to escape. The
  simulation runs in the time of a far observer, so a piece is drawn out, wound around the
  hole, reddened, and frozen and faded at the horizon. The stretching is the difference
  between neighbouring orbits; no stretch is animated.
- **Each piece is seen twice.** A table of 489 light rays, traced once, tells where a point in
  space appears to the camera: directly, and by the light that went round the far side of the
  hole. The second image is the mirror image that hugs the shadow.
- **The hole grows because the camera comes closer.** A hovering camera descends from 60 masses
  to about 5. The shadow grows exactly as it would for a hole gaining mass, the sky shifts to
  blue, and pieces already falling stay where physics puts them.
- **The page lies in the plane of the sky through the hole.** A piece seated in front of the
  hole would swing wide before falling, away from the centre of the screen. In that plane it
  spirals inwards. What already lies in front of the shadow sits on a small shell around it.
- **Two WebGL canvases.** The Scene keeps a pixel budget (1.6 megapixels, half on small or
  touch screens, never below 0.25). When frames keep arriving late (slower than about 45 a
  second over 24 frames) it gives up between a fifth and half of the budget, then waits to see
  the effect. Frames that the page's own script made late do not count, because fewer pixels
  would not help. The pieces are drawn on a second canvas fixed over the whole page, because
  they come from the header and the footer too.
- **Without a real GPU the page stands still.** If WebGL 2 is missing or would run in software,
  the Mark stays and nothing is pulled in. Reduced motion and the pause control show one
  ray-traced frame. The shader is compiled without blocking the page where the browser can
  (`KHR_parallel_shader_compile`), and the Mark holds the place until it is ready: the first
  compile of a ray tracer can take seconds on Windows.
- **The 404 script sits outside the client bundle budget.** It is about 39 KB (15 KB gzipped),
  three times what it was, and a ray tracer cannot be made much smaller. Only the 404 page
  loads it, as a deferred module script, so its weight costs no other page.
  `check-bundle-budget.mjs` lists it in `OUTSIDE_THE_BUDGET`: it still prints its size, but
  counts it neither against the per-chunk ceiling nor in the total.
- **The physics is tested TypeScript.** `spacetime.ts`, `light.ts`, `orbit.ts` and `debris.ts`
  hold it, and the shader takes its constants from them. The tests assert known results: a
  shadow of √27, a deflection of 4/b for a distant ray, a capture limit of 4 for a fall from
  far away, a redshift of 1 − √(2/r) for a radial plunge, and a piece first seen within one
  pixel of where it stood on the page.

## Consequences

- These parts are not physics, and are meant to stay visible as such in the code: the palette;
  the camera glare around bright areas; the exposure that eases as the disc fills the view; the
  speed of the clock (26 masses a second) and the 1.4 seconds over which a torn piece gathers
  speed; the brightness of a piece set to what it had on the page; pieces drawn over the disc
  even when they pass behind it; the lean and stretch of an element before it is torn off,
  which is still CSS.
- The frame rate cannot be measured where the checks run: headless Chromium renders in
  software, at about a frame a second. The Scene was verified there with a virtual clock, one
  frame at a time. On a real screen the budget guard is the protection, and the budget is
  still a number to revisit at 2560×1440 before raising it.
- The falling pieces cost about one microsecond per corner per frame on a 2013 laptop
  processor. At most 18 pieces fall at once, each with at most 700 corners, coarser on small
  screens.
- The texture for the page's text is 2048 pixels square at twice the page's size. A piece that
  does not fit simply vanishes when its turn comes.
- This replaces what [ADR-0018](0018-animated-scenes-draw-on-a-pixel-budget.md) says about the
  404 Scene: its three canvases and their budgets, its star sheet, and its particle guard.
- The Mark's streamline geometry (`src/scenes/gargantua.ts`) is gone with the streaks that
  followed it. The Mark itself is still the SVG.
