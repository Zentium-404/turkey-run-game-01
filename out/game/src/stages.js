// The three stages of the run: what hazards each one spawns and how dense they get.
// A pattern is a list of { type, dx } placed left to right at world x = spawnX + dx;
// corn rows ride along in the gaps the hazards leave free.

import { SPAWN, TOTAL_DISTANCE } from './config.js';

export function stageIndexAt(x) {
  if (x < TOTAL_DISTANCE / 3) return 0;
  if (x < (TOTAL_DISTANCE * 2) / 3) return 1;
  return 2;
}

export function stageName(index) {
  return ['Farmyard', 'Barnyard', 'Kitchen'][index] ?? 'Farmyard';
}

const PATTERNS = [
  // Farmyard: simple jumps, hay to hide behind, a rare loose knife.
  [
    [{ type: 'fence', dx: 0 }],
    [{ type: 'trough', dx: 0 }],
    [{ type: 'hay', dx: 0 }],
    [{ type: 'fence', dx: 0 }, { type: 'corn', dx: 150 }, { type: 'corn', dx: 190 }, { type: 'corn', dx: 230 }],
    [{ type: 'hay', dx: 0 }, { type: 'corn', dx: 170 }, { type: 'fence', dx: 320 }],
    [{ type: 'knife', dx: 0 }],
    [{ type: 'trough', dx: 0 }, { type: 'corn', dx: 160 }],
  ],
  // Barnyard: knives roll in more often, wheelbarrows demand a full jump, hay still saves you.
  [
    [{ type: 'knife', dx: 0 }],
    [{ type: 'wheelbarrow', dx: 0 }, { type: 'corn', dx: 180 }],
    [{ type: 'hay', dx: 0 }, { type: 'knife', dx: 300 }],
    [{ type: 'fence', dx: 0 }, { type: 'fence', dx: 190 }, { type: 'corn', dx: 330 }, { type: 'corn', dx: 370 }],
    [{ type: 'knife', dx: 0 }, { type: 'hay', dx: 260 }],
    [{ type: 'wheelbarrow', dx: 0 }, { type: 'hay', dx: 280 }, { type: 'corn', dx: 420 }],
  ],
  // Kitchen: ovens roast on a cycle, pots vent steam you duck under, knives everywhere.
  [
    [{ type: 'oven', dx: 0 }],
    [{ type: 'pot', dx: 0 }, { type: 'corn', dx: 150 }],
    [{ type: 'knife', dx: 0 }, { type: 'pot', dx: 280 }],
    [{ type: 'oven', dx: 0 }, { type: 'corn', dx: 190 }, { type: 'corn', dx: 230 }, { type: 'pot', dx: 380 }],
    [{ type: 'knife', dx: 0 }, { type: 'knife', dx: 340 }],
    [{ type: 'pot', dx: 0 }, { type: 'oven', dx: 300 }],
  ],
];

/**
 * Pick the next pattern for the stage the turkey is entering, biased by how far into that
 * stage it is (later patterns are meaner). Returns the pattern and the width it spans.
 */
export function nextPattern(stage, progressInStage, random) {
  const table = PATTERNS[Math.min(stage, PATTERNS.length - 1)];
  const meanCut = Math.floor(table.length * (0.35 + progressInStage * 0.65));
  const pool = table.slice(Math.max(0, table.length - Math.max(2, meanCut)));
  const pattern = pool[Math.floor(random() * pool.length)] ?? table[0];
  const span = pattern.reduce((max, item) => Math.max(max, item.dx), 0);
  return { pattern, span };
}

export function nextSpawnGap(stage, random) {
  const min = stage >= 2 ? SPAWN.kitchenGapMin : SPAWN.gapMin;
  const max = stage >= 2 ? SPAWN.kitchenGapMax : SPAWN.gapMax;
  return min + random() * (max - min);
}
