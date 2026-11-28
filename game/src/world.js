// The game's rules and state, with no drawing and no browser in it. The turkey runs forward
// through a scrolling world; the farmer chases behind; hazards sit in the world and kill
// pace. step() advances one fixed step and returns what happened as bit flags, so the caller
// can react without the world knowing about screens or sound.

import { CORN, FARMER, FIELD, HAZARD, NEAR_MISS_POINTS, SPAWN, STAGE_LENGTHS, STEP, TOTAL_DISTANCE, TURKEY } from './config.js';
import { nextPattern, nextSpawnGap, stageIndexAt } from './stages.js';

export const EVENT_HIT = 1;
export const EVENT_CORN = 2;
export const EVENT_CAUGHT = 4;
export const EVENT_ESCAPED = 8;
export const EVENT_SPOTTED = 16;
export const EVENT_HIDDEN = 32;
export const EVENT_NEAR_MISS = 64;
export const EVENT_JUMP = 128;
export const EVENT_LAND = 256;

/** The state of the farmer's pursuit: he sprints when the turkey is exposed, slows to search when it hides. */
const MODE_CHASE = 0;
const MODE_SEARCH = 1;

const HAZARD_BOXES = {
  fence: HAZARD.fence, trough: HAZARD.trough, hay: HAZARD.hay,
  wheelbarrow: HAZARD.wheelbarrow, knife: HAZARD.knife, oven: HAZARD.oven, pot: HAZARD.pot,
};

