# Project: Space Station — Phase 9: Polish and Android Release Build

This is the last phase in the original roadmap (Phase 10, iOS, stays
deferred until a Mac is available). Goal: turn the working development
build into a real, installable Android app.

**One thing flagged before starting, not resolved anywhere yet: no app
icon was ever designed across this whole project.** Every other visual
asset got real attention — this one got missed entirely. Needs a
decision before this phase can finish, not during it.

---

## What Claude Code will do

### Performance pass
1. Review the tick-engine timers (Phase 2's clock, and everything
   built on top of it since) for anything that could leak — intervals
   that don't get cleared, listeners that stack up on repeated screen
   visits, that kind of thing. Nine phases of incremental building is
   exactly how these accumulate unnoticed.
2. Check image loading — with the full asset set now in place, confirm
   nothing's loading larger than it needs to or reloading images that
   should be cached.
3. Run the full existing regression suite (every phase, per the
   pattern established since Phase 6b) one more time as a baseline
   before packaging anything.

### App icon and splash
4. Once the person has provided (or approved a suggestion for) an app
   icon, wire it in at the platform-standard sizes.
5. Confirm the existing start-screen art is correctly set as the
   loading/splash screen — it was designed with this dual purpose in
   mind back when it was built.

### Release build
6. Set the real app name, package identifier, and initial version
   number — ask the person for these rather than inventing them.
7. Produce a real installable Android build via EAS Build (Expo's
   cloud build service) rather than requiring a local Android Studio/
   SDK install — this was the whole point of avoiding that install
   back in Phase 0.
8. Stop and wait once you have something installable, before doing
   anything with app store submission or wider distribution — that's
   a separate decision, not assumed as part of this phase.

---

## What you'll do

1. Provide an app icon, or ask me for a suggestion/prompt if you'd
   rather generate one — this needs settling before Claude Code can
   finish the phase, so worth doing first rather than partway through.
2. Give Claude Code the app name, package identifier, and starting
   version number when it asks.
3. Once a real installable build comes out of EAS Build, install it on
   both of your Android devices the way you'd install any app — not
   the Expo Go development-preview method you've been using every
   phase until now.
4. Play through a real stretch — build a ring, dispatch a mining ship,
   let a morning meeting or two happen, watch the news feed — not to
   re-test individual phases, but to get an actual feel for the whole
   thing running together for the first time.

---

## Checkpoint

**Success looks like:** a real installable Android app exists, runs
correctly on both your devices from a proper install rather than a
development preview, shows the right icon and splash art, and holds up
over an extended play session without anything degrading.

- If anything about the regression suite comes back different than the
  last time each phase was individually confirmed: worth stopping on,
  since that means something recent has quietly broken something old.
- Anything else: copy the exact error text and we'll work through it.

Once this checks out, you have a real game. Phase 10 (iOS) waits for
whenever a Mac is actually in hand.
