# Project: Space Station — Phase 8: Prospecting and Alien Discoveries

Read `prospector-discoveries.md` in full first — sections 1-5 (grubstake
tiers) and 7 (the alien species discovery roster — this is the only
active discovery system; section 6 is retired, left in the document
for history only, not something to build against).

---

## What Claude Code will do

### Grubstaking
1. Build the "grubstake a prospector" purchase action, using the
   common/uncommon/rare/legendary tier odds from sections 1-5.
2. On a completed grubstake, roll a tier, then resolve within that
   tier to a specific outcome — mineral finds, equipment finds, or (in
   the legendary tier) the Foundling alien-energy-pod, using the
   already-finalized `alien-energy-pod` art for that specific outcome.

### Alien discoveries
3. Build section 7's roster: clade-weighted species selection (see the
   clade table — most are grouped, four are standalone singletons),
   journal-framed discovery entries, per-save discovered tracking, and
   the mechanical notes carried forward in that section (no-vivisection
   hard rule, ongoing research income while alive, waived customs/
   bureaucracy checks).
4. Either way: research income accrues as a standing small weekly
   line while a discovered pet/species is alive and undissected, ends
   if lost, and the no-vivisection rule is absolute — don't build a
   player option to end it that way, not even as a disabled/greyed-out
   button.
5. Add discovery entries to the Station News system from Phase 7a when
   a new species/pet is found, using that system's existing template
   machinery rather than a new one.
6. Stop here and wait.

---

## What you'll do

1. Grubstake a prospector a few times (repeat as needed — most will
   resolve to common finds, which is correct, not a bug) until you see
   at least one alien discovery.
3. Confirm the discovery shows the right art, generates a Station News
   entry, and starts accruing research income after a few ticks.
4. Confirm there's no way to end that income by harming the creature —
   only by it being lost some other way, per the hard rule.

---

## Checkpoint

**Success looks like:** grubstaking resolves to sensible outcomes at
roughly the right tier odds, an alien discovery shows correct art and
starts a real income line, a news entry appears for it, and there's no
path anywhere in the UI to vivisect a discovered creature.

- If Claude Code's grubstake/discovery logic references section 6 at
  all (the retired alien-pets system) rather than only section 7:
  worth a stop — that means it read past the retirement notice.
- Anything else: copy the exact error text and we'll work through it.

Once this checks out — commit, push to GitHub, then let me know. That's
every phase in the original roadmap complete except Phase 9 (the
Android release build) and the deferred Phase 10 (iOS).
