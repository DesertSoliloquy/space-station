# Project: Space Station — Addendum: Station Name Entry

A genuinely new feature, not a miss from an earlier phase — station
naming was never part of the design until now. Small enough to fold
into whichever phase Claude Code is currently on; doesn't need to wait
for anything else.

---

## What Claude Code will do

1. Add a Station Name field to the start screen, right alongside the
   existing Station Director name field — same screen, same
   interaction pattern.
2. Same rule as the Director name: optional. If left blank, the
   station is called "Unnamed Station," same as today — that's a
   working default, not something to eliminate.
3. Replace every place "Unnamed Station" currently shows with the
   entered name once one exists — the Status screen header and the
   financial disclosures screen are the two confirmed so far, but
   search for any other place the station name displays (the Station
   News header seems like another likely spot) and update those too.
4. Stop here and wait.

---

## What you'll do

1. Start a new game and enter a station name this time.
2. Confirm it shows correctly on the Status screen header.
3. Confirm it also shows correctly on the financial disclosures
   screen, replacing "Unnamed Station (you)."
4. Check anywhere else you can find that used to show "Unnamed
   Station" and confirm it updated too.
5. Start another new game and leave the field blank — confirm it
   correctly falls back to "Unnamed Station" everywhere, same as
   before this change.

---

## Checkpoint

**Success looks like:** a named station shows its real name
everywhere "Unnamed Station" used to appear, and leaving the field
blank still works exactly as it does today.

- If the name shows correctly in some places but not others: worth
  checking whether it's stored in one place and just not read
  consistently everywhere it's displayed, rather than a deeper bug.
