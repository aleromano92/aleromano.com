---
title: 3 Career Tips Nobody Talks About
description: A presentation based on my blog post about advancing your software engineering career
blogPostSlug: 3-career-tips
language: en
theme: default
info: |
  A presentation based on my blog post about advancing your software engineering career.
  https://aleromano.com/posts/3-career-tips
author: Alessandro Romano
colorSchema: dark
routerMode: hash
transition: slide-left
clickAnimation: up
favicon: /favicon.svg
titleTemplate: "%s · Alessandro Romano"
browserExporter: true
exportFilename: 3-career-tips
preloadImages: false
drawings:
  persist: false
fonts:
  sans: Nunito Sans Variable
  serif: Fraunces Variable
  mono: Fira Code Variable
  provider: none
agenda:
  - icon: 🏆
    text: Understand what your company rewards
  - icon: 💪
    text: '"I''m on it" mentality'
  - icon: 🤝
    text: Ask for feedback and give back
layout: cover
class: text-center
---

<div
  v-motion
  :initial="{ y: 40, opacity: 0 }"
  :enter="{ y: 0, opacity: 1, transition: { duration: 700 } }"
>

# 3 Career Tips<br><span class="gradient">Nobody Talks About</span>

</div>

<div
  v-motion
  :initial="{ opacity: 0 }"
  :enter="{ opacity: 1, transition: { delay: 500, duration: 700 } }"
>

### For Software Engineers

<p class="byline">Alessandro Romano · aleromano.com</p>

</div>

<style>
h1 {
  font-size: var(--fs-deck-12) !important;
  line-height: 1.1 !important;
  font-weight: 900 !important;
}
.gradient {
  background: linear-gradient(90deg, var(--ink), var(--accent) 50%, var(--ember));
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}
h3 {
  margin-top: var(--sp-24) !important;
  font-size: var(--fs-deck-7) !important;
  color: var(--ink-2) !important;
  font-weight: 600 !important;
}
.byline {
  margin-top: var(--sp-48);
  font-size: var(--fs-deck-2);
  color: var(--ink-2);
  letter-spacing: var(--track-caption);
}
</style>

<!--
Welcome! Today I'll share three career tips that most engineers never hear about. I hope you exit with a new perspective.
-->

---
layout: center
---

## The Wrong Approach ❌

> "I want to grow as an Individual Contributor, so I decided to <span v-mark="{ multiline: true, at: 1, type: 'strike-through', color: '#ef4444', strokeWidth: 3 }">study C++</span> to aim for a promotion"

<!--
You can replace C++ with whatever technology, framework or tool.
I have heard this sentence with my own ears more than 10 years ago. It was me.
-->

---

<div class="beside-portrait">

## Who Am I? 👋 from 🇮🇹

<p class="name">Alessandro Romano</p>

<v-clicks>

- Senior Engineering Manager at Mollie 💳
- 13+ years in software engineering 🚀
- Led teams from startups to scale-ups 📈
- Witnessed promotions across different company cultures 🌍

</v-clicks>

</div>

<img
  src="../public/alepro.png"
  alt="Alessandro Romano"
  class="portrait"
  v-motion
  :initial="{ x: 120, opacity: 0 }"
  :enter="{ x: 0, opacity: 1, transition: { delay: 150, duration: 800 } }"
/>

<style>
.slidev-layout ul {
  font-size: var(--fs-deck-5);
}
.name {
  font-size: var(--fs-deck-6);
  font-weight: 700;
  color: var(--accent);
  margin: calc(-1 * var(--sp-8)) 0 var(--sp-24);
}
.portrait {
  position: absolute;
  right: var(--sp-32);
  bottom: 0;
  height: 88%;
  filter: drop-shadow(0 0 var(--sp-40) var(--stage-glow));
}
</style>

<!--
I've seen what gets people promoted across different companies and cultures. Wether promotion was based on Manager's gut feeling or a formal process, people that got promoted shared some traits and exposed similar behviours.
-->

---
class: text-center
transition: fade-out
chapter: 1
---

# The 3 Tips 🎯

<Agenda :active="1" />

<!--
Here are the three tips that actually drive growth. Let's start with tip number one.
-->

