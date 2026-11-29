// Keyboard and mouse input for two players on one keyboard. Held keys steer
// and block; attack keys fire once per press, so holding a punch does not
// machine-gun it. One-shot presses (start, restart, pause) are queued as flags
// and taken once by the loop, so a press between frames is never lost.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;

// P1: A/D walk, W jump, S block, F punch, G kick, H special.
// P2: arrows walk/jump/block, Comma punch, Period kick, Slash special.
const P1_LEFT = 'KeyA';
const P1_RIGHT = 'KeyD';
const P1_JUMP = 'KeyW';
const P1_BLOCK = 'KeyS';
const P1_PUNCH = 'KeyF';
const P1_KICK = 'KeyG';
const P1_SPECIAL = 'KeyH';
const P2_LEFT = 'ArrowLeft';
const P2_RIGHT = 'ArrowRight';
const P2_JUMP = 'ArrowUp';
const P2_BLOCK = 'ArrowDown';
const P2_PUNCH = 'Comma';
const P2_KICK = 'Period';
const P2_SPECIAL = 'Slash';
const CONFIRM = new Set(['Space', 'Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);

export function createInput(target) {
  const held = new Set();
  const pressed = new Set();
  let actions = 0;

  window.addEventListener('keydown', (event) => {
    if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
      event.preventDefault();
      return;
    }
    if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
      event.preventDefault();
      return;
    }
    if (event.code.startsWith('Arrow')) event.preventDefault();
    held.add(event.code);
    if (!event.repeat) pressed.add(event.code);
  });
  window.addEventListener('keyup', (event) => {
    held.delete(event.code);
  });
  // A key released while the tab is hidden never sends keyup: drop everything on blur.
  window.addEventListener('blur', () => {
    held.clear();
    pressed.clear();
  });
  target.addEventListener('pointerdown', () => {
    actions |= ACTION_CONFIRM;
  });

  function playerInput(left, right, jump, block, punch, kick, special) {
    const move = (held.has(right) ? 1 : 0) - (held.has(left) ? 1 : 0);
    const out = {
      move,
      jump: pressed.has(jump),
      block: held.has(block),
      punch: pressed.has(punch),
      kick: pressed.has(kick),
      special: pressed.has(special),
    };
    return out;
  }

  return {
    /** This frame's intent for both fighters, in P1/P2 order. */
    players() {
      return [
        playerInput(P1_LEFT, P1_RIGHT, P1_JUMP, P1_BLOCK, P1_PUNCH, P1_KICK, P1_SPECIAL),
        playerInput(P2_LEFT, P2_RIGHT, P2_JUMP, P2_BLOCK, P2_PUNCH, P2_KICK, P2_SPECIAL),
      ];
    },
    /** Clear the edge-triggered presses once the world has consumed them. */
    clearPresses() {
      pressed.clear();
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
