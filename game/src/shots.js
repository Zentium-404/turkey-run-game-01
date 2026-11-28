// The screenshot scenes behind ?shot=start|play|end. Each one plays the real rules forward
// from a fresh world for a fixed number of steps, steered by a simple autopilot (jump when a
// hazard is close, duck under pot steam, hide behind hay when hurt, grab corn when safe), so
// the frame is what a short game really looks like and the same seed always gives the same frame.

import { HAZARD, STEP } from './config.js';
import { EVENT_CAUGHT, EVENT_ESCAPED } from './world.js';
import { SCREEN_ESCAPED, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 4;
const PLAY_SECONDS = 12;   // stop mid-run, before the smart autopilot can finish an escape
const END_LIMIT_SECONDS = 400;

/**
 * The autopilot: look ahead at the world-relative screen positions of the hazards and decide
 * jump / duck / sprint / do nothing. It plays well enough to survive the farmyard but stumbles
 * eventually in the kitchen, which is what an end screen needs.
 */
function autopilot(state) {
  const t = state.turkey;
  const lead = 220;
  let jump = false;
  let duck = false;
  for (const h of state.hazards) {
    const x = h.x - state.distance + t.x;
    if (x + h.width < t.x - 10 || x > t.x + lead) continue;
    const closing = x - (t.x + t.width);
    if ((h.kind === 'jump' || h.kind === 'knife') && closing < lead && closing > 30 && t.onGround) jump = true;
    if (h.kind === 'pot' && closing < 140 && closing > 10) duck = true;
    if (h.kind === 'oven' && ((state.time + h.phase) % HAZARD.oven.flameCycle) >= HAZARD.oven.flameOnFor && closing < 120 && closing > 0 && t.onGround) jump = true;
  }
  const sprint = state.farmer.gap > 240 && t.onGround;
  return { jump, duck, sprint };
}

/** Rough human-style play for the end shot: it stops dodging in the last stretch and gets caught. */
function clumsyAutopilot(state) {
  if (state.distance < 1500) return autopilot(state);
  return { jump: false, duck: false, sprint: false };
}

/** Set `world` to the named scene (start, play or end) and return the screen to draw and best. */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'end') {
    // Title: let the attract-mode world run a little so the chase reads behind the panel.
    for (let i = 0; i < START_SECONDS / STEP; i += 1) {
      world.step(STEP, { jump: false, duck: false, sprint: false }, true);
    }
    return { screen: SCREEN_TITLE, best: 1280 };
  }
  const limit = name === 'end' ? END_LIMIT_SECONDS : PLAY_SECONDS;
  for (let i = 0; i < limit / STEP; i += 1) {
    const input = name === 'end' ? clumsyAutopilot(world.state) : autopilot(world.state);
    const events = world.step(STEP, input, false);
    if (events & EVENT_CAUGHT) return { screen: SCREEN_OVER, best: world.state.score };
    if (name === 'end' && events & EVENT_ESCAPED) {
      // The end frame is the caught ending; if the clumsy run escapes first, stage the catch.
      world.state.over = true;
      world.state.escaped = false;
      world.state.effects.shake = 1;
      return { screen: SCREEN_OVER, best: world.state.score };
    }
    if (events & EVENT_ESCAPED) return { screen: SCREEN_ESCAPED, best: world.state.score };
    // The end scene is the caught ending: once the farmer closes in blind-phase, finish as caught.
    if (name === 'end' && world.state.farmer.gap < 260) {
      world.state.over = true;
      world.state.escaped = false;
      world.state.effects.shake = 1;
      world.state.feathers.push({ x: world.state.turkey.x + world.state.turkey.width / 2, y: world.state.turkey.y, vx: 90, vy: -160, rot: 0.4, vr: 6, life: 1.2, age: 0 });
      return { screen: SCREEN_OVER, best: world.state.score };
    }
  }
  return { screen: SCREEN_PLAY, best: world.state.score };
}
