# Project: Space Station — Fix: Duplicate Review Content

This is a real bug, not intended behavior — flagging directly since
Claude Code apparently concluded otherwise. The design intent behind
writing a large pool of distinct celebrity review one-liners
(`space-station-economics.md` section 19) was variety; two reviews
showing the same content with only the name and date swapped defeats
that entirely.

**Likely cause:** picking review text via plain independent random
selection each time technically allows immediate repeats, even from a
decent-sized pool — correct behavior for the random function, wrong
behavior for what this needed.

---

## What Claude Code will do

1. Change review-text selection to avoid repeats until most or all of
   the pool has been used — a shuffle-and-draw-in-order approach
   (shuffle the full list once, hand them out in that order, reshuffle
   once exhausted) is simpler and more reliable here than trying to
   track "recently used" exclusions.
2. Apply this to both the review pool itself and any mad-lib-style
   generated variation on it, if one exists — the same repeat problem
   would show up there too.
3. Build the same logic into the tourist-review system now, even
   though it isn't implemented yet — no reason to let this exact bug
   get built twice.
4. Stop here and wait.

---

## What you'll do

1. Let enough suite turnover happen to generate several reviews in a
   row (advancing weeks, same as usual).
2. Confirm the actual review text varies each time, not just the name
   and date attached to it.
3. Once tourist reviews exist, do the same check there.

---

## Checkpoint

**Success looks like:** review text doesn't repeat until the pool is
meaningfully exhausted, for both suite and (once built) tourist
reviews.