---

## Companies Are Different

<div class="grid grid-cols-3 gap-6">
  <div v-click class="card">
    <div class="emoji">🚀</div>
    <div class="title">Google</div>
    <div class="caption">Launch new products</div>
  </div>
  <div v-click class="card">
    <div class="emoji">⚙️</div>
    <div class="title">Amazon</div>
    <div class="caption">Improve existing processes</div>
  </div>
  <div v-click class="card">
    <div class="emoji">💸</div>
    <div class="title">Some companies</div>
    <div class="caption">Just save cloud costs</div>
  </div>
</div>

<!--
Google rewards launching new products - hence the Google graveyard. Amazon focuses on efficiency. Others just want you to optimize their AWS bill.
-->

---

## Career Frameworks Are Just Starting Points

<ul>
  <li v-click="1">Often too generic</li>
  <li v-click="2">Words like <span v-mark="{ multiline: true, at: 2, type: 'circle', color: '#facc15', delay: 400 }">"complexity"</span> and <span v-mark="{ multiline: true, at: 2, type: 'circle', color: '#facc15', delay: 900 }">"high impact"</span></li>
  <li v-click="3">Ask your manager for <span v-mark="{ multiline: true, at: 3, type: 'underline', color: '#22c55e', strokeWidth: 3, delay: 400 }">concrete examples</span></li>
</ul>

<!--
Don't rely on the career framework document. Ask your manager to translate those vague principles into real examples.
-->

---

## Business Impact 📊

<div class="compare">
  <div v-click="1" class="bad"><span class="tag">❌</span><span v-mark="{ multiline: true, at: 2, type: 'strike-through', color: '#ef4444', strokeWidth: 3 }">"I improved performance"</span></div>
  <div v-click="2" class="good"><span class="tag">✅</span>"I reduced response times by <span v-mark="{ multiline: true, at: 2, type: 'underline', color: '#22c55e', strokeWidth: 3, delay: 500 }">40%</span>, saving <span v-mark="{ multiline: true, at: 2, type: 'underline', color: '#22c55e', strokeWidth: 3, delay: 900 }">€X per year</span>"</div>
  <div v-click="3" class="bad"><span class="tag">❌</span><span v-mark="{ multiline: true, at: 4, type: 'strike-through', color: '#ef4444', strokeWidth: 3 }">"I increased system resilience"</span></div>
  <div v-click="4" class="good"><span class="tag">✅</span>"Incidents decreased from <span v-mark="{ multiline: true, at: 4, type: 'underline', color: '#22c55e', strokeWidth: 3, delay: 500 }">4/month to 1/quarter</span>"</div>
</div>

<h3 v-click="5" class="text-center !mt-12 !text-4xl">
  <span v-mark="{ multiline: true, at: 5, type: 'highlight', color: '#facc1555', delay: 300 }">Quantify Everything 🔢</span>
</h3>

<!--
Business impact is universal. But you must quantify it. Numbers make your achievements concrete and memorable.
-->

---

## Business Impact 📊

<div class="compare">
  <div v-click="1" class="bad"><span class="tag">❌</span><span v-mark="{ multiline: true, at: 2, type: 'strike-through', color: '#ef4444', strokeWidth: 3 }">"I migrated RabbitMQ to Google PubSub"</span></div>
  <div v-click="2" class="good"><span class="tag">✅</span>"I migrated 1 RabbitMQ to PubSub in a week and <span v-mark="{ multiline: true, at: 2, type: 'underline', color: '#22c55e', strokeWidth: 3, delay: 500 }">the other 23 in 3 days</span> with <span v-mark="{ multiline: true, at: 2, type: 'underline', color: '#22c55e', strokeWidth: 3, delay: 900 }">0 downtime</span>"</div>
  <div v-click="3" class="bad"><span class="tag">❌</span><span v-mark="{ multiline: true, at: 4, type: 'strike-through', color: '#ef4444', strokeWidth: 3 }">"I introduced async messaging"</span></div>
  <div v-click="4" class="good"><span class="tag">✅</span>"I built an async messaging library that was first used in our team and then <span v-mark="{ multiline: true, at: 4, type: 'underline', color: '#22c55e', strokeWidth: 3, delay: 500 }">adopted company-wide</span>"</div>
