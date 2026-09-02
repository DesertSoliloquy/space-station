# Fix: Food/Water/Fuel Consumption Never Wired, Farming Does Nothing

Two connected gaps: consumption was never actually deducted, and the
one purchase meant to offset it (farming equipment) has no effect.

## What Claude Code will do
1. Add weekly food/water deduction based on total population (named
   crew + crew pool + tourists + occupied orbital suite guests) — a
   per-person weekly rate, scaled sensibly against the station's
   overall economics.
2. Farming equipment purchases add to a station food/water production
   rate that offsets consumption — buying more farming equipment
   should visibly slow or reverse the weeks-of-stores countdown on the
   Status screen's Stores card.
3. Add consequences for stores actually reaching zero, with an early
   warning before that point (same philosophy as the financial safety
   net and energy shortfall — warn first, never a sudden hard failure):
   tourists begin leaving (lost income) and some crew leave (reduced
   crew pool), scaling with how long the shortage continues rather
   than an instant mass exodus.
4. Stop and wait once this is in.

## What you'll do
1. Let several weeks pass and confirm the Stores card's weeks-of-food/
   water number actually decreases now, not staying static.
2. Buy farming equipment and confirm the countdown visibly slows or
   reverses.
3. Deliberately let stores run low and confirm a warning appears
   before anything bad happens, then confirm tourists/crew actually
   leave if you let it run out anyway.
