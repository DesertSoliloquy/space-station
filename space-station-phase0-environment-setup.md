# Project: Space Station — Phase 0: Environment Setup

Read `space-station-roadmap.md` first if you haven't already. Nothing
game-specific happens in this phase — the only goal is proving your
computer and your Android phone can run this kind of app at all, before
any real code exists. Getting a "yes it works" here means every phase
after this one is just adding content to a foundation you've already
watched succeed once.

---

## What Claude Code will do

1. Check whether Node.js (version 18 or newer) is already installed, by
   running `node --version`.
   - If it's missing or too old: stop, tell the person exactly what to
     download and from where (nodejs.org, the "LTS" version — that
     stands for "Long Term Support," it just means the stable
     recommended one, not the newest experimental one), and wait for
     confirmation it's installed before continuing.
2. Create a new Expo (React Native + TypeScript) project in a fresh
   folder using the standard Expo starter template.
   - This step downloads a batch of pre-built code the app depends on —
     you'll see a lot of text scroll by in the terminal while this
     happens. That's normal. It's what "installing dependencies" means
     in practice, and it can take a minute or two depending on internet
     speed. Nothing to do but wait for it to finish.
3. Create the empty top-level folders from
   `space-station-phase1-data-model.md` section 4 (`/app`, `/engine`,
   `/store`, `/data`, `/render`, `/types`) — empty for now, no code
   inside any of them yet.
4. Replace the default starter screen with one plain screen: black
   background, centered text reading "Space Station — Phase 0 OK".
5. Start the Expo development server (`npx expo start`).
6. Present both viewing options below and wait for confirmation before
   doing anything further.

---

## What you'll do

Two ways to see it on your phone — use whichever's easier, or try both:

**Option A — Expo Go (the Chrome-browser method you've used before)**
- If Expo Go isn't already on your Android phone, install it free from
  the Google Play Store.
- Once the server is running, Claude Code will give you either a QR
  code to scan with the Expo Go app, or a web link to open in Chrome —
  since you've done this before, use whichever felt more familiar.

**Option B — Direct USB connection**
- Plug your Android phone into this computer with a USB cable.
- Only worry about this one if Option A doesn't work — Claude Code will
  walk you through the exact steps at that point, not before.

---

## Checkpoint

**Success looks like:** a black screen on your phone with the words
"Space Station — Phase 0 OK" on it. Nothing else needs to work.

- If you see that: tell me, and we move to Phase 1.
- If something goes wrong: tell me exactly what you see on screen, or
  copy the exact error text from the terminal if there is one. Don't
  try to push past an error on your own — copy/paste it and we'll sort
  it out together before moving forward.
