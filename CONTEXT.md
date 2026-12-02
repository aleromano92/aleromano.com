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
The pass after Alessandro's review that corrects the English of his comments and rewrites their Italian translation, pushed as its own commit on the review PR.
_Avoid_: translation pass, rewrite

**Digest**:
The private, Italian PR description that explains each Candidate the agent shortlisted, so Alessandro can decide what to keep.
