export function mulberry32(seed) { // deterministic rng, no Math.random in the sim
  let t = seed >>> 0;
  return function() {
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 63);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createRng(seed) {
  const gen = mulberry32(seed);
  return {
    next() {
      return gen();
    },
    range(min, max) {
      return min + gen() * (max - min);
    },
    int(min, max) {
      return Math.floor(min + gen() * (max - min + 1));
    },
    pick(arr) {
      if (!arr || arr.length === 0) return undefined;
      return arr[Math.floor(gen() * arr.length)];
    }
  };
}
