// Drawing only: the world's state and the current screen in, pixels out. The 1280x720
// playfield is scaled to fit the window and centred. Autumn palette: warm oranges, deep
// reds, golden browns. Everything is drawn flat and readable: the turkey is fat and
// expressive, the farmer looms behind with a pitchfork, hazards read at a glance.

import { FIELD, FONT, FARMER, HAZARD, PALETTE, STAGE_LENGTHS, TOTAL_DISTANCE, TURKEY } from './config.js';
import { stageIndexAt } from './stages.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';
export const SCREEN_ESCAPED = 'escaped';

const PANEL = { width: 640, top: 150, line: 36, bottom: 76 };

function cachedLabel(prefix) {
  let value = -1;
  let text = '';
  return function label(next) {
    if (next !== value) {
      value = next;
      text = prefix + next;
    }
    return text;
  };
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const scoreLabel = cachedLabel('Score ');
  const stageLabel = cachedLabel('Stage: ');
  const finalLabel = cachedLabel('Corn earned: ');

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align, bold) {
    const key = (bold ? 'b' : '') + size;
    if (!fonts.has(key)) fonts.set(key, `${bold ? 'bold ' : ''}${size}px ${FONT}`);
    context.font = fonts.get(key);
    context.fillStyle = color;
    context.textAlign = align;
    context.fillText(value, x, y);
  }

  function roundRect(x, y, w, h, r) {
    context.beginPath();
    context.moveTo(x + r, y);
    context.arcTo(x + w, y, x + w, y + h, r);
    context.arcTo(x + w, y + h, x, y + h, r);
    context.arcTo(x, y + h, x, y, r);
    context.arcTo(x, y, x + w, y, r);
    context.closePath();
  }

  // ---------- scenery ----------

  function drawSkyAndGround(state) {
    const stage = stageIndexAt(state.distance);
    const kitchen = stage === 2;
    const grad = context.createLinearGradient(0, 0, 0, FIELD.groundY);
    if (kitchen) {
      grad.addColorStop(0, PALETTE.skyKitchenTop);
      grad.addColorStop(1, PALETTE.skyKitchenBottom);
    } else {
      grad.addColorStop(0, PALETTE.skyTop);
      grad.addColorStop(1, PALETTE.skyBottom);
    }
    context.fillStyle = grad;
    context.fillRect(0, 0, FIELD.width, FIELD.groundY);
    if (!kitchen) {
      context.fillStyle = PALETTE.sun;
      context.beginPath();
      context.arc(1050, 130, 64, 0, Math.PI * 2);
      context.fill();
    }

    // Ground band, per stage.
    const groundGrad = context.createLinearGradient(0, FIELD.groundY, 0, FIELD.height);
    const tops = [PALETTE.groundGrass, PALETTE.groundBarn, PALETTE.floorTileDark];
    const bottoms = [PALETTE.groundGrassDark, PALETTE.groundBarnDark, PALETTE.floorTile];
    groundGrad.addColorStop(0, tops[stage]);
    groundGrad.addColorStop(1, bottoms[stage]);
    context.fillStyle = groundGrad;
    context.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
    context.fillStyle = 'rgba(0,0,0,0.18)';
    context.fillRect(0, FIELD.groundY, FIELD.width, 8);

    // Scroll markers: grass tufts, fence posts or floor tiles, moving with the world.
    const scroll = state.distance % 160;
    if (stage < 2) {
      context.fillStyle = kitchen ? PALETTE.floorTile : 'rgba(0,0,0,0.15)';
      for (let x = -scroll; x < FIELD.width + 160; x += 160) {
        if (stage === 1) {
          context.fillRect(x, FIELD.groundY + 26, 10, 46);
          context.fillRect(x + 70, FIELD.groundY + 40, 10, 32);
        } else {
          context.beginPath();
          context.ellipse(x + 40, FIELD.groundY + 18, 26, 9, 0, 0, Math.PI * 2);
          context.fill();
        }
      }
    } else {
      context.fillStyle = PALETTE.floorTile;
      for (let x = -scroll; x < FIELD.width + 160; x += 80) {
        context.fillRect(x, FIELD.groundY + 20, 70, 14);
        context.fillRect(x + 40, FIELD.groundY + 52, 70, 14);
      }
    }

    // Stage backdrop: barn silhouettes, then a kitchen wall with shelves.
    if (stage === 0) {
      context.fillStyle = PALETTE.barnRed;
      roundRect(60, FIELD.groundY - 220, 260, 220, 8);
      context.fill();
      context.fillStyle = PALETTE.barnDark;
      context.beginPath();
      context.moveTo(40, FIELD.groundY - 220);
      context.lineTo(190, FIELD.groundY - 300);
      context.lineTo(340, FIELD.groundY - 220);
      context.closePath();
      context.fill();
      context.fillStyle = PALETTE.woodDark;
      roundRect(150, FIELD.groundY - 130, 80, 130, 4);
      context.fill();
    } else if (stage === 1) {
      context.fillStyle = PALETTE.barnRed;
      roundRect(780, FIELD.groundY - 190, 300, 190, 8);
      context.fill();
      context.fillStyle = PALETTE.barnDark;
      context.beginPath();
      context.moveTo(760, FIELD.groundY - 190);
      context.lineTo(930, FIELD.groundY - 262);
      context.lineTo(1100, FIELD.groundY - 190);
      context.closePath();
      context.fill();
      context.fillStyle = PALETTE.hay;
      roundRect(120, FIELD.groundY - 60, 140, 60, 10);
      context.fill();
    } else {
      context.fillStyle = 'rgba(20,14,20,0.55)';
      context.fillRect(0, 0, FIELD.width, FIELD.groundY - 260);
      context.fillStyle = PALETTE.woodDark;
      context.fillRect(80, 120, 420, 16);
      context.fillRect(760, 120, 420, 16);
      // Pots on the shelves.
      context.fillStyle = PALETTE.pot;
      [140, 220, 320].forEach((x) => { roundRect(x, 88, 52, 32, 6); context.fill(); });
      [830, 930, 1050].forEach((x) => { roundRect(x, 88, 52, 32, 6); context.fill(); });
      // Hanging knives.
      context.strokeStyle = PALETTE.knife;
      context.lineWidth = 5;
      [420, 640, 900].forEach((x) => {
        context.beginPath();
        context.moveTo(x, 0);
        context.lineTo(x, 60);
        context.stroke();
        context.fillStyle = PALETTE.knife;
        roundRect(x - 10, 60, 20, 40, 4);
        context.fill();
      });
    }
  }

  // ---------- actors ----------

  /** The turkey: plump body, four-colour tail fan, flapping wings, panic eyes, squash and stretch. */
  function drawTurkey(state) {
    const t = state.turkey;
    const cx = t.x + t.width / 2;
    const base = t.y + t.height;
    const squash = 1 + t.squash * 0.55;
    const stretch = 1 - t.squash * 0.3;
    const ducked = t.ducking;
    const bodyW = (ducked ? 78 : 58) * stretch;
    const bodyH = (ducked ? 34 : 58) * squash;
    const bob = t.onGround ? Math.sin(state.time * 11) * 3 : 0;

    context.save();
    if (t.invulnerable > 0 && Math.floor(t.invulnerable * 12) % 2 === 0) context.globalAlpha = 0.35;

    // Tail fan behind the body.
    const tailR = bodyW * 0.95;
    for (let i = 0; i < 4; i += 1) {
      context.fillStyle = PALETTE.turkeyTail[i];
      const angle = Math.PI + 0.18 + i * 0.16;
      context.beginPath();
      context.moveTo(cx, base - bodyH * 0.45);
      context.arc(cx, base - bodyH * 0.45, tailR - i * 9, angle - 0.09, angle + 0.09);
      context.closePath();
      context.fill();
    }

    // Body.
    context.fillStyle = PALETTE.turkeyBody;
    context.beginPath();
    context.ellipse(cx, base - bodyH / 2 - 2 + bob * 0.3, bodyW * 0.52, bodyH * 0.62, 0, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.turkeyDark;
    context.beginPath();
    context.ellipse(cx, base - bodyH / 2 - 2 + bob * 0.3, bodyW * 0.52, bodyH * 0.62, 0, Math.PI * 0.9, Math.PI * 1.9);
    context.fill();

    // Wing, flapping harder mid-air.
    const flap = Math.sin(t.wingFlap) * (t.onGround ? 0.25 : 0.7);
    context.fillStyle = PALETTE.turkeyDark;
    context.save();
    context.translate(cx - bodyW * 0.1, base - bodyH * 0.5);
    context.rotate(-0.5 + flap);
    context.beginPath();
    context.ellipse(0, 0, bodyW * 0.42, bodyH * 0.24, 0, 0, Math.PI * 2);
    context.fill();
    context.restore();

    // Head and neck forward of the body.
    const headX = cx + bodyW * 0.42;
    const headY = base - bodyH - 12 + bob;
    context.fillStyle = PALETTE.turkeyHead;
    context.beginPath();
    context.ellipse(cx + 4, base - bodyH * 0.62, bodyW * 0.16, bodyH * 0.2, -0.5, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.turkeyHead;
    context.beginPath();
    context.arc(headX, headY, 11, 0, Math.PI * 2);
    context.fill();
    // Beak and wattle.
    context.fillStyle = PALETTE.beak;
    context.beginPath();
    context.moveTo(headX + 9, headY - 3);
    context.lineTo(headX + 24, headY + 1);
    context.lineTo(headX + 9, headY + 5);
    context.closePath();
    context.fill();
    context.fillStyle = PALETTE.wattle;
    context.beginPath();
    context.ellipse(headX + 8, headY + 11, 4, 7, 0.3, 0, Math.PI * 2);
    context.fill();
    // Panic eye: big white, small darting pupil.
    const eyeDart = Math.sin(state.time * 9) * 2;
    context.fillStyle = PALETTE.eyeWhite;
    context.beginPath();
    context.arc(headX + 3, headY - 3, 5.5, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.pupil;
    context.beginPath();
    context.arc(headX + 4 + eyeDart, headY - 3, 2.6, 0, Math.PI * 2);
    context.fill();

    // Legs.
    if (!ducked) {
      context.strokeStyle = PALETTE.beak;
      context.lineWidth = 4;
      const stride = t.onGround ? Math.sin(state.time * 14) * 7 : 4;
      context.beginPath();
      context.moveTo(cx - 8, base - 10);
      context.lineTo(cx - 8 + stride, base);
      context.moveTo(cx + 8, base - 10);
      context.lineTo(cx + 8 - stride, base);
      context.stroke();
    }

    // Sweat drop when the farmer is close.
    if (state.farmer.gap < 180) {
      context.fillStyle = 'rgba(120,190,255,0.85)';
      context.beginPath();
      context.ellipse(headX + 14, headY - 16 + Math.sin(state.time * 7) * 3, 3.4, 5.5, 0, 0, Math.PI * 2);
      context.fill();
    }
    context.restore();
  }

  /** The farmer: denim overalls, red shirt, straw hat, pitchfork. Bigger when closer — he looms. */
  function drawFarmer(state) {
    const f = state.farmer;
    const gap = f.gap;
    if (gap > FARMER.maxGap) return;
    const size = gap < 200 ? 1.12 : 0.96;
    const fx = state.turkey.x - gap - 30;
    const bob = Math.sin(state.time * 9) * 4;
    const base = FIELD.groundY + 6;

    context.save();
    context.translate(fx, base + bob * 0.3);
    context.scale(size, size);

    // Legs.
    context.fillStyle = PALETTE.farmerDenim;
    const stride = Math.sin(state.time * 8) * 10;
    context.fillRect(-16, -66, 14, 66 + stride * 0.4);
    context.fillRect(4, -66, 14, 66 - stride * 0.4);
    context.fillStyle = PALETTE.woodDark;
    context.fillRect(-18, -4 + stride * 0.4, 20, 8);
    context.fillRect(2, -4 - stride * 0.4, 20, 8);
    // Torso: red shirt under denim bib.
    context.fillStyle = PALETTE.farmerShirt;
    roundRect(-22, -130, 44, 70, 8);
    context.fill();
    context.fillStyle = PALETTE.farmerDenim;
    roundRect(-18, -104, 36, 46, 5);
    context.fill();
    // Arms; one swings the pitchfork.
    context.fillStyle = PALETTE.farmerSkin;
    context.fillRect(-30, -122, 12, 44);
    context.fillRect(18, -122, 12, 44);
    // Head.
    context.beginPath();
    context.arc(0, -146, 15, 0, Math.PI * 2);
    context.fill();
    // Straw hat.
    context.fillStyle = PALETTE.farmerHat;
    context.beginPath();
    context.ellipse(0, -156, 30, 9, 0, 0, Math.PI * 2);
    context.fill();
    roundRect(-13, -172, 26, 18, 6);
    context.fill();
    // Angry eye and beard.
    context.fillStyle = '#26170e';
    context.beginPath();
    context.arc(5, -148, 3, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.woodDark;
    context.beginPath();
    context.ellipse(4, -137, 9, 6, 0, 0, Math.PI);
    context.fill();
    // Pitchfork held forward, raised while hunting.
    context.strokeStyle = PALETTE.pitchforkHandle;
    context.lineWidth = 5;
    const forkRaise = f.spottedTimer > 0 ? -18 : 0;
    context.beginPath();
    context.moveTo(34, -60 + forkRaise);
    context.lineTo(34, -132 + forkRaise);
    context.stroke();
    context.strokeStyle = PALETTE.pitchfork;
    context.lineWidth = 4;
    context.beginPath();
    context.moveTo(24, -132 + forkRaise);
    context.lineTo(44, -132 + forkRaise);
    for (const dx of [24, 34, 44]) {
      context.moveTo(dx, -132 + forkRaise);
      context.lineTo(dx, -152 + forkRaise);
    }
    context.stroke();
    context.restore();

    // "!" when he spots the turkey.
    if (f.spottedTimer > 0) {
      text('!', fx + 34 * size, base - 200 * size, 44, PALETTE.danger, 'center', true);
    }
    // Telegraph over the pitchfork throw.
    if (f.pitch && !f.pitch.landed) {
      text('^', state.turkey.x + TURKEY.width / 2, FIELD.groundY - 118, 34, PALETTE.danger, 'center', true);
    }
    if (f.pitch && f.pitch.landed) {
      const px = f.pitch.hitX;
      context.strokeStyle = PALETTE.pitchforkHandle;
      context.lineWidth = 5;
      context.beginPath();
      context.moveTo(px, FIELD.groundY - 44);
      context.lineTo(px + 6, FIELD.groundY);
      context.stroke();
      context.strokeStyle = PALETTE.pitchfork;
      context.lineWidth = 4;
      for (const dx of [-8, 0, 8]) {
        context.beginPath();
        context.moveTo(px + 6 + dx, FIELD.groundY - 44);
        context.lineTo(px + 6 + dx, FIELD.groundY - 64);
        context.stroke();
      }
    }
  }

  // ---------- hazards and pickups ----------

  function drawHazards(state) {
    for (const h of state.hazards) {
      const x = h.x - state.distance + state.turkey.x;
      if (x + h.width < -60 || x > FIELD.width + 80) continue;
      const y = h.y;
      switch (h.kind) {
        case 'jump':
          if (h.type === 'fence') {
            context.fillStyle = PALETTE.wood;
            context.fillRect(x, y + 8, 7, h.height - 8);
            context.fillRect(x + h.width - 7, y + 8, 7, h.height - 8);
            context.fillStyle = PALETTE.woodDark;
            context.fillRect(x - 4, y + 6, h.width + 8, 8);
            context.fillRect(x - 4, y + h.height * 0.55, h.width + 8, 8);
          } else if (h.type === 'trough') {
            context.fillStyle = PALETTE.woodDark;
            roundRect(x, y, h.width, h.height, 5);
            context.fill();
            context.fillStyle = PALETTE.corn;
            roundRect(x + 6, y + 4, h.width - 12, 12, 5);
            context.fill();
          } else {
            // Wheelbarrow: tray + wheel.
            context.fillStyle = PALETTE.wood;
            context.beginPath();
            context.moveTo(x, y + 8);
            context.lineTo(x + h.width - 14, y + 8);
            context.lineTo(x + h.width - 26, y + h.height - 16);
            context.lineTo(x + 12, y + h.height - 16);
            context.closePath();
            context.fill();
            context.fillStyle = PALETTE.woodDark;
            context.fillRect(x + 4, y + h.height - 18, 10, 18);
            context.beginPath();
            context.arc(x + h.width - 18, y + h.height - 10, 12, 0, Math.PI * 2);
            context.fill();
          }
          break;
        case 'hide':
          // Hay bale: golden blocks with dark straps, bush-shaped top.
          context.fillStyle = PALETTE.hay;
          roundRect(x, y, h.width, h.height, 12);
          context.fill();
          context.fillStyle = PALETTE.hayDark;
          for (let s = 10; s < h.height - 6; s += 14) context.fillRect(x + 4, y + s, h.width - 8, 4);
          context.fillStyle = PALETTE.hayDark;
          context.fillRect(x + h.width * 0.28, y, 6, h.height);
          context.fillRect(x + h.width * 0.62, y, 6, h.height);
          break;
        case 'knife':
          // Rolling carving knife: spinning blade with a dark handle, dust behind it.
          context.save();
          context.translate(x + h.width / 2, y + h.height / 2);
          context.rotate(h.roll);
          context.fillStyle = PALETTE.knifeHandle;
          roundRect(-h.width * 0.5, -8, h.width * 0.34, 16, 6);
          context.fill();
          context.fillStyle = PALETTE.knife;
          context.beginPath();
          context.moveTo(-h.width * 0.16, -9);
          context.lineTo(h.width * 0.5, -9);
          context.lineTo(h.width * 0.5, 9);
          context.lineTo(-h.width * 0.16, 9);
          context.closePath();
          context.fill();
          context.fillStyle = PALETTE.knifeEdge;
          context.fillRect(-h.width * 0.16, 4, h.width * 0.66, 5);
          context.restore();
          break;
        case 'oven':
          // Kitchen range with a door; flame flickers from the top while deadly.
          context.fillStyle = PALETTE.oven;
          roundRect(x, y, h.width, h.height, 8);
          context.fill();
          context.fillStyle = PALETTE.ovenDark;
          roundRect(x + 10, y + 40, h.width - 20, h.height - 60, 6);
          context.fill();
          context.fillStyle = PALETTE.danger;
          context.fillRect(x + 14, y + 14, h.width - 28, 14);
          const flameOn = ((state.time + h.phase) % HAZARD.oven.flameCycle) < HAZARD.oven.flameOnFor;
          if (flameOn) {
            for (let i = 0; i < 3; i += 1) {
              const fx2 = x + 22 + i * (h.width - 44) / 2;
              const fh = 26 + Math.sin(state.time * 18 + i * 2) * 8;
              context.fillStyle = PALETTE.flame[i];
              context.beginPath();
              context.moveTo(fx2, y + 6);
              context.quadraticCurveTo(fx2 + 9, y - fh * 0.5, fx2 + 18, y + 6);
              context.closePath();
              context.fill();
            }
          }
          break;
        case 'pot':
          // Stock pot on legs; steam puffs out while deadly.
          context.fillStyle = PALETTE.pot;
          roundRect(x, y + 18, h.width, h.height - 26, 10);
          context.fill();
          context.fillStyle = PALETTE.ovenDark;
          roundRect(x - 6, y + 12, h.width + 12, 12, 6);
          context.fill();
          context.fillRect(x + 10, y + h.height - 8, 10, 8);
          context.fillRect(x + h.width - 20, y + h.height - 8, 10, 8);
          const steamOn = ((state.time + h.phase) % HAZARD.pot.steamCycle) < HAZARD.pot.steamOnFor;
          if (steamOn) {
            context.fillStyle = PALETTE.steam;
            for (let i = 0; i < 3; i += 1) {
              const sx = x + 16 + i * 22;
              const sr = 10 + Math.sin(state.time * 8 + i) * 3;
              context.beginPath();
              context.arc(sx, y - 6 - i * 7, sr, 0, Math.PI * 2);
              context.fill();
            }
          }
          break;
        default:
          break;
      }
    }
  }

  function drawCorns(state) {
    for (const c of state.corns) {
      const x = c.x - state.distance + state.turkey.x;
      if (x < -40 || x > FIELD.width + 40 || c.taken) continue;
      const y = c.y + Math.sin(state.time * 5 + c.x * 0.01) * 4;
      context.fillStyle = PALETTE.cornHusk;
      context.beginPath();
      context.moveTo(x, y + c.size * 0.8);
      context.lineTo(x + c.size * 0.4, y + 2);
      context.lineTo(x + c.size * 0.62, y + c.size * 0.8);
      context.closePath();
      context.fill();
      context.fillStyle = PALETTE.corn;
      context.beginPath();
      context.ellipse(x + c.size * 0.62, y + c.size * 0.45, c.size * 0.34, c.size * 0.48, 0.4, 0, Math.PI * 2);
      context.fill();
    }
  }

  function drawEffects(state) {
    for (const f of state.feathers) {
      const alpha = 1 - f.age / f.life;
      context.save();
      context.globalAlpha = alpha;
      context.translate(f.x, f.y);
      context.rotate(f.rot);
      context.fillStyle = PALETTE.feather;
      context.beginPath();
      context.ellipse(0, 0, 9, 4, 0, 0, Math.PI * 2);
      context.fill();
      context.restore();
    }
    for (const d of state.dust) {
      const t = d.age / d.life;
      context.fillStyle = PALETTE.dust;
      context.globalAlpha = 1 - t;
      context.beginPath();
      context.arc(d.x + t * 18, d.y - t * 12, 5 + t * 12, 0, Math.PI * 2);
      context.fill();
      context.globalAlpha = 1;
    }
  }

  // ---------- HUD and panels ----------

  function drawHud(state) {
    const stage = stageIndexAt(state.distance);
    context.textBaseline = 'top';

    // Top-left: score.
    context.fillStyle = PALETTE.panel;
    roundRect(18, 16, 240, 92, 12);
    context.fill();
    text(scoreLabel(state.score), 34, 28, 30, PALETTE.text, 'left', true);
    text(stageLabel(stageName(stage)), 34, 68, 22, PALETTE.panelEdge, 'left');

    // Top-right: hearts.
    const hearts = 3;
    for (let i = 0; i < hearts; i += 1) {
      const hx = FIELD.width - 44 - i * 40;
      const hy = 30;
      context.fillStyle = i < 3 ? PALETTE.danger : 'rgba(0,0,0,0.35)';
      context.beginPath();
      const s = 16;
      context.moveTo(hx, hy + s * 0.9);
      context.bezierCurveTo(hx - s, hy + s * 0.2, hx - s * 0.5, hy - s * 0.7, hx, hy);
      context.bezierCurveTo(hx + s * 0.5, hy - s * 0.7, hx + s, hy + s * 0.2, hx, hy + s * 0.9);
      context.fill();
    }

    // Bottom: distance-to-freedom progress bar with a turkey marker.
    const barY = FIELD.height - 42;
    const barX = 60;
    const barW = FIELD.width - 120;
    context.fillStyle = 'rgba(0,0,0,0.45)';
    roundRect(barX, barY, barW, 20, 10);
    context.fill();
    const frac = Math.min(1, state.distance / TOTAL_DISTANCE);
    context.fillStyle = PALETTE.panelEdge;
    roundRect(barX + 3, barY + 3, Math.max(6, (barW - 6) * frac), 14, 7);
    context.fill();
    // Kitchen flag at the end.
    context.fillStyle = PALETTE.danger;
    context.fillRect(barX + barW - 4, barY - 12, 4, 26);
    // "FREEDOM" tick marks per stage.
    for (let s = 1; s < 3; s += 1) {
      const fx2 = barX + (barW - 6) * (STAGE_LENGTHS.slice(0, s).reduce((a, b) => a + b, 0) / TOTAL_DISTANCE) + 3;
      context.fillStyle = 'rgba(0,0,0,0.5)';
      context.fillRect(fx2, barY + 2, 3, 16);
    }

    // Farmer proximity warning.
    if (state.farmer.gap < 200 && !state.over) {
      context.fillStyle = state.farmer.gap < 120 ? PALETTE.danger : PALETTE.panelEdge;
      text('HE\'S CLOSE!', FIELD.width / 2, 34, 30, context.fillStyle, 'center', true);
    }
    if (state.hidden) {
      text('HIDING — he lost you!', FIELD.width / 2, 74, 22, PALETTE.good, 'center', true);
    }
  }

  function stageName(index) {
    return ['Farmyard', 'Barnyard', 'Kitchen'][index] ?? 'Farmyard';
  }

  function drawPanel(title, lines, prompt) {
    const height = PANEL.top + lines.length * PANEL.line + PANEL.bottom;
    const x = (FIELD.width - PANEL.width) / 2;
    const y = (FIELD.height - height) / 2 - 20;
    context.fillStyle = PALETTE.panel;
    roundRect(x, y, PANEL.width, height, 18);
    context.fill();
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 3;
    roundRect(x + 4, y + 4, PANEL.width - 8, height - 8, 14);
    context.stroke();
    context.textBaseline = 'alphabetic';
    text(title, FIELD.width / 2, y + 86, 52, PALETTE.text, 'center', true);
    for (let i = 0; i < lines.length; i += 1) {
      text(lines[i], FIELD.width / 2, y + PANEL.top + i * PANEL.line, 22, PALETTE.muted, 'center');
    }
    text(prompt, FIELD.width / 2, y + height - 40, 24, PALETTE.corn, 'center', true);
  }

  const TITLE_LINES = [
    'The farmer wants you for dinner. Run for the woods.',
    'Jump: Space/↑   Duck: ↓/S   Hide: behind hay   Sprint: Shift',
    'Eat corn for points. Dodge ovens, pots, knives.',
  ];
  const PAUSED_LINES = ['The farmer will wait. He is patient.'];
  const CAUGHT_LINES = ['', ''];
  const ESCAPED_LINES = ['', ''];

  /** Paint one frame: the field, then the HUD or a panel for the screen the game is on. */
  function draw(state, screen, best) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = '#1a0f08';
    context.fillRect(0, 0, canvas.width, canvas.height);
    const shakeX = state.effects.shake > 0 ? Math.sin(state.time * 60) * state.effects.shake * 14 : 0;
    const shakeY = state.effects.shake > 0 ? Math.cos(state.time * 53) * state.effects.shake * 10 : 0;
    context.setTransform(view.scale, 0, 0, view.scale, view.x + shakeX * view.scale, view.y + shakeY * view.scale);
    drawSkyAndGround(state);
    drawHazards(state);
    drawCorns(state);
    drawFarmer(state);
    drawTurkey(state);
    drawEffects(state);

    if (state.effects.flash > 0) {
      context.fillStyle = `rgba(229,83,75,${state.effects.flash * 0.5})`;
      context.fillRect(0, 0, FIELD.width, FIELD.height);
    }

    if (screen === SCREEN_TITLE) {
      // The title panel sits over the attract-mode chase; the turkey and farmer stay visible.
      const lines = TITLE_LINES.slice();
      lines.push(`Best score: ${best}`);
      drawPanel('TURKEY ESCAPE', lines, 'Press Space or click to start running');
      return;
    }
    drawHud(state);
    if (screen === SCREEN_PAUSED) drawPanel('Paused', PAUSED_LINES, 'Press P to resume');
    else if (screen === SCREEN_OVER) {
      CAUGHT_LINES[0] = finalLabel(state.cornCount);
      CAUGHT_LINES[1] = `Best score: ${best}`;
      drawPanel('CAUGHT! THANKSGIVING DINNER', CAUGHT_LINES, 'Press Space or click to run again');
    } else if (screen === SCREEN_ESCAPED) {
      ESCAPED_LINES[0] = finalLabel(state.cornCount);
      ESCAPED_LINES[1] = `Best score: ${best}`;
      drawPanel('ESCAPED! YOU ARE FREE!', ESCAPED_LINES, 'Press Space or click to run again');
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
