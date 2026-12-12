import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { getUnit } from '@/content/a1';
import { progressStore } from '@/lib/progress/store';
import { UnitActions } from '../UnitActions';
import { UnitLessons } from '../UnitLessons';

const lessons = getUnit('unit-1')!.lessons;

function renderUnit() {
  return render(
    <>
      <UnitActions unitId="unit-1" lessons={lessons} showQuiz />
      <UnitLessons lessons={lessons} />
    </>,
  );
}

describe('unit progress', () => {
  beforeEach(() => {
    progressStore.reset();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('shows a fresh unit as not started with a start action', () => {
    renderUnit();

    expect(screen.getByRole('progressbar', { name: '0 of 6 lessons complete' })).toBeInTheDocument();
    expect(screen.getAllByText('Not started')).toHaveLength(6);
    expect(screen.queryByText('Completed')).not.toBeInTheDocument();
    expect(screen.queryByText('In progress')).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Start this unit' })).toHaveAttribute(
      'href',
      '/units/unit-1/lessons/sounds-and-spelling',
    );
  });

  it('shows completed and in-progress lessons on a partially complete unit', () => {
    progressStore.completeLesson('sounds-and-spelling');
    progressStore.markLessonStarted('greetings-and-politeness');

    renderUnit();

    expect(screen.getByRole('progressbar', { name: '1 of 6 lessons complete' })).toBeInTheDocument();
    expect(screen.getByText('Completed')).toBeInTheDocument();
    expect(screen.getByText('In progress')).toBeInTheDocument();
    expect(screen.getAllByText('Not started')).toHaveLength(4);
    expect(screen.getByRole('link', { name: 'Continue unit' })).toHaveAttribute(
      'href',
      '/units/unit-1/lessons/greetings-and-politeness',
    );
  });

  it('continues to the most recently active in-progress lesson', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-01-01T10:00:00Z'));
    progressStore.markLessonStarted('names-and-introductions');
    vi.setSystemTime(new Date('2026-01-01T10:01:00Z'));
    progressStore.markLessonStarted('people-and-pronouns');
    vi.useRealTimers();

    renderUnit();

    expect(screen.getAllByText('In progress')).toHaveLength(2);
    expect(screen.getByRole('link', { name: 'Continue unit' })).toHaveAttribute(
      'href',
      '/units/unit-1/lessons/people-and-pronouns',
    );
  });

  it('continues to the first incomplete lesson when nothing is in progress', () => {
    progressStore.completeLesson('sounds-and-spelling');
    progressStore.completeLesson('greetings-and-politeness');

    renderUnit();

    expect(screen.getAllByText('Completed')).toHaveLength(2);
    expect(screen.getByRole('link', { name: 'Continue unit' })).toHaveAttribute(
      'href',
      '/units/unit-1/lessons/names-and-introductions',
    );
  });

  it('shows a review action when every lesson is complete', () => {
    for (const lesson of lessons) {
      progressStore.completeLesson(lesson.id);
    }

    renderUnit();

    expect(screen.getByRole('progressbar', { name: '6 of 6 lessons complete' })).toBeInTheDocument();
    expect(screen.getAllByText('Completed')).toHaveLength(6);
    expect(screen.queryByText('Not started')).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Review unit' })).toHaveAttribute(
      'href',
      '/units/unit-1/lessons/sounds-and-spelling',
    );
  });
});
