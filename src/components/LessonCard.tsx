import Link from 'next/link';
import { Badge, type BadgeTone } from '@/components/ui/Badge';
import type { Lesson } from '@/content/schema';
import type { LessonStatus } from '@/lib/progress/types';

const STATUS: Record<LessonStatus, { label: string; icon: string; tone: BadgeTone }> = {
  completed: { label: 'Completed', icon: '✓', tone: 'accent' },
  'in-progress': { label: 'In progress', icon: '◐', tone: 'sun' },
  'not-started': { label: 'Not started', icon: '○', tone: 'neutral' },
};

export type LessonCardData = Pick<
  Lesson,
  'id' | 'slug' | 'unitId' | 'order' | 'title' | 'description' | 'estimatedMinutes'
>;

export function LessonCard({
  lesson,
  available,
  status,
}: {
  lesson: LessonCardData;
  available: boolean;
  status?: LessonStatus;
}) {
  const contentStatus = available ? status : undefined;
  const badge = contentStatus ? STATUS[contentStatus] : undefined;
  const actionLabel =
    contentStatus === 'completed' ? 'Review →' : contentStatus === 'in-progress' ? 'Continue →' : 'Start →';

  const body = (
    <div className="flex h-full flex-col rounded-xl border border-line bg-white p-5 shadow-sm transition-colors hover:border-accent/60">
      <div className="flex items-start justify-between gap-3">
        <div className="text-xs font-bold uppercase tracking-widest text-ink-muted">Lesson {lesson.order}</div>
        {badge ? (
          <Badge tone={badge.tone}>
            <span aria-hidden="true" className="mr-1">
              {badge.icon}
            </span>
            <span>{badge.label}</span>
          </Badge>
        ) : available ? (
          <span
            aria-hidden="true"
            className="h-6 w-24 animate-pulse rounded-full bg-paper-strong"
          />
        ) : (
          <Badge tone="neutral">Draft</Badge>
        )}
      </div>
      <h3 className="mt-2 text-lg font-black text-ink">{lesson.title}</h3>
      <p className="mt-1 flex-1 text-sm leading-relaxed text-ink-muted">{lesson.description}</p>
      <div className="mt-4 flex items-center justify-between text-sm">
        <span className="text-ink-muted">{lesson.estimatedMinutes} min</span>
        {available &&
          (contentStatus ? (
            <span className="font-bold text-accent-strong">{actionLabel}</span>
          ) : (
            <span aria-hidden="true" className="h-4 w-14 animate-pulse rounded bg-paper-strong" />
          ))}
      </div>
    </div>
  );

  if (!available) return <div aria-disabled="true">{body}</div>;

  return (
    <Link href={`/units/${lesson.unitId}/lessons/${lesson.slug}`} className="block h-full">
      {body}
    </Link>
  );
}
