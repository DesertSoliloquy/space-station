# Project: Space Station — Fix: Splash Screen Sizing

The splash screen is currently showing `start-screen_landscape.webp`
small and centered — likely Expo's default "logo" splash mode rather
than a full-screen background. This image was specifically designed
to fill the entire screen (it's the same asset the real Start Screen
already displays full-bleed), so the splash config needs to match
that, not treat it like a small centered logo.

## What Claude Code will do

1. Check the Expo splash configuration (`app.json` / `app.config` —
   the `splash` or `expo-splash-screen` settings, depending on which
   the project is using).
2. Set the resize mode to fill/cover the full screen rather than
   contain/center a small version of the image.
3. Confirm the portrait variant (`start-screen_portrait.webp`) is used
   for portrait launches and the landscape variant for landscape
   launches, matching how the real Start Screen already handles this.
4. Stop and wait.

## What you'll do

1. Fully close the app (not just background it) and relaunch, since
   splash screen changes usually don't show up on a warm reload.
2. Confirm the splash image now fills the screen the same way the
   real Start Screen does once the app finishes loading.