</div>

<!--
Tech-for-tech project may not have an immediate business impact. But you can still quantify your contribution in terms of speed, adoption, and efficiency.
-->

---

## Glue Work Matters Too 🔗

<div class="cards-2x2">
  <div v-click class="card">
    <div class="emoji">🧑‍🏫</div>
    <div class="title">Mentorship</div>
  </div>
  <div v-click class="card">
    <div class="emoji">🚧➡️</div>
    <div class="title">Unblocking colleagues</div>
  </div>
  <div v-click class="card">
    <div class="emoji">🤝</div>
    <div class="title">Cross-team solutions</div>
  </div>
  <div v-click class="card">
    <div class="emoji">💬</div>
    <div class="title">Facilitating communication</div>
  </div>
</div>

<!--
Ask audience if they know about Glue work. It is essential but hard to measure. Make it visible.
-->

---

## Help Your Manager Succeed 🎯

<ul>
  <li v-click="1">Their objectives = your opportunities 🚪</li>
  <li v-click="2">Ask: "What are <span v-mark="{ multiline: true, at: 2, type: 'circle', color: '#facc15', delay: 500 }"><em>your</em></span> main goals this quarter?" ❓</li>
  <li v-click="3">Actively contribute to their targets 🏹</li>
  <li v-click="4">Build trust by making their job easier 🤝</li>
</ul>

<!--
Ask the audience: "have you ever asked your manager about how THEY are going to be evaluated?"
Your manager's success directly impacts yours. Understand their goals and actively help them achieve those goals.
You first expand your scope and act at next level, then you get promoted.
-->

---
class: text-center
transition: fade-out
chapter: 2
---

# The 3 Tips 🎯

<Agenda :active="2" />

<!--
Now let's dive into tip number two - the "I'm on it" mentality.
-->

---

## The Power of "I'm On It"

> Have you seen a senior engineer respond <span v-mark="{ multiline: true, at: 1, type: 'highlight', color: '#facc1555' }">"I'm on it"</span> to an incident?

<ul>
  <li v-click="2">Builds reputation for reliability</li>
  <li v-click="3">Demonstrates proactivity</li>
  <li v-click="4">Creates serenity and admiration</li>
  <li v-click="5">Makes people want to help you</li>
</ul>

<!--
When someone says "I'm on it" during an incident, everyone feels relief. That person becomes indispensable. The boundary with a Hero Culture is subtle, be aware.
-->

---

## Always Keep Your Promises 🤝

<v-clicks>

- When you can't deliver, communicate proactively 📢
- Transparency builds trust ✨
- Silence destroys it 🔇

</v-clicks>

<div v-click class="bubble">
  <div class="avatar">🧑‍💻</div>
  <div>
    <div class="who">You <span>· just now</span></div>
    <div>"This is complex, let me think and get back to you by Friday" ⏰</div>
  </div>
</div>

<style>
.bubble {
  display: flex;
  gap: var(--sp-16);
  align-items: flex-start;
  margin-top: var(--sp-40);
  max-width: var(--deck-measure);
  padding: var(--sp-16) var(--sp-20);
  border-radius: var(--r-lg);
  background: var(--surface);
  border: var(--bw-1) solid var(--line);
  font-size: var(--fs-deck-6);
  line-height: 1.4;
}
.avatar {
  font-size: var(--fs-deck-10);
  line-height: 1;
}
.who {
  font-weight: 700;
  font-size: var(--fs-deck-3);
  margin-bottom: var(--sp-4);
}
.who span {
  font-weight: 400;
  color: var(--ink-2);
}
</style>

<!--
Never let someone discover you're late by asking you. Communicate delays as soon as you know about them.
-->

---

## Make Your Work Visible 👀

<div class="cards-2x2">
  <div v-click class="card">
    <div class="emoji">📚</div>
    <div class="title">Documentation</div>
  </div>
  <div v-click class="card">
    <div class="emoji">📽️</div>
    <div class="title">Presentations</div>
  </div>
  <div v-click class="card">
    <div class="emoji">💬</div>
    <div class="title">Async communication</div>
  </div>
  <div v-click class="card">
    <div class="emoji">🗣️</div>
    <div class="title">1-on-1s</div>
  </div>
