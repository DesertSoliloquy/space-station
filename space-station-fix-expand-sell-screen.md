# Fix + Expand: General Sell Screen

Two issues, same screen: the sell functionality that was built isn't
actually reachable in the UI, and it only covers worn mining craft
when the design calls for a much broader range of sellable items.

## What Claude Code will do
1. Fix navigation first: find and add wherever the entry point to the
   sell screen is supposed to be (a tab, a button, a menu item) — it
   was built but apparently never linked to anything reachable.
2. Expand the sell screen to cover the full range from
   `economics.md` section 14, not just worn mining craft: docking bay
   pods, entertainment modules, alien pods, batteries, the doughnut
   machine, and farming/IT/security equipment, using that section's
   real sell-price formula throughout (not the mining-craft-specific
   flat-rate simplification).
3. Stop and wait once both are done.

## What you'll do
1. Confirm you can actually navigate to the sell screen from normal
   play, not just know it exists in the code.
2. Confirm each category from the list above shows up there with a
   real, formula-based sell price, not just mining craft.
