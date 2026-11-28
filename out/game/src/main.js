// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s steps
// (several in a slow frame, none in a fast one), and the renderer paints what is there. The
// game moves between the title screen, play, pause and the two endings (caught or escaped).
// Sound plays for every jump, hit, pickup and ending.
//
// ?seed=N fixes the run. ?shot=start|play|end (with &seed=N) stages that scene instead of
// running the loop, paints it twice and sets window.__shotReady for a screenshot.

import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import {
  createWorld, EVENT_CAUGHT, EVENT_CORN, EVENT_ESCAPED, EVENT_HIT,
  EVENT_HIDDEN, EVENT_JUMP, EVENT_NEAR_MISS, EVENT_SPOTTED,
} from './world.js';
import { ACTION_CONFIRM, ACTION_PAUSE, createInput } from './input.js';
import { createAudio } from './audio.js';
import {
  createRenderer, SCREEN_ESCAPED, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE,
} from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();
  let hearts = LIVES;

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    hearts = LIVES;
    accumulator = 0;
    screen = SCREEN_PLAY;
    audio.unlock();
    announce(`Running. ${LIVES} hearts. Reach the kitchen's far end to escape.`);
  }

  function endGame(escaped) {
    screen = escaped ? SCREEN_ESCAPED : SCREEN_OVER;
    if (world.state.score > best) {
      best = world.state.score;
      saveBest(best);
    }
    announce(escaped
      ? `Escaped! Corn earned ${world.state.cornCount}. Best ${best}.`
      : `Caught for Thanksgiving. Corn earned ${world.state.cornCount}. Best ${best}.`);
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_CONFIRM) {
      if (screen === SCREEN_TITLE || screen === SCREEN_OVER || screen === SCREEN_ESCAPED) startGame();
      else if (screen === SCREEN_PAUSED) screen = SCREEN_PLAY;
    } else if (actions & ACTION_PAUSE) {
      if (screen === SCREEN_PLAY) screen = SCREEN_PAUSED;
      else if (screen === SCREEN_PAUSED) screen = SCREEN_PLAY;
    }
  }

  function react(events) {
    if (events & EVENT_JUMP) audio.jump();
    if (events & EVENT_CORN) audio.corn();
    if (events & EVENT_NEAR_MISS) audio.nearMiss();
    if (events & EVENT_SPOTTED) audio.spotted();
    if (events & EVENT_HIDDEN) audio.duck();
    if (events & EVENT_HIT) {
      hearts = Math.max(1, hearts - 1);
      audio.hit();
      announce(hearts === 1 ? 'Hit! One heart left.' : `Hit! ${hearts} hearts left.`);
    }
    if (events & EVENT_CAUGHT) audio.caught();
    if (events & EVENT_ESCAPED) audio.escaped();
  }

  function step() {
    if (screen === SCREEN_TITLE) {
      world.step(STEP, { jump: false, duck: false, sprint: false }, true);
      return;
    }
    const events = world.step(STEP, input.read(), false);
    react(events);
    if (world.state.over) {
      endGame(world.state.escaped);
      audio.setSizzle(false);
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    // Sizzle only while a roasting oven is near and the run is live.
    audio.setSizzle(screen === SCREEN_PLAY && !world.state.over
      && world.state.hazards.some((h) => h.kind === 'oven'
        && Math.abs(h.x - world.state.distance - world.state.turkey.x) < 400));
    renderer.draw(world.state, screen, best);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) screen = SCREEN_PAUSED;
  });

  announce('Turkey Escape. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