</div>

<!--
The best work is useless if nobody knows about it. Make your contributions visible through multiple channels.
Documentation - Decision records, post-mortems, brag journal
Presentations - Share project results in team meetings
Async communication - Update on progress regularly
1-on-1s - Don't assume your manager knows everything
-->

---
class: text-center
transition: fade-out
chapter: 3
---

# The 3 Tips 🎯

<Agenda :active="3" />

<!--
Finally, let's explore tip number three - asking for feedback and giving back.
-->

---

## Filter Feedback Wisely

<v-clicks>

- Ask people you respect 👥
- Who have achieved results you admire 🌟
- Don't limit yourself to engineers 🌈
- Thank them and explain your action plan 🙏

</v-clicks>

<!--
No feedback is created equal.
A PM teaching you storytelling is as valuable as a senior engineer suggesting JVM internals. Different perspectives reveal blind spots.
And remember, giving feedback requires investment from others.
-->

---

## Be a Mentor 🧑‍🏫

<v-clicks>

- Teaching solidifies your knowledge 🧠
- Builds your reputation 📈
- Creates valuable connections 🤝
- Think of your first mentor - be that for someone else 💭

</v-clicks>

<!--
Few things accelerate your growth like helping others grow. Think about who turned the corner for you in your career.
-->

---

## External Validation 🌟

<ul>
  <li v-click="1">Meetups and conferences 🎤</li>
  <li v-click="2">Open source contributions 🔓</li>
  <li v-click="3">Technical writing ✍️</li>
  <li v-click="4">Builds <span v-mark="{ multiline: true, at: 4, type: 'highlight', color: '#facc1555', delay: 400 }">internal credibility</span> 💎</li>
</ul>

<!--
External recognition gives you internal credibility and creates a portfolio of your skills.
Imagine getting to know about a new hire and after googling them, finding out they spoke at a major conference or contributed to a well-known open source project.
-->

---
class: text-center
clicks: 3
chapter: 0
---

# The 3 Tips 🎯

<Agenda reveal />

<!--
Understand the rules - Learn what your company actually rewards and quantify your business impact
"I'm on it" - Take responsibility and make work visible
Ask and give back - Build relationships through feedback and mentoring
-->

---
layout: center
class: text-center
---

## One Last Thing ☝️

<p class="beat">Learning new languages <strong>can</strong> be the right move...</p>

<p v-click="1" class="beat">But if you think it is the <span v-mark="{ multiline: true, at: 1, type: 'circle', color: '#facc15', delay: 400 }"><strong>only</strong></span> thing needed.</p>

<p v-click="2" class="punchline">It's not.</p>

<style>
.slidev-layout .beat {
  margin: var(--sp-24) 0;
}
.slidev-layout .punchline {
  margin-top: var(--sp-48);
  font-size: var(--fs-deck-12);
  font-weight: 900;
  color: var(--accent);
}
.slidev-layout .punchline.slidev-vclick-hidden {
  scale: 0.6;
}
</style>

<!--
Don't misunderstand me - technical skills matter. But they're just one piece of the puzzle, not the whole solution.
-->

---
layout: center
class: text-center
---

# Questions ❓

**Contact me:**

<div class="grid grid-cols-3 gap-6 mt-8 text-left">
  <div class="card">
    <div class="emoji">📝</div>
    <div class="title">Blog</div>
    <div class="caption">aleromano.com</div>
  </div>
  <div class="card">
    <div class="emoji">🐦</div>
    <div class="title">Twitter</div>
    <div class="caption">@_aleromano</div>
  </div>
  <div class="card">
    <div class="emoji">💼</div>
    <div class="title">LinkedIn</div>
    <div class="caption">/in/aleromano92</div>
  </div>
</div>

---
layout: center
class: text-center
---

# Thank You!

<img src="./assets/3-career-tips/bow.gif" alt="Bowing GIF" class="mx-auto mt-8 rounded-2xl h-75" />
