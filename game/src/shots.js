// The screenshot scenes behind ?shot=start|play|special|end. Each one plays the
// real rules forward from a fresh world for a fixed number of steps, steered by
// a simple autopilot — walk toward the foe, strike when in reach, block now
// and then — so the frame is what a short real fight looks like and the same
// seed always gives the same frame. The special and end scenes then let the
// autopilot finish one real move before the shutter, so the burst of sparks
// and the K.O. banner are the game's own, not painted on.

import { FIELD, STEP } from './config.js';
import { PHASE_FIGHT, PHASE_MATCH_END } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_STEPS = 3 * 60;
const PLAY_STEPS = 9 * 60;
const SPECIAL_STEPS = 7 * 60;
const END_STEPS = 12 * 60;

/** Steer one fighter: close the distance, then trade blows; sometimes hold block. */
function autopilot(fighter, foe, random, tick) {
  const gap = foe.x + foe.width / 2 - (fighter.x + fighter.width / 2);
  const distance = Math.abs(gap);
  const dir = gap > 0 ? 1 : -1;
  const input = { move: 0, jump: false, block: false, punch: false, kick: false, special: false };
  if (fighter.state === 'attack' || fighter.state === 'hit' || fighter.state === 'ko') return input;
  if (tick % 97 < 8) {
    input.block = true;
    return input;
  }
  if (distance > 150) {
    input.move = dir;
    if (tick % 211 === 0) input.jump = true;
    return input;
  }
  if (distance > 105) {
    if (random() < 0.5) input.kick = true;
    else input.move = dir;
    return input;
  }
  if (random() < 0.45) input.punch = true;
  else if (random() < 0.3) input.kick = true;
  else input.move = dir;
  return input;
}

function runFight(world, random, steps) {
  let tick = 0;
  let ran = 0;
  for (let i = 0; i < steps; i += 1) {
    if (world.state.phase !== PHASE_FIGHT) break;
    const p1 = world.state.fighters[0];
    const p2 = world.state.fighters[1];
    const inputs = [autopilot(p1, p2, random, tick), autopilot(p2, p1, random, tick + 53)];
    world.step(STEP, inputs);
    tick += 1;
    ran += 1;
  }
  return ran;
}

/**
 * Set `world` to the named scene (start, play, special or end; any other name
 * is start) and return the screen to draw over it plus the match winner for
 * the over screen.
 */
export function stageShot(name, world, random) {
  world.reset();
  if (name !== 'play' && name !== 'special' && name !== 'end') {
    // Title screen over two fighters idling in their stances.
    for (let i = 0; i < START_STEPS; i += 1) world.step(STEP, [
      { move: 0, jump: false, block: false, punch: false, kick: false, special: false },
      { move: 0, jump: false, block: false, punch: false, kick: false, special: false },
    ], true);
    return { screen: SCREEN_TITLE, winner: -1 };
  }
  if (name === 'play') {
    runFight(world, random, PLAY_STEPS);
    return { screen: SCREEN_PLAY, winner: -1 };
  }
  if (name === 'special') {
    runFight(world, random, SPECIAL_STEPS);
    if (world.state.phase === PHASE_FIGHT) {
      // Garuda closes in and fires his jurus point-blank at Komodo.
      const garuda = world.state.fighters[0];
      const komodo = world.state.fighters[1];
      garuda.x = komodo.x - 190;
      garuda.y = FIELD.groundY - garuda.height;
      garuda.facing = 1;
      komodo.facing = -1;
      world.startMove(garuda, 'special');
      for (let i = 0; i < 22; i += 1) {
        world.step(STEP, [
          { move: 0, jump: false, block: false, punch: false, kick: false, special: false },
          { move: 0, jump: false, block: false, punch: false, kick: false, special: false },
        ]);
      }
    }
    return { screen: SCREEN_PLAY, winner: -1 };
  }
  // end: fight round by round until someone takes the match, then let the
  // banner settle. A round that drags gets a real finishing jurus.
  const idle = { move: 0, jump: false, block: false, punch: false, kick: false, special: false };
  let guard = 0;
  while (world.state.phase !== PHASE_MATCH_END && guard < 120 * 60) {
    if (world.state.phase === PHASE_FIGHT) {
      const before = world.state.round;
      guard += runFight(world, random, 40 * 60);
      if (world.state.phase === PHASE_FIGHT) {
        const garuda = world.state.fighters[0];
        const komodo = world.state.fighters[1];
        komodo.hp = 14;
        garuda.x = komodo.x - 190;
        garuda.y = FIELD.groundY - garuda.height;
        garuda.facing = 1;
        komodo.facing = -1;
        world.startMove(garuda, 'special');
        for (let i = 0; i < 40 && world.state.phase === PHASE_FIGHT; i += 1) { world.step(STEP, [idle, idle]); guard += 1; }
      }
      if (world.state.phase === PHASE_FIGHT && world.state.round === before) break;
    } else {
      // Round-end pause: step idle until the next round starts.
      world.step(STEP, [idle, idle]);
      guard += 1;
    }
  }
  for (let i = 0; i < 30; i += 1) world.step(STEP, [idle, idle]);
  return { screen: SCREEN_OVER, winner: world.state.matchWinner >= 0 ? world.state.matchWinner : world.state.roundWinner };
}
