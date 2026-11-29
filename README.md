# Duel Pendekar Arena

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/Maranatha99/best-two-player-fighting-game-20261129-1200/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/Maranatha99/best-two-player-fighting-game-20261129-1200/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

Entry for make.fun bounty **best-two-player-fighting-game-20261129-1200** ("Make the best two-player fighting game", $100 in USDC, 50 places paid). Use the referral code `s11m3687` on make.fun.

**Duel Pendekar Arena** is an original two-player fighting game set in an Indonesian arena: two fighters on one screen, health bars, a 60-second timer, best-of-3 rounds, three moves each with different reach and recovery, block with chip damage, hitstop, and a K.O. winner banner. The engine is written from scratch in plain JavaScript — no library and no network request.

## How to play

Serve the game locally and open it in desktop Chrome:

```sh
node serve.ts
# open http://localhost:8080
```

- **Player 1** — A/D move, W jump, F punch, G kick, H special.
- **Player 2** — Arrow keys move/jump, , punch, . kick, / special.
- **Block** — hold S (P1) / Down arrow (P2). Blocking absorbs hits with chip damage.
- Win 2 rounds to take the match. The round ends with a K.O. banner and a winner.
