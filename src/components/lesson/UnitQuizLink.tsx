'use client';

import Link from 'next/link';
import { useProgress } from '@/lib/progress/useProgress';
import { buttonStyles } from '@/components/ui/Button';

export function UnitQuizLink({
  unitId,
  lessonIds,
  variant = 'secondary',
  label = 'Unit quiz',
}: {
  unitId: string;
  lessonIds: string[];
  variant?: 'primary' | 'secondary';
  label?: string;
}) {
  const { getLessonProgress } = useProgress();
  const completed = lessonIds.filter((lessonId) => getLessonProgress(lessonId).status === 'completed').length;
  const unlocked = completed === lessonIds.length;

  if (!unlocked) {
    return (
      <span
        className="inline-flex items-center justify-center rounded-lg border border-line bg-paper px-4 py-2.5 text-sm font-semibold text-ink-muted"
        title="Complete every lesson to unlock the unit quiz"
      >
        Quiz locked · {completed}/{lessonIds.length}
      </span>
    );
  }

  return (
    <Link href={`/units/${unitId}/quiz`} className={buttonStyles(variant, 'md')}>
      {label}
    </Link>
  );
}
