# Turkey Escape — Build Report

## What was built
A complete side-scrolling turkey escape runner. The turkey flees Thanksgiving dinner: the
farmer chases with a pitchfork across three stages (Farmyard -> Barnyard -> Kitchen, 3600
world pixels of distance-to-freedom), dodging fences, troughs, wheelbarrows, rolling carving
knives, roasting ovens (deadly on a flame cycle, sizzle audio cue) and steaming pots (duckable
steam cycles). Hay bales are hide spots: hiding flips the farmer into search mode (slower,
loses sight) — a real risk/reward choice since the run keeps moving.

## Files (one job each)
- game/index.html — shell, canvas, a11y status line (fixed starter's `display: knife` typo)
- game/src/config.js — all tuning numbers, autumn palette, stage lengths, farmer AI paces
- game/src/input.js — keyboard/pointer: jump (Space/Up), duck (Down), sprint (Shift), pause
- game/src/stages.js — per-stage hazard pattern tables, density ramp, spawn gaps
- game/src/world.js — rules: run/jump/duck/stumble, hazard + corn collisions, farmer chase
  AI (chase/search modes, pitchfork throw telegraph with dodge window), feathers/dust/shake
- game/src/render.js — canvas 2D drawing: characterful turkey (tail fan, flapping wing, panic
  eye, sweat drop, squash-and-stretch), looming farmer, per-stage backdrops (barn, silo,
  kitchen shelves and hanging knives), HUD (score, stage, hearts, freedom progress bar,
  HE'S CLOSE! warning, hiding banner), title/pause/caught/escaped panels
- game/src/audio.js — WebAudio synth: clucks, jump, corn, hit, spotted alarm, near-miss
  whish, caught sting, escape fanfare, looping oven sizzle
- game/src/main.js — boot, fixed-step loop, screen state machine, sound wiring
- game/src/shots.js — deterministic ?shot=start|play|end scenes via autopilot
- game/src/random.js — seeded mulberry32 (kept from starter)

## Feedback & juice
Squash-and-stretch on landing, panic feathers burst on hit and catch, dust puffs on
jump/land, red screen flash on hit, screen shake on caught, "!" over farmer on spotting,
sweat drop when he's close, blink during invulnerability, victory strut fanfare on escape.

## Endings
CAUGHT! THANKSGIVING DINNER (farmer catches up, shake + feathers) and ESCAPED! YOU ARE FREE!
(reach the kitchen's far end), both with corn score + best and instant restart (Space/click).

## Sizes
Source total 58,866 B (< 160 KB). render.js is the largest at 25.9 KB / 682 lines.

## Screenshots (verified structurally via pixel sampling; vision model unavailable)
- /home/agentuser/turkey-start.png -> /tmp/turkey/repo/screenshots/1-start.jpg (68 KB)
- /home/agentuser/turkey-play.png  -> /tmp/turkey/repo/screenshots/2-play.jpg (87 KB)
- /home/agentuser/turkey-end.png   -> /tmp/turkey/repo/screenshots/3-end-caught.jpg (86 KB)
All JPEG, long side 1280, quality 88, each < 256 KB. Pixel checks confirm: turkey body
rendered mid-frame, farmer denim adjacent, hearts in HUD, caught panel in end shot, play and
end frames distinct. seed=7 throughout; shot mode sets window.__shotReady.

## Notes
- main.ts untouched; no git commands run.
- Fixed starter bugs: index.html `display: knife`, config LIVES export, render HAZARD import.
- Tested headless via CDP (chromium, port 9795) against the running HTTP server on 8901:
  zero console exceptions, __shotReady fires for all three scenes, full simulation of the
  end scene runs in ~5 ms (no frame drops from the sim).
