import { describe, expect, it } from 'vitest';
import { shuffleMatchingOptions, shuffleWithSeed } from '../shuffle';

describe('shuffleWithSeed', () => {
  it('returns the same order for the same seed', () => {
    const items = ['a', 'b', 'c', 'd', 'e'];
    expect(shuffleWithSeed(items, 'exercise:options:0')).toEqual(
      shuffleWithSeed(items, 'exercise:options:0'),
    );
  });

  it('keeps every item exactly once and does not mutate the input', () => {
    const items = ['a', 'b', 'c', 'd', 'e'];
    const shuffled = shuffleWithSeed(items, 'another-seed');

    expect([...shuffled].sort()).toEqual([...items].sort());
    expect(items).toEqual(['a', 'b', 'c', 'd', 'e']);
  });

  it('changes the order for a different attempt seed', () => {
    const items = ['a', 'b', 'c', 'd', 'e'];
    expect(shuffleWithSeed(items, 'exercise:options:0')).not.toEqual(
      shuffleWithSeed(items, 'exercise:options:1'),
    );
  });
});

describe('shuffleMatchingOptions', () => {
  it('never returns the authored row order', () => {
    const options = ['morning', 'afternoon', 'evening'];
    for (let attempt = 0; attempt < 20; attempt += 1) {
      const shuffled = shuffleMatchingOptions(options, `matching:${attempt}`);
      expect(shuffled).not.toEqual(options);
      expect([...shuffled].sort()).toEqual([...options].sort());
    }
  });

  it('leaves a single option unchanged', () => {
    expect(shuffleMatchingOptions(['only'], 'seed')).toEqual(['only']);
  });
});
