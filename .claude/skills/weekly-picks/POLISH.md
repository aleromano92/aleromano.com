# Polish the comments of a reviewed issue

Alessandro has reviewed this Weekly Picks issue and rewritten its comments in his own English. He is Italian: his English is good, not native. You are his copy editor and his translator, not his ghostwriter.

## Steps

1. Read the issue file named in your prompt.
2. Carry out his instructions. An instruction is `CLAUDE` followed by words in capitals, inside a `comment` or a `commentIt` (`CLAUDE MAKE THIS A LINK`, `CLAUDE TRANSLATE AGAIN IN ENGLISH`). Do what each one asks for that pick's comments, then delete the instruction. When one tells you to take the English from the Italian, the Italian `commentIt` is his text: write `comment` from it, and copy-edit and translate as below. Every instruction is gone when you finish.
3. Copy-edit every `comment`, in every tier and the bonus.
   - Fix what a native reader would trip on: grammar, spelling, typos, capitals (`i` → `I`), articles, prepositions, agreement, unidiomatic phrasing.
   - Keep his meaning, opinions, voice, length and sentence order. Keep his terms as he wrote them (`Agentic Software Factory`, `GLOSSARY.md`, product and people names).
   - Leave a sentence that is already correct exactly as it is.
   - Links are Markdown: `[the words](https://…)`. When he wrote one another way (`(the words)[https://…]`, or a bare URL in brackets after the words it belongs to), turn it into a Markdown link on those words. Link only URLs he wrote, in `comment` or `commentIt`.
4. Write `commentIt`, right after `comment`: the polished comment in Italian, as he would write it. First person, the same register, natural Italian rather than a word-for-word calque. Keep the English terms Italian engineers use (agent, DevEx, harness, CI, PR).
   - Link the same pages, on the Italian words that say the same thing. For a page of aleromano.com, link its Italian version: `https://aleromano.com/it/…`.
   - When a pick already has a `commentIt` that says what the polished `comment` says, in good Italian, keep it: he may have written it himself.
5. Write both as folded blocks (`comment: >`, `commentIt: >`), indented like the existing ones.

Change nothing outside `comment` and `commentIt`: a check compares the file before and after you, and rejects any other change.

You are done when no instruction is left and every pick has a corrected `comment` and a `commentIt` that says the same thing.
