import { describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { MatchingExercise, McqExercise } from '@/content/schema';
import { ExerciseRunner } from '../ExerciseRunner';

const mcq: McqExercise = {
  id: 'mcq-1',
  type: 'mcq',
  prompt: 'Which is a vowel?',
  options: [
    { id: 'a', text: 'A' },
    { id: 'b', text: 'B' },
  ],
  correctOptionId: 'a',
  explanation: 'A is a vowel.',
};

describe('ExerciseRunner', () => {
  it('checks an answer, shows feedback and finishes with a score', async () => {
    const user = userEvent.setup();
    const onFinish = vi.fn();
    render(<ExerciseRunner exercises={[mcq]} title="Test" mode="check" onFinish={onFinish} />);

    await user.click(screen.getByLabelText('A'));
    await user.click(screen.getByRole('button', { name: 'Check answer' }));

    expect(screen.getByText('Correct')).toBeInTheDocument();
    expect(screen.getByText('A is a vowel.')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Finish' }));

    expect(screen.getByText(/100%/)).toBeInTheDocument();
    expect(screen.getByText(/Passed/)).toBeInTheDocument();
    expect(onFinish).toHaveBeenCalledTimes(1);
    expect(onFinish.mock.calls[0][0].score).toBe(100);
  });

  it('shows the model answer, explanation and review link after a wrong answer', async () => {
    const user = userEvent.setup();
    render(
      <ExerciseRunner
        exercises={[mcq]}
        title="Test"
        mode="check"
        reviewLinks={{ 'mcq-1': { href: '/units/unit-1/lessons/test#lesson-check', label: 'Test lesson' } }}
      />,
    );

    await user.click(screen.getByLabelText('B'));
    await user.click(screen.getByRole('button', { name: 'Check answer' }));
    await user.click(screen.getByRole('button', { name: 'Finish' }));

    expect(screen.getByText(/Your answer:/)).toBeInTheDocument();
    expect(screen.getByText(/Answer:/)).toBeInTheDocument();
    expect(screen.getByText('A is a vowel.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Review Test lesson →' })).toHaveAttribute(
      'href',
      '/units/unit-1/lessons/test#lesson-check',
    );
  });

  it('does not allow checking before an answer is selected', () => {
    render(<ExerciseRunner exercises={[mcq]} title="Test" />);
    expect(screen.getByRole('button', { name: 'Check answer' })).toBeDisabled();
  });

  it('keeps the option order stable while answering and resets it on a retry', async () => {
    const user = userEvent.setup();
    const fiveOptions: McqExercise = {
      id: 'mcq-1',
      type: 'mcq',
      prompt: 'Pick one.',
      options: [
        { id: 'a', text: 'A' },
        { id: 'b', text: 'B' },
        { id: 'c', text: 'C' },
        { id: 'd', text: 'D' },
        { id: 'e', text: 'E' },
      ],
      correctOptionId: 'a',
      explanation: 'A is correct.',
    };

    const optionOrder = () =>
      screen.getAllByRole('radio').map((input) => input.closest('label')?.textContent?.trim() ?? '');

    render(<ExerciseRunner exercises={[fiveOptions]} title="Test" mode="check" />);
    const firstOrder = optionOrder();

    await user.click(screen.getByLabelText('A'));
    expect(optionOrder()).toEqual(firstOrder);

    await user.click(screen.getByRole('button', { name: 'Check answer' }));
    expect(optionOrder()).toEqual(firstOrder);

    await user.click(screen.getByRole('button', { name: 'Finish' }));
    await user.click(screen.getByRole('button', { name: 'Try again' }));

    expect(optionOrder()).not.toEqual(firstOrder);
  });

  it('shuffles matching choices and still grades by the chosen text', async () => {
    const user = userEvent.setup();
    const matching: MatchingExercise = {
      id: 'matching-test',
      type: 'matching',
      prompt: 'Match each item.',
      pairs: [
        { left: 'a', right: 'one' },
        { left: 'b', right: 'two' },
        { left: 'c', right: 'three' },
      ],
      explanation: 'a is one, b is two, c is three.',
    };

    render(<ExerciseRunner exercises={[matching]} title="Test" />);

    const select = screen.getByLabelText('Match for a');
    const options = within(select)
      .getAllByRole('option')
      .map((option) => option.textContent?.trim())
      .filter((option) => option && option !== 'Choose a match');

    expect(options).not.toEqual(['one', 'two', 'three']);

    await user.selectOptions(screen.getByLabelText('Match for a'), 'one');
    await user.selectOptions(screen.getByLabelText('Match for b'), 'two');
    await user.selectOptions(screen.getByLabelText('Match for c'), 'three');
    await user.click(screen.getByRole('button', { name: 'Check answer' }));

    expect(screen.getByText('Correct')).toBeInTheDocument();
  });
});
