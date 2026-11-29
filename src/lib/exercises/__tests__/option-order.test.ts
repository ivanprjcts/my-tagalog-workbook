import { describe, expect, it } from 'vitest';
import { A1_COURSE } from '@/content/a1';
import type { Exercise } from '@/content/schema';
import { shuffleKey, shuffleMatchingOptions, shuffleWithSeed } from '../shuffle';

const allQuestions: Exercise[] = A1_COURSE.units.flatMap((unit) =>
  unit.lessons.flatMap((lesson) => [...lesson.exercises, ...lesson.check.questions]),
);

describe('shuffled option order across the A1 content', () => {
  it('balances the correct answer across single-answer positions', () => {
    const positionCounts = new Map<number, number>();
    let total = 0;

    for (const exercise of allQuestions) {
      if (exercise.type !== 'mcq' && exercise.type !== 'listening') continue;

      const shuffled = shuffleWithSeed(exercise.options, shuffleKey(exercise.id, 'options', 0));
      const position = shuffled.findIndex((option) => option.id === exercise.correctOptionId);
      positionCounts.set(position, (positionCounts.get(position) ?? 0) + 1);
      total += 1;
    }

    expect(total).toBeGreaterThan(0);

    const counts = [...positionCounts.values()];
    const maxShare = Math.max(...counts) / total;
    const firstShare = (positionCounts.get(0) ?? 0) / total;

    expect(maxShare, `positions: ${JSON.stringify(Object.fromEntries(positionCounts))}`).toBeLessThan(0.4);
    expect(firstShare, `first-position share: ${firstShare.toFixed(2)}`).toBeLessThan(0.4);
  });

  it('does not leave any matching exercise in its authored row order', () => {
    const matching = allQuestions.filter((exercise) => exercise.type === 'matching');
    expect(matching.length).toBeGreaterThan(0);

    for (const exercise of matching) {
      const authored = exercise.pairs.map((pair) => pair.right);
      const shuffled = shuffleMatchingOptions(authored, shuffleKey(exercise.id, 'matches', 0));
      expect(shuffled, exercise.id).not.toEqual(authored);
    }
  });
});
