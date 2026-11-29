# SILAT ARENA: GARUDA vs KOMODO

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/Maranatha99/best-two-player-fighting-game-20261129-1200/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/Maranatha99/best-two-player-fighting-game-20261129-1200/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

Entry for make.fun bounty **best-two-player-fighting-game-20261129-1200** ("Make the best two-player fighting game", $100 in USDC, 50 places paid). Use the referral code `s11m3687` on make.fun.

**SILAT ARENA: GARUDA vs KOMODO** is an original two-player fighting game set in an Indonesian arena at sunset: Garuda, the golden-winged pendekar, faces Komodo, the green-scaled pendekar, on a woven mat before a temple. Two fighters on one screen, health bars, a 60-second timer, best-of-3 rounds, three moves each with different reach and recovery, blocking with chip damage, hitstop, hit sparks, screen shake, and a K.O. banner. The engine is written from scratch in plain JavaScript — no library and no network request.

## How to play

Serve the game locally and open it in desktop Chrome:

```sh
node serve.ts
# open http://localhost:8080
```

- **Player 1 — Garuda** — A/D move, W jump, F punch (fast, short), G kick (longer, harder), H jurus special (lunging, biggest damage, 3s cooldown), S block.
- **Player 2 — Komodo** — Arrow Left/Right move, Arrow Up jump, `,` punch, `.` kick, `/` jurus special, Arrow Down block.
- Blocking absorbs hits with small chip damage. Win 2 rounds to take the match. A round ends with a K.O. banner (or on time, to the fighter with more health) and the match ends with a winner screen.
- Mouse: click (or press Space) to start and to restart after a match. P pauses.
