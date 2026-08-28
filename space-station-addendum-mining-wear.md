# Addendum: Mining Ship Age and Condition by Destination

## What Claude Code will do
1. Set each mining ship's `age` to accumulate by round-trip duration in
   weeks per cycle (Luna: +3 weeks/cycle, Belt: +12 weeks/cycle) — per
   the person's own instruction, not a new invention.
2. Add condition loss per completed round trip, at a 2:1 ratio between
   destinations: **Luna -3% condition per cycle, Belt -6% per cycle.**
   Starting suggestion, adjustable after playtesting.
3. Feed both age and condition into the existing sell-price formula
   (purchase cost × condition × age) rather than the flat $20M
   placeholder currently used for worn mining craft.

## What you'll do
1. Run several mining loops on both a Luna and a Belt ship and confirm
   condition drops roughly twice as fast on the Belt ship.
2. Check that an aged, worn ship's sell price now reflects the real
   formula rather than a flat number.
