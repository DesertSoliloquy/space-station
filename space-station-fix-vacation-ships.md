# Fix: Vacation Ships Are Owned Assets, Not Purchases

Vacation ships (Earth/Luna transports for crew vacation approvals) are
being treated as a chartered, pay-per-trip purchase. That's wrong —
correcting it here.

## What Claude Code will do
1. Remove Earth/Luna transports from any purchase/sale screen where
   they currently appear as buyable per trip.
2. Treat vacation capacity as always available — every approved
   vacation request is automatically met, no ship purchase or
   per-trip charge required, no fleet-capacity check needed for this
   specific feature.
3. Set vacation duration to exactly 2 weeks.
4. Reflect the vacationing crew member's absence in the crew
   manifest/pool for those 2 weeks, then return them to active duty
   automatically afterward.

## What you'll do
1. Approve a vacation request and confirm no cost was charged and no
   ship needed to be owned or purchased first.
2. Confirm the crew member shows as away for 2 weeks, then reappears
   as active afterward.
3. Confirm no vacation-ship purchase option remains visible anywhere.
