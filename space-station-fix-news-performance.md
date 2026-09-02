# Fix: News Tab Slow to Load

Your own diagnosis is almost certainly right: Phase 7a's spec always
called for news to generate incrementally each tick, not be computed
on demand when the tab opens — if it's slow specifically when tapped,
it's very likely doing that generation work at the wrong time.

## What Claude Code will do
1. Confirm whether news generation is happening on-tap rather than
   per-tick as originally specified. If so, move it back to the tick
   engine — generate/append entries as part of each week advancing,
   the same way every other tick-driven system already works.
2. Add a loading spinner on the News tab regardless, as a safety net
   for any remaining load time — cheap to add, and worth having even
   after the real fix.
3. Stop and wait.

## What you'll do
1. Open the News tab and confirm it loads quickly now.
2. Advance a week and confirm new entries still appear correctly,
   generated as part of that tick rather than the next tab-open.
