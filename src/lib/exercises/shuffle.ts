/**
 * Deterministic shuffling for exercise options.
 *
 * The lesson pages are statically rendered and hydrated on the client, so a
 * plain `Math.random()` during render would produce different markup on the
 * server and the client. A seeded Fisher–Yates shuffle keeps the first render
 * identical on both sides and still gives each exercise a stable, varied order.
 */

function hashString(input: string): number {
  let hash = 1779033703 ^ input.length;
  for (let index = 0; index < input.length; index += 1) {
    hash = Math.imul(hash ^ input.charCodeAt(index), 3432918353);
    hash = (hash << 13) | (hash >>> 19);
  }
  hash = Math.imul(hash ^ (hash >>> 16), 2246822507);
  hash = Math.imul(hash ^ (hash >>> 13), 3266489909);
  return (hash ^ (hash >>> 16)) >>> 0;
}

function mulberry32(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let value = Math.imul(state ^ (state >>> 15), 1 | state);
    value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Build the seed used by the UI and by the content audit. Keeping the format in
 * one place makes it possible to verify that the authored order is not what the
 * learner actually sees.
 */
export function shuffleKey(exerciseId: string, part: 'options' | 'matches', attempt = 0): string {
  return `${exerciseId}:${part}:${attempt}`;
}

/**
 * Return a new array in a deterministic pseudo-random order. The input is never
 * mutated, and the same seed always returns the same permutation.
 */
export function shuffleWithSeed<T>(items: readonly T[], seed: string): T[] {
  const result = [...items];
  const random = mulberry32(hashString(seed));

  for (let index = result.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1));
    [result[index], result[swapIndex]] = [result[swapIndex], result[index]];
  }

  return result;
}

/**
 * Shuffle the right-hand side of a matching exercise. If the shuffle happens to
 * reproduce the authored row order, rotate it so the exercise cannot be solved
 * by picking the option in the same position.
 */
export function shuffleMatchingOptions(options: readonly string[], seed: string): string[] {
  const shuffled = shuffleWithSeed(options, seed);
  if (options.length < 2) return shuffled;

  const unchanged = shuffled.every((option, index) => option === options[index]);
  if (!unchanged) return shuffled;

  const [first, ...rest] = shuffled;
  return [...rest, first];
}