function overlaps(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

export function createWorld(random) {
  const turkey = {
    x: 0, y: 0, width: TURKEY.width, height: TURKEY.height,
    onGround: true, ducking: false, vy: 0,
    stumble: 0, invulnerable: 0, squash: 0, panic: 0, wingFlap: 0,
  };
  const farmer = {
    gap: FARMER.startGap, mode: MODE_CHASE, spottedTimer: 0,
    throwTimer: FARMER.throwCooldown, pitch: null, lungeTimer: 0,
  };
  const hazards = [];
  const corns = [];
  const feathers = [];
  const dust = [];
  let effects = { shake: 0, flash: 0, victory: 0 };

  const state = {
    turkey, farmer, hazards, corns, feathers, dust, effects,
    distance: 0, runSpeed: TURKEY.speed, score: 0, cornCount: 0,
    hidden: false, spotted: true, time: 0, lastStage: 0, over: false, escaped: false,
  };

  let spawnX = 500;

  function reset() {
    turkey.x = TURKEY.screenX;
    turkey.y = FIELD.groundY - TURKEY.height;
    turkey.vy = 0;
    turkey.onGround = true;
    turkey.ducking = false;
    turkey.stumble = 0;
    turkey.invulnerable = 0;
    turkey.squash = 0;
    turkey.panic = 0;
    turkey.wingFlap = 0;
    farmer.gap = FARMER.startGap;
    farmer.mode = MODE_CHASE;
    farmer.spottedTimer = 0;
    farmer.throwTimer = FARMER.throwCooldown;
    farmer.pitch = null;
    hazards.length = 0;
    corns.length = 0;
    feathers.length = 0;
    dust.length = 0;
    effects.shake = 0;
    effects.flash = 0;
    effects.victory = 0;
    state.distance = 0;
    state.runSpeed = TURKEY.speed;
    state.score = 0;
    state.cornCount = 0;
    state.hidden = false;
    state.spotted = true;
    state.time = 0;
    state.lastStage = 0;
    state.over = false;
    state.escaped = false;
    spawnX = 500;
  }

  function spawnAhead() {
    while (spawnX < state.distance + SPAWN.lead) {
      const stage = stageIndexAt(spawnX);
      const progressInStage = Math.min(1, (spawnX - stage * STAGE_LENGTHS[stage]) / STAGE_LENGTHS[stage]);
      const { pattern, span } = nextPattern(stage, progressInStage, random);
      for (const item of pattern) {
        const box = HAZARD_BOXES[item.type];
        if (item.type === 'corn') {
          corns.push({ x: spawnX + item.dx, y: FIELD.groundY - 56, size: CORN.size, taken: false });
        } else {
          hazards.push({
            type: item.type, kind: box.kind, x: spawnX + item.dx, y: FIELD.groundY - box.height,
            width: box.width, height: box.height, roll: box.kind === 'knife' ? random() * Math.PI * 2 : 0,
            phase: random() * Math.PI * 2, nearMissed: false,
          });
        }
      }
      spawnX += span + nextSpawnGap(stage, random);
    }
  }

  function burstFeathers(x, y, count) {
    for (let i = 0; i < count; i += 1) {
      feathers.push({
        x, y,
        vx: (random() - 0.5) * 260,
        vy: -120 - random() * 200,
        rot: random() * Math.PI * 2,
        vr: (random() - 0.5) * 8,
        life: 0.9 + random() * 0.5,
        age: 0,
      });
    }
  }

  function puffDust(x, y) {
    dust.push({ x, y, life: 0.45, age: 0 });
  }

  /**
   * One fixed step. `input` is { jump, duck, sprint }. With `attract` set (the title
   * screen's backdrop) the world scrolls but nothing touches, scores or ends the run.
   */
  function step(dt, input, attract) {
    let events = 0;
    state.time += dt;

    // --- turkey: run, jump, duck, stumble ---
    const wantSprint = !attract && input.sprint && turkey.onGround && turkey.stumble <= 0;
    let speed = TURKEY.speed + (wantSprint ? TURKEY.sprintBoost : 0);
    if (turkey.stumble > 0) {
      turkey.stumble -= dt;
      speed *= 0.45;
    }
    state.runSpeed = speed;

    if (!attract) {
      if (input.jump && turkey.onGround) {
        turkey.vy = -TURKEY.jumpVelocity;
        turkey.onGround = false;
        turkey.ducking = false;
        puffDust(turkey.x, FIELD.groundY);
        events |= EVENT_JUMP;
      }
      turkey.ducking = input.duck && turkey.onGround;
      turkey.height = turkey.ducking ? TURKEY.duckHeight : TURKEY.height;
    }

    turkey.y += turkey.vy * dt;
    turkey.vy += TURKEY.gravity * dt;
    const groundY = FIELD.groundY - turkey.height;
    if (turkey.y >= groundY) {
      if (!turkey.onGround) {
        puffDust(turkey.x, FIELD.groundY);
        events |= EVENT_LAND;
        turkey.squash = 0.35;
      }
      turkey.y = groundY;
      turkey.vy = 0;
      turkey.onGround = true;
    }
    turkey.squash = Math.max(0, turkey.squash - dt * 1.6);
    turkey.wingFlap += dt * (turkey.onGround ? 6 : 14);
    turkey.x = TURKEY.screenX + Math.sin(state.time * 2.6) * 5;

    if (turkey.invulnerable > 0) turkey.invulnerable = Math.max(0, turkey.invulnerable - dt);
    turkey.panic = Math.max(0, turkey.panic - dt * 0.8);

    state.distance += speed * dt;
    if (state.distance >= TOTAL_DISTANCE && !attract && !state.escaped) {
      state.escaped = true;
      state.over = true;
      effects.victory = 1;
      events |= EVENT_ESCAPED;
    }

    // --- hazards: scroll, roll, roast ---
    state.hidden = false;
    for (let i = hazards.length - 1; i >= 0; i -= 1) {
      const h = hazards[i];
      if (h.kind === 'knife') {
        h.x -= HAZARD.knife.width > 0 ? 130 * dt : 0;
        h.roll += dt * 9;
      }
      if (h.x + h.width < state.distance - 200 || h.x < -300) { hazards.splice(i, 1); continue; }
      // World-relative: everything scrolls; boxes are stored in world x, drawn at x - distance + turkey.x.
      if (attract) continue;
      const screen = { x: h.x - state.distance + turkey.x, y: h.y, width: h.width, height: h.height };
      if (screen.x + screen.width < -40 || screen.x > FIELD.width + 260) continue;
      if (h.kind === 'hide' && overlaps(turkey, screen)) { state.hidden = true; continue; }

      // Roasting oven: deadly while its flame is on.
      let deadly = true;
      if (h.kind === 'oven') deadly = ((state.time + h.phase) % HAZARD.oven.flameCycle) < HAZARD.oven.flameOnFor;
      if (h.kind === 'pot') deadly = ((state.time + h.phase) % HAZARD.pot.steamCycle) < HAZARD.pot.steamOnFor;
      const ducked = h.kind === 'pot' && turkey.ducking;
      const onIt = overlaps(turkey, screen);
      if (onIt && deadly && !ducked && turkey.invulnerable <= 0) {
        turkey.invulnerable = TURKEY.invulnerableSeconds;
        turkey.stumble = TURKEY.stumbleSeconds;
        turkey.panic = 1;
        burstFeathers(turkey.x + turkey.width / 2, turkey.y, 14);
        effects.flash = 0.3;
        events |= EVENT_HIT;
      } else if (onIt && !h.nearMissed && h.kind !== 'hide') {
        h.nearMissed = true;
        state.score += NEAR_MISS_POINTS;
        events |= EVENT_NEAR_MISS;
      }
    }
    if (state.hidden && !state.wasHidden) events |= EVENT_HIDDEN;
    state.wasHidden = state.hidden;

    // --- corn: run through them to eat ---
    for (let i = corns.length - 1; i >= 0; i -= 1) {
      const c = corns[i];
      if (c.x < state.distance - 100) { corns.splice(i, 1); continue; }
      if (attract || c.taken) continue;
      const screen = { x: c.x - state.distance + turkey.x, y: c.y, width: c.size, height: c.size };
      if (overlaps(turkey, screen)) {
        c.taken = true;
        state.cornCount += 1;
        state.score += CORN.points;
        events |= EVENT_CORN;
      }
    }

    // --- the farmer: chases in the open, slows to search when the turkey hides ---
    if (!attract && !state.over) {
      const exposed = !state.hidden;
      farmer.mode = exposed ? MODE_CHASE : MODE_SEARCH;
      if (exposed && !state.wasSpotted) {
        farmer.spottedTimer = 1.0;
        events |= EVENT_SPOTTED;
        turkey.panic = Math.max(turkey.panic, 0.8);
      }
      state.wasSpotted = exposed;
      farmer.spottedTimer = Math.max(0, farmer.spottedTimer - dt);

      let farmerSpeed;
      if (farmer.mode === MODE_SEARCH) farmerSpeed = FARMER.searchSpeed;
      else farmerSpeed = Math.min(FARMER.chaseSpeed + (wantSprint ? FARMER.sprintGain : 0), speed + 26);
      farmer.gap -= (farmerSpeed - speed) * dt;
      if (farmer.gap < FARMER.minGap) {
        farmer.gap = FARMER.minGap;
        state.over = true;
        effects.shake = 1;
        burstFeathers(turkey.x + turkey.width / 2, turkey.y, 22);
        events |= EVENT_CAUGHT;
      }
      farmer.gap = Math.min(farmer.gap, FARMER.maxGap);

      // A pitched pitchfork telegraphs, then lands just ahead of the turkey — dodge by jumping.
      farmer.throwTimer -= dt;
      if (farmer.mode === MODE_CHASE && farmer.throwTimer <= 0 && farmer.gap < 260 && turkey.onGround) {
        farmer.pitch = { y: FIELD.groundY - 90, timer: 0.55, landed: false };
        farmer.throwTimer = FARMER.throwCooldown + random() * 2;
      }
      if (farmer.pitch) {
        farmer.pitch.timer -= dt;
        if (farmer.pitch.timer <= 0 && !farmer.pitch.landed) {
          farmer.pitch.landed = true;
          farmer.pitch.stuck = 0.8;
          farmer.pitch.hitX = turkey.x + turkey.width / 2;
          const jumpedClear = !turkey.onGround && turkey.y < FIELD.groundY - TURKEY.height - 20;
          if (!jumpedClear && turkey.invulnerable <= 0) {
            turkey.stumble = TURKEY.stumbleSeconds;
            turkey.invulnerable = TURKEY.invulnerableSeconds;
            turkey.panic = 1;
            burstFeathers(turkey.x + turkey.width / 2, turkey.y, 10);
            effects.flash = 0.25;
            events |= EVENT_HIT;
          }
        }
        if (farmer.pitch.landed) {
          farmer.pitch.stuck -= dt;
          if (farmer.pitch.stuck <= 0) farmer.pitch = null;
        }
      }
    }

    // --- effects decay ---
    effects.shake = Math.max(0, effects.shake - dt * 2.2);
    effects.flash = Math.max(0, effects.flash - dt * 2.5);
    for (let i = feathers.length - 1; i >= 0; i -= 1) {
      const f = feathers[i];
      f.age += dt;
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      f.vy += 620 * dt;
      f.rot += f.vr * dt;
      if (f.age > f.life) feathers.splice(i, 1);
    }
    for (let i = dust.length - 1; i >= 0; i -= 1) {
      const d = dust[i];
      d.age += dt;
      if (d.age > d.life) dust.splice(i, 1);
    }

    if (!attract) spawnAhead();
    return events;
  }

  reset();
  return { state, reset, step };
}
