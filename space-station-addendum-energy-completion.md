# Addendum: Complete the Station Energy System

The energy system (production/consumption/display) was scaffolded in
an earlier addendum but several pieces need confirming and one is
definitely missing. Real numbers proposed below since none existed
anywhere before this — first-draft, adjustable after playtesting.

## What Claude Code will do
1. Confirm (and fix if not already true) that generator fuel and
   Lagrange-solar battery-swap energy are actually being added into
   the total station energy supply each tick, not just tracked as
   inventory items with no effect.
2. Confirm station energy consumption is actually being converted into
   the station's waste-heat figures (the heat generated/radiated
   numbers from the display-gaps addendum) — energy use should
   produce heat, not exist as a disconnected number.
3. Add a tracked count of how many PV array expansion units have been
   purchased, and display that count on the Status screen.
4. Use these proposed energy values (define the unit as "energy
   units," an abstract game unit, not tied to a real-world measure):
   - Each active ring demands **100 energy units/week**.
   - Each PV expansion unit generates **40 energy units/week**.
   - One tank of generator fuel burns for **300 energy units** total.
   - One Lagrange-solar battery swap provides **150 energy units**.

## What you'll do
1. Buy a PV expansion unit and confirm the count increases and shows
   on the Status screen.
2. Confirm total energy production visibly increases after that
   purchase.
3. Let consumption run for a while and confirm waste heat numbers
   move in response, not just sitting static.
4. Buy generator fuel and a Lagrange battery swap and confirm both
   actually add to available energy, not just to an inventory count.
