// The fight itself, with no drawing and no browser in it: two fighters, their
// states and moves, gravity and the floor, hit detection, blocking with chip
// damage, hitstop and screen shake, the round clock, best-of-3 rounds and the
// particle bursts a landed blow throws off. step() advances one fixed step and
// returns what happened as bit flags, so the caller can react (announce a K.O.,
// play a banner) without the world knowing about screens.

import {
  FIELD, FIGHTER, FIGHTERS, HITSTOP, HITSTUN, BLOCKSTUN, MOVES,
  ROUND_TIME, ROUNDS_TO_WIN, ROUND_END_PAUSE, MATCH_END_PAUSE, SHAKE, STEP,
} from './config.js';

export const EVENT_HIT = 1;
export const EVENT_KO = 2;
export const EVENT_ROUND = 4;
export const EVENT_MATCH = 8;

export const PHASE_FIGHT = 'fight';
export const PHASE_ROUND_END = 'roundEnd';
export const PHASE_MATCH_END = 'matchEnd';

const STATE_IDLE = 'idle';
const STATE_WALK = 'walk';
const STATE_JUMP = 'jump';
const STATE_ATTACK = 'attack';
const STATE_BLOCK = 'block';
const STATE_HIT = 'hit';
const STATE_KO = 'ko';

const MAX_PARTICLES = 96;

function makeFighter(kind, x, facing) {
  const def = FIGHTERS[kind];
  return {
    kind,
    def,
    x,
    y: FIELD.groundY - FIGHTER.height,
    vx: 0,
    vy: 0,
    width: FIGHTER.width,
    height: FIGHTER.height,
    facing,
    hp: FIGHTER.maxHp,
    roundsWon: 0,
    state: STATE_IDLE,
    stateT: 0,
    stunTime: HITSTUN,
    move: null,
    moveT: 0,
    moveHit: false,
    blocking: false,
    onGround: true,
    specialCooldown: 0,
    flash: 0,
  };
}

