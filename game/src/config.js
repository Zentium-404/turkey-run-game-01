// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical area;
// the renderer scales it to the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720, groundY: 600 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** The turkey. The world scrolls past it at run speed; hazards cost the run speed. */
export const TURKEY = {
  width: 58,
  height: 60,
  duckHeight: 34,
  speed: 330,
  sprintBoost: 80,
  jumpVelocity: 780,
  gravity: 2200,
  stumbleSeconds: 1.1,
  invulnerableSeconds: 1.4,
  screenX: 400,
};

/** The farmer trails the turkey by `gap` world pixels; a gap of zero is a catch. */
export const FARMER = {
  startGap: 320,
  minGap: 10,
  maxGap: 400,
  trotSpeed: 300,
  chaseSpeed: 360,
  searchSpeed: 205,
  sprintGain: 60,
  throwCooldown: 4.5,
  pitchSpeed: 520,
};

/** Distance-to-freedom split into three stages, each harder than the last. */
export const TOTAL_DISTANCE = 3600;
export const STAGE_LENGTHS = [1200, 1200, 1200];

export const HAZARD = {
  fence: { width: 28, height: 64, kind: 'jump' },
  trough: { width: 96, height: 36, kind: 'jump' },
  hay: { width: 96, height: 66, kind: 'hide' },
  wheelbarrow: { width: 112, height: 60, kind: 'jump' },
  knife: { width: 56, height: 46, kind: 'knife' },
  oven: { width: 120, height: 132, kind: 'oven', flameCycle: 2.4, flameOnFor: 1.0 },
  pot: { width: 86, height: 78, kind: 'pot', steamCycle: 2.0, steamOnFor: 1.1 },
};

export const CORN = { size: 26, points: 10 };

/** Starting hearts; a hit stumbles the turkey and opens a gap, but the third ends the run. */
export const LIVES = 3;
export const NEAR_MISS_POINTS = 5;

/** New hazards spawn this far ahead of the turkey. */
export const SPAWN = { lead: 1050, gapMin: 330, gapMax: 580, kitchenGapMin: 280, kitchenGapMax: 450 };

export const PALETTE = {
  skyTop: '#f7b267', skyBottom: '#f79d65',
  skyKitchenTop: '#43324a', skyKitchenBottom: '#6b4a58',
  sun: '#ffd98e',
  groundGrass: '#a2672f', groundGrassDark: '#8a5526',
  groundBarn: '#9c6b33', groundBarnDark: '#7f5529',
  floorTile: '#c9a27a', floorTileDark: '#a97f57',
  barnRed: '#a83a32', barnDark: '#7e2b25',
  wood: '#8a5a2b', woodDark: '#6b431f',
  hay: '#e0b153', hayDark: '#c1913a',
  turkeyBody: '#8a5230', turkeyDark: '#6e3f24', turkeyTail: ['#a0522d', '#c96f2e', '#e8a33c', '#f2c94c'],
  turkeyHead: '#b06a3a', beak: '#f2b134', wattle: '#e5534b', eyeWhite: '#fff4e0', pupil: '#26170e',
  farmerSkin: '#e8b48c', farmerDenim: '#4a6390', farmerDenimDark: '#38507a', farmerShirt: '#c9463d',
  farmerHat: '#d9a441', pitchfork: '#9aa2ad', pitchforkHandle: '#7a4a26',
  knife: '#d7dde5', knifeEdge: '#f2f6fa', knifeHandle: '#3d2b1a',
  oven: '#3a3f4a', ovenDark: '#272b34', flame: ['#ffdd55', '#ff9d2e', '#e5532b'],
  pot: '#5a5f6b', steam: 'rgba(240,240,245,0.75)',
  corn: '#f2c94c', cornHusk: '#7fa14a',
  feather: '#e8a33c',
  dust: 'rgba(214,178,124,0.6)',
  panel: 'rgba(38,26,18,0.72)',
  panelEdge: '#e8a33c',
  text: '#fff4e0', muted: '#d8b98f',
  danger: '#e5534b', good: '#8fc15a',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'turkey-escape.best';
