// Keyboard (and pointer) input: which actions are held, and one-shot presses queued as bit
// flags so a press between frames is never lost. Jump over fences and rolling knives,
// duck under pot steam, hide behind hay bales, sprint (Shift) to open a gap — sprinting in
// plain sight lets the farmer gain too, so it is a real choice, not a free button.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;

const CONFIRM_KEYS = new Set(['Space', 'Enter']);
const PAUSE_KEYS = new Set(['KeyP', 'Escape']);
const DUCK_KEYS = new Set(['ArrowDown', 'KeyS']);
const SPRINT_KEYS = new Set(['ShiftLeft', 'ShiftRight', 'KeyX']);
const PREVENT_KEYS = new Set(['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);

export function createInput(canvas) {
  const down = new Set();
  let actions = 0;
  let jumpEdge = false;

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    down.add(event.code);
    if (event.code === 'Space' || event.code === 'ArrowUp' || event.code === 'KeyW') jumpEdge = true;
    if (CONFIRM_KEYS.has(event.code)) actions |= ACTION_CONFIRM;
    if (PAUSE_KEYS.has(event.code)) actions |= ACTION_PAUSE;
    if (PREVENT_KEYS.has(event.code)) event.preventDefault();
  });
  window.addEventListener('keyup', (event) => down.delete(event.code));
  window.addEventListener('blur', () => down.clear());
  canvas.addEventListener('pointerdown', () => { actions |= ACTION_CONFIRM; });

  return {
    /** One frame: { jump, duck, sprint }. `jump` is true only on the frame the key went down. */
    read() {
      const frame = {
        jump: jumpEdge,
        duck: down.has('ArrowDown') || down.has('KeyS'),
        sprint: down.has('ShiftLeft') || down.has('ShiftRight') || down.has('KeyX'),
      };
      jumpEdge = false;
      return frame;
    },
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
