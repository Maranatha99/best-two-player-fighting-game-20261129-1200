// A tiny seeded generator (xorshift32) so a screenshot seed always replays the
// same fight. The seed is a 32-bit integer; zero is folded to a fixed nonzero
// start so the sequence never degenerates.

export function createRandom(seed) {
  let state = (seed | 0) || 0x9e3779b9;
  return function random() {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return (state >>> 0) / 4294967296;
  };
}
