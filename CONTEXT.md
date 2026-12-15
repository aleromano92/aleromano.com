# aleromano.com

Personal website and blog of Alessandro Romano: bilingual (EN/IT) content, a contact
form that exists to win consultancy/mentoring leads, and self-hosted infrastructure
with a strict no-third-party-services stance.

## Language

### Contact

**Lead**:
A genuine human submission through the contact form — the asset the form exists to capture.
_Avoid_: message, inquiry, request

**Noise**:
A non-human or junk submission that reaches the inbox. Deletable in one keystroke; never worth losing a Lead to prevent.
_Avoid_: spam (too broad — email spam is a different problem)

**Contact Reason**:
The sender's declared purpose, chosen from a fixed list (consultancy, mentoring, job, blogpost, general, problems). Drives form behaviour and email subject.
_Avoid_: category, topic

**Form Token**:
A time-stamped, site-issued proof that the sender obtained it from this site and waited a human-plausible interval before submitting. Replayable within its validity window; expires on deploy.
_Avoid_: CSRF token, captcha, nonce (implies single-use)

**Honeypot**:
A decoy field that honest clients always send empty. Part of the API contract: missing or filled means the sender is not the honest client.
_Avoid_: trap field, hidden field

**Tripwire Rejection**:
Refusing a submission that failed a bot check, with a deliberately generic error that teaches the sender nothing.
_Avoid_: validation error (that's for Human Mistakes)

**Human Mistake**:
A submission flaw a genuine person can fix (e.g. a typo'd email address). Gets precise, bilingual, actionable feedback — the opposite register from a Tripwire Rejection.

### Weekly Picks

**Weekly Picks**:
The public, weekly reading list at `/picks`: the articles Alessandro thinks engineering leaders should read, each one read by him before it is published.
_Avoid_: newsletter, digest (that's the private PR text), roundup

**Issue**:
One week of Weekly Picks, covering Tuesday to Monday and named after the Monday's ISO week (`2026-w49`). Numbered in publication order.
_Avoid_: edition, post

**Pick**:
One article in an Issue, with its source, optional aggregator credit ("via"), paywall flag and Alessandro's comment, in English and in Italian.
_Avoid_: link, item, entry

**Tier**:
Where a Pick sits in an Issue: Must read (up to 5), Nice to read (up to 5) or Bonus (at most 1). Caps, not quotas.
_Avoid_: section, category

**Candidate**:
An article the collector found in the week, before selection. Every Pick must be a Candidate.
_Avoid_: pick (until it is selected)

**Subscription**:
A newsletter Alessandro follows. Must read and Nice to read Picks come only from Subscriptions.

**Bonus Pool**:
Sources outside the Subscriptions (Anthropic, Dario Amodei, Simon Willison, Martin Fowler, Lenny's Newsletter, Hacker News). The Bonus comes only from here.

**Draft**:
The Issue as the agent first wrote it, kept so the next run can learn from how Alessandro edited it.

**Polish**:
The pass after Alessandro's review that fixes the typos in his Italian comments, writes their English, carries out his `CLAUDE` instructions and adds what his `why` notes teach to `TASTE.md`, pushed as its own commit on the review PR.
_Avoid_: translation pass, rewrite

**Keep / Why**:
The review fields on every Pick of a Draft: `keep: false` drops the Pick from the page while it stays in the file, and `why` says why he kept or dropped it. Neither is published; both teach the next run.
_Avoid_: delete, feedback

**Digest**:
The private, Italian PR description that explains each Candidate the agent shortlisted, so Alessandro can decide what to keep.

### Design

**Token**:
A named visual value (a colour, a text style, a spacing step, a duration). Everything visible is built from Tokens; a raw value outside the Token file is a defect.
_Avoid_: variable, constant, theme value

**Primitive**:
A small interface element that looks and behaves the same everywhere it appears: Button, Link, Chip, Card, Field, Dialog.
_Avoid_: widget, atom, base component

**Theme**:
One complete set of Token values. There are two, light and dark, and the visitor's choice overrides the system preference.
_Avoid_: mode, skin

**Stage**:
A part of a page that is dark in both Themes: the footer band, the 404 page, the hero in the dark Theme. Inside it, the same Tokens take their dark-on-gold values.
_Avoid_: dark section, inverted block

**Scene**:
An animation drawn on a canvas that carries a page's identity. There are two: the Horizon and the 404 Scene, a simulated black hole that pulls the page in.
_Avoid_: animation, background, effect

**Horizon**:
The home page Scene: a bowl-shaped band of light, the edge of a black hole seen from close by, on which the portrait stands.
_Avoid_: hero background, ring, arc

**Mark**:
The logo: the black hole Gargantua, tilted to the left, with light bending over and under the sphere.
_Avoid_: icon, planet, Saturn

**Wordmark**:
"Alessandro Romano" set in the display italic, drawn as outlines so it needs no font. It sits next to the Mark in the header.
_Avoid_: site title, brand text

**Eyebrow**:
The small uppercase line above a page title: a count, a date or a link back.
_Avoid_: kicker (that is the hero's line), breadcrumb

**Reference**:
The frozen prototype the design was approved on. Implementation is compared against it.
_Avoid_: mockup, prototype (once approved)

**Showcase**:
The page that shows every Primitive in every variant and state, once on the page and once on the Stage.
_Avoid_: style guide, storybook, kitchen sink
