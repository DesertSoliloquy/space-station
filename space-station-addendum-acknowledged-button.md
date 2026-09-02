# Addendum: "Acknowledged" Button on Morning Meeting Briefings

## Scope assumption, flagging rather than assuming silently
Applying this to the **informational-only** briefing items (mining
briefing, low guest-review flags, suite vacancy/re-rental notices, and
similar) — these currently have no action at all. Items that already
require approve/reject (faction events, patents, task requests) aren't
touched by this; approving or rejecting already serves as
acknowledgment for those. If this was actually meant to apply to
those too, say so and it's a quick follow-up.

## What Claude Code will do
1. For each informational briefing item, add an "Acknowledged" button
   immediately after the department director's title/name.
2. On tap: remove the button and replace it with a checkmark in the
   same position.
3. Persist this per-item so it stays acknowledged (checkmark shown,
   not the button) if the player navigates away and back before the
   next tick.
4. New items each tick start fresh with the button, not pre-checked.

## What you'll do
1. Advance a week until an informational item appears at the morning
   meeting.
2. Tap "Acknowledged" and confirm the button is replaced by a
   checkmark immediately.
3. Navigate away and back to the meeting screen and confirm the
   checkmark is still there, not reverted to the button.
4. Advance another week and confirm a new item (if one appears) shows
   the button again, not already checked.
