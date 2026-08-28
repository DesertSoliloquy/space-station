# Addendum: Achievement System (Scope Decision Needed)

No achievement system exists anywhere in the codebase yet — this
isn't "add one achievement," it's "decide whether to build the first
piece of a system that doesn't exist." Flagging rather than assuming.

## The one achievement proposed, either way
**"Not Made on Earth"** — unlocks on first alien energy pod / quark-
gluon battery purchase. Suggested description: *"Purchased an alien
quark-gluon-plasma battery. Somewhere, Megacorp's accountants are
smiling."*

## What Claude Code will do
Ask the person which of these two scopes they want before building
anything:
- **Minimal:** a single tracked boolean plus a one-time notification
  when it triggers — no achievements screen, no list, just this one
  moment acknowledged.
- **Real system:** a proper achievements list/screen, extensible for
  future additions beyond this one.

Build whichever is chosen; don't guess.