export function createWorld(random) {
  const p1 = makeFighter('garuda', 380, 1);
  const p2 = makeFighter('komodo', 836, -1);
  const fighters = [p1, p2];
  const particles = [];
  for (let i = 0; i < MAX_PARTICLES; i += 1) {
    particles.push({ active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, maxLife: 1, size: 4, color: '#ffe066' });
  }
  const state = {
    fighters,
    particles,
    timeLeft: ROUND_TIME,
    round: 1,
    phase: PHASE_FIGHT,
    phaseT: 0,
    roundWinner: -1,
    matchWinner: -1,
    hitstop: 0,
    shake: 0,
    elapsed: 0,
    banner: '',
  };

  function reset() {
    for (let i = 0; i < fighters.length; i += 1) {
      const f = fighters[i];
      const fresh = makeFighter(f.kind, i === 0 ? 380 : 836, i === 0 ? 1 : -1);
      Object.assign(f, fresh);
    }
    for (const p of particles) p.active = false;
    state.timeLeft = ROUND_TIME;
    state.round = 1;
    state.phase = PHASE_FIGHT;
    state.phaseT = 0;
    state.roundWinner = -1;
    state.matchWinner = -1;
    state.hitstop = 0;
    state.shake = 0;
    state.elapsed = 0;
    state.banner = '';
  }

  function resetPositions() {
    const f0 = fighters[0];
    const f1 = fighters[1];
    f0.x = 380; f0.y = FIELD.groundY - FIGHTER.height; f0.vx = 0; f0.vy = 0;
    f1.x = 836; f1.y = FIELD.groundY - FIGHTER.height; f1.vx = 0; f1.vy = 0;
    for (const f of fighters) {
      f.state = STATE_IDLE; f.stateT = 0; f.move = null; f.moveT = 0; f.moveHit = false;
      f.hp = FIGHTER.maxHp; f.blocking = false; f.onGround = true; f.specialCooldown = 0; f.flash = 0;
    }
    for (const p of particles) p.active = false;
    state.timeLeft = ROUND_TIME;
    state.phase = PHASE_FIGHT;
    state.phaseT = 0;
    state.roundWinner = -1;
    state.banner = '';
  }

  function spawnBurst(x, y, count, color, power) {
    let made = 0;
    for (const p of particles) {
      if (made >= count) break;
      if (p.active) continue;
      p.active = true;
      p.x = x;
      p.y = y;
      const angle = random() * Math.PI * 2;
      const speed = (0.4 + random() * 0.6) * power;
      p.vx = Math.cos(angle) * speed;
      p.vy = Math.sin(angle) * speed - power * 0.35;
      p.maxLife = 0.25 + random() * 0.35;
      p.life = p.maxLife;
      p.size = 3 + random() * 6;
      p.color = random() < 0.5 ? color : '#ffffff';
      made += 1;
    }
  }

  function startMove(f, moveName) {
    const move = MOVES[moveName];
    if (moveName === 'special' && f.specialCooldown > 0) return false;
    f.state = STATE_ATTACK;
    f.stateT = 0;
    f.move = moveName;
    f.moveT = 0;
    f.moveHit = false;
    f.vx = f.facing * move.lunge * 2.2;
    if (moveName === 'special') f.specialCooldown = move.cooldown;
    return true;
  }

  function moveTotal(moveName) {
    const m = MOVES[moveName];
    return m.startup + m.active + m.recovery;
  }

  /** The fist or foot box of an attacker mid-swing, in world coordinates. */
  function attackBox(f) {
    const m = MOVES[f.move];
    const reach = m.reach * (f.move === 'punch' ? f.def.punchMul : 1);
    const front = f.facing === 1 ? f.x + f.width : f.x - reach;
    return { x: front, y: f.y + 42, width: reach, height: 46 };
  }

  function boxesOverlap(a, b) {
    return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
  }

  function landHit(attacker, defender, moveName) {
    const m = MOVES[moveName];
    const blocked = defender.blocking && defender.onGround && defender.state !== STATE_HIT;
    const damage = blocked
      ? m.chip
      : Math.round(m.damage * (moveName === 'punch' ? attacker.def.punchMul : 1));
    defender.hp = Math.max(0, defender.hp - damage);
    defender.flash = 0.12;
    const hitX = defender.facing === 1 ? defender.x : defender.x + defender.width;
    const hitY = defender.y + 70;
    if (blocked) {
      defender.state = STATE_HIT;
      defender.stateT = 0;
      defender.stunTime = BLOCKSTUN;
      spawnBurst(hitX, hitY, 8, '#9db8ff', 260);
      state.hitstop = Math.max(state.hitstop, HITSTOP.light);
      state.shake = Math.max(state.shake, SHAKE.light * 0.5);
    } else {
      defender.state = STATE_HIT;
      defender.stateT = 0;
      defender.stunTime = HITSTUN;
      defender.vx = attacker.facing * (moveName === 'special' ? 420 : 260);
      spawnBurst(hitX, hitY, moveName === 'special' ? 26 : 14, moveName === 'special' ? '#ff7a3c' : '#ffe066', moveName === 'special' ? 620 : 420);
      state.hitstop = Math.max(state.hitstop, HITSTOP[moveName] ?? HITSTOP.light);
      state.shake = Math.max(state.shake, SHAKE[moveName] ?? SHAKE.light);
    }
    return defender.hp <= 0;
  }

  function updateFighter(f, foe, input) {
    if (f.state === STATE_KO) return;
    if (f.stateT !== undefined) f.stateT += STEP;
    if (f.flash > 0) f.flash -= STEP;
    if (f.specialCooldown > 0) f.specialCooldown -= STEP;

    // Facing: always turn toward the opponent while free to act.
    if (f.state !== STATE_ATTACK && f.state !== STATE_HIT) {
      f.facing = foe.x + foe.width / 2 >= f.x + f.width / 2 ? 1 : -1;
    }

    if (f.state === STATE_HIT) {
      if (f.stateT >= (f.stunTime ?? HITSTUN)) {
        f.state = STATE_IDLE;
        f.stateT = 0;
        f.vx = 0;
      }
    } else if (f.state === STATE_ATTACK) {
      f.moveT += STEP;
      const m = MOVES[f.move];
      if (f.moveT >= m.startup && f.moveT <= m.startup + m.active && !f.moveHit) {
        if (boxesOverlap(attackBox(f), foe)) {
          f.moveHit = true;
          if (landHit(f, foe, f.move)) endRound(f === p1 ? 0 : 1, true);
        }
      }
      if (f.moveT >= moveTotal(f.move)) {
        f.state = STATE_IDLE;
        f.stateT = 0;
        f.move = null;
        f.vx = 0;
      }
    } else {
      // Free to act: walk, jump, block, or start a move.
      const speed = FIGHTER.walkSpeed * f.def.speedMul;
      f.blocking = !!input.block && f.onGround;
      if (f.blocking) {
        f.state = STATE_BLOCK;
        f.vx = 0;
      } else if (input.jump && f.onGround) {
        f.vy = -FIGHTER.jumpSpeed;
        f.onGround = false;
        f.state = STATE_JUMP;
      } else if (input.move !== 0) {
        f.state = f.onGround ? STATE_WALK : STATE_JUMP;
        f.vx = input.move * speed;
      } else {
        f.state = f.onGround ? STATE_IDLE : STATE_JUMP;
        f.vx = 0;
      }
      if (f.onGround && !f.blocking) {
        if (input.punch) startMove(f, 'punch');
        else if (input.kick) startMove(f, 'kick');
        else if (input.special) startMove(f, 'special');
      }
    }

    // Gravity and the floor.
    if (!f.onGround) {
      f.vy += FIGHTER.gravity * STEP;
      f.y += f.vy * STEP;
      if (f.y >= FIELD.groundY - FIGHTER.height) {
        f.y = FIELD.groundY - FIGHTER.height;
        f.vy = 0;
        f.onGround = true;
        if (f.state === STATE_JUMP) { f.state = STATE_IDLE; f.stateT = 0; }
      }
    }
    f.x += f.vx * STEP;
    // Keep both fighters inside the arena and never overlapping.
    f.x = Math.max(40, Math.min(FIELD.width - 40 - f.width, f.x));
    const overlap = Math.min(f.x + f.width, foe.x + foe.width) - Math.max(f.x, foe.x);
    if (overlap > 0 && Math.abs((f.y + f.height) - (foe.y + foe.height)) < 60) {
      const push = overlap / 2 + 0.5;
      if (f.x + f.width / 2 < foe.x + foe.width / 2) { f.x -= push; foe.x += push; }
      else { f.x += push; foe.x -= push; }
      f.x = Math.max(40, Math.min(FIELD.width - 40 - f.width, f.x));
      foe.x = Math.max(40, Math.min(FIELD.width - 40 - foe.width, foe.x));
    }
  }

  function endRound(winnerIndex, byKo) {
    const winner = fighters[winnerIndex];
    const loser = fighters[1 - winnerIndex];
    winner.roundsWon += 1;
    state.roundWinner = winnerIndex;
    state.banner = byKo ? 'K.O.' : 'TIME';
    loser.state = STATE_KO;
    loser.stateT = 0;
    loser.vx = 0;
    if (winner.roundsWon >= ROUNDS_TO_WIN) {
      state.phase = PHASE_MATCH_END;
      state.matchWinner = winnerIndex;
      state.phaseT = 0;
      state.banner = 'K.O.';
    } else {
      state.phase = PHASE_ROUND_END;
      state.phaseT = 0;
    }
  }

  function nextRound() {
    state.round += 1;
    resetPositions();
  }

  /**
   * One fixed step. `inputs` is [p1, p2] intents from input.js. Returns EVENT_* flags.
   * During hitstop the fighters freeze but particles and the shake still move.
   * With `backdrop` set (the title screen) only time and particles advance: the
   * clock never runs and nobody fights behind the title.
   */
  function step(dt, inputs, backdrop) {
    let events = 0;
    state.elapsed += dt;

    for (const p of particles) {
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) { p.active = false; continue; }
      p.vy += 900 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
    if (state.shake > 0) state.shake = Math.max(0, state.shake - 40 * dt);
    if (backdrop) return events;

    if (state.hitstop > 0) {
      state.hitstop -= dt;
      return events;
    }

    if (state.phase === PHASE_FIGHT) {
      state.timeLeft -= dt;
      updateFighter(p1, p2, inputs[0]);
      updateFighter(p2, p1, inputs[1]);
      if (p1.hp <= 0 || p2.hp <= 0) {
        // landHit already called endRound; just report it.
        events |= EVENT_KO;
      } else if (state.timeLeft <= 0) {
        state.timeLeft = 0;
        const winner = p1.hp === p2.hp ? -1 : p1.hp > p2.hp ? 0 : 1;
        if (winner === -1) {
          // A drawn round: no one scores, replay it.
          state.banner = 'DRAW';
          state.phase = PHASE_ROUND_END;
          state.phaseT = 0;
          state.roundWinner = -1;
        } else {
          endRound(winner, false);
          events |= EVENT_ROUND;
        }
      }
      if (state.phase !== PHASE_FIGHT) events |= state.phase === PHASE_MATCH_END ? EVENT_MATCH : EVENT_ROUND;
    } else if (state.phase === PHASE_ROUND_END) {
      state.phaseT += dt;
      if (state.phaseT >= ROUND_END_PAUSE) {
        if (state.roundWinner === -1) resetPositions();
        else nextRound();
      }
    } else if (state.phase === PHASE_MATCH_END) {
      state.phaseT += dt;
    }
    return events;
  }

  reset();
  return {
    state,
    reset,
    resetPositions,
    step,
    fighters,
    startMove,
    spawnBurst,
    endRound,
    PHASE_FIGHT,
    PHASE_ROUND_END,
    PHASE_MATCH_END,
  };
}
