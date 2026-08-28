# Addendum: Megacorp Occasional Refusal to Sell

## What Claude Code will do
1. Add a rare, pseudorandom chance that Megacorp refuses to sell an
   alien energy pod / quark-gluon battery when the player attempts to
   buy one.
2. On refusal: tell the player directly and clearly why the purchase
   didn't go through (a message naming Megacorp's refusal, not a
   generic "purchase failed").
3. Set a refusal flag with a duration of 1 or 2 weeks, chosen
   pseudorandomly at the moment of refusal, decrementing each tick.
   While active, further purchase attempts are also refused with the
   same message, and the remaining duration should be visible if the
   player tries again.
4. Refusal should be rare — an occasional inconvenience, not a
   frequent wall.

## What you'll do
1. Attempt enough alien-pod purchases over enough game-time to
   eventually trigger a refusal.
2. Confirm the message is clear about why, and that the block clears
   itself automatically after 1-2 weeks without needing anything from
   you.
