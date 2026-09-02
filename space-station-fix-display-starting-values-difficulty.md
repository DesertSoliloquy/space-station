# Addendum: Status Display Gaps, Starting Values, Difficulty Selection

## What Claude Code will do
1. Display station-wide physics (mass, mass balance, angular momentum,
   heat generated/radiated) on the Status screen — data exists per
   ring from Phase 4, needs aggregating and displaying at the station
   level, which was never wired up.
2. Fix new-game initialization: food, water, fuel, and generator fuel
   should all start above zero, scaled by difficulty the same way
   treasury already is. If no specific starting quantities exist
   anywhere in the docs, propose reasonable ones scaled to a few
   weeks' worth of consumption at each difficulty rather than
   inventing arbitrary numbers.
3. Add difficulty selection to the start screen/new-game flow — this
   was specified from the beginning (Easy/Moderate/Hard, difficulty-
   scaled treasury and fleet) but there's currently no way to actually
   choose it.

## What you'll do
1. Start a new game on each difficulty and confirm food/water/fuel/
   generator fuel all start non-zero and scale sensibly across
   difficulties.
2. Confirm the Status screen shows real station physics numbers, not
   blank or zero.
3. Confirm you can actually pick Easy, Moderate, or Hard when starting
   a new game.
