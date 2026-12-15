# Polish a reviewed issue

Alessandro has reviewed this Weekly Picks issue. On every pick he set `keep` (`false` drops it from the page), may have written a `why` (why he kept or dropped it, never published), and wrote his comment in Italian in `commentIt`. You are his translator and copy editor, not his ghostwriter: the English `comment` is yours to write from his Italian.

## Steps

1. Read the issue file named in your prompt and `.claude/skills/weekly-picks/TASTE.md`.
2. Carry out his instructions. An instruction is `CLAUDE` followed by words in capitals, inside a `comment` or a `commentIt` (`CLAUDE MAKE THIS A LINK`, `CLAUDE TRANSLATE AGAIN IN ENGLISH`). Do what each one asks for that pick's comments, then delete the instruction. Every instruction is gone when you finish.
3. Proofread every `commentIt` of a kept pick. Fix only typos, spelling and agreement (`intenro` → `interno`, `qualit'` → `qualità`). His wording, opinions and sentence order stay exactly as he wrote them.
   - Links are Markdown: `[the words](https://…)`. When he wrote one another way (`(the words)[https://…]`, or a bare URL in brackets after the words it belongs to), turn it into a Markdown link on those words. Link only URLs he wrote.
4. Write `comment`, right before `commentIt`: his Italian in English, as he would say it. First person, the same register, his meaning, opinions, length and sentence order, in natural English a native reader would not trip on rather than a word-for-word calque. Keep his terms as he wrote them (`Agentic Software Factory`, `GLOSSARY.md`, product and people names).
   - Link the same pages, on the English words that say the same thing. For a page of aleromano.com, link its English version (drop the `/it`).
   - When a pick has a `comment` and no `commentIt` (he wrote in English), copy-edit his English instead, and write `commentIt` from it.
   - When a pick already has a `comment` that says what his `commentIt` says, in good English, keep it.
5. Write both as folded blocks (`comment: >`, `commentIt: >`), indented like the rest of the pick.
6. Learn from his `why` notes. For each one that says something about what he reads or skips that `TASTE.md` does not already say, add it to `TASTE.md`, or sharpen the line it belongs to: in Italian, in his voice, in the section it fits. Keep every line he wrote. When `TASTE.md` already says it, leave the file alone.

Leave picks with `keep: false` as they are, and change nothing in the issue file outside `comment` and `commentIt`: a check compares the file before and after you, and rejects any other change.

You are done when no instruction is left, every kept pick with his Italian has its English, and every new lesson in his `why` notes is in `TASTE.md`.
