// Boot and the one loop for Silat Arena: input is read every frame, the world
// advances in fixed 1/60 s steps (several in a slow frame, none in a fast one),
// and the renderer paints what is there. The game moves between four screens:
// title, fight, paused and match over. A round that ends shows its banner,
// then the next round starts; a match that ends shows the winner.
//
// ?seed=N fixes the fight's randomness. ?shot=start|play|special|end (with
// &seed=N) stages that scene instead of running the loop, paints it twice and
// sets window.__shotReady for a screenshot.
import { STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_KO, EVENT_MATCH, EVENT_ROUND } from './world.js';
import { ACTION_CONFIRM, ACTION_PAUSE, createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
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

function runShot(name) {
  const scene = stageShot(name, world, createRandom(seed));
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, { winner: scene.winner });
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen changes and each K.O.
  function announce(message) {
    status.textContent = message;
  }

  function startMatch() {
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Bertarung! Garuda melawan Komodo. Ronde 1, 60 detik.');
  }

  function endMatch() {
    screen = SCREEN_OVER;
    const winner = world.state.fighters[world.state.matchWinner];
    announce(`${winner.def.name} memenangkan pertarungan!`);
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) startMatch();
    else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Jeda.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Lanjut bertarung.');
    }
  }

  function step() {
    if (screen === SCREEN_TITLE) {
      // The title screen's backdrop: time passes so the fighters sway, but the
      // round clock never runs behind the title.
      const idle = { move: 0, jump: false, block: false, punch: false, kick: false, special: false };
      world.step(STEP, [idle, idle], true);
      return;
    }
    const intents = input.players();
    const events = world.step(STEP, intents);
    input.clearPresses();
    if (events & EVENT_MATCH) endMatch();
    else if (events & EVENT_KO) announce(`${world.state.fighters[world.state.roundWinner].def.name} K.O. ronde ${world.state.round}!`);
    else if (events & EVENT_ROUND) announce(`Ronde ${world.state.round} selesai.`);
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
    renderer.draw(world.state, screen, { winner: world.state.matchWinner });
  }

  // Leaving the tab pauses a running fight rather than letting the clock run unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Jeda.');
    }
  });

  announce('Silat Arena: Garuda melawan Komodo. Tekan Spasi atau klik untuk mulai.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
