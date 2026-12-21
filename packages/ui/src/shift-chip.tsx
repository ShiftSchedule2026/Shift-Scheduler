'use client';
import type { ComponentProps, ReactNode } from 'react';
import { cx } from './cx.js';
import { Icon, type IconName, Spinner } from './icon.js';
import { type PositionHue, PositionTag } from './position-tag.js';

export type ShiftState = 'published' | 'draft' | 'changed' | 'removed' | 'locked';

/** A short sign on the chip, and the words a screen reader says for it: "+1", "next day". */
export interface Mark {
  sign: string;
  label: string;
}

export interface ShiftChipProps extends Omit<ComponentProps<'button'>, 'aria-label' | 'children'> {
  /** The time range, from the time module in `@app/contracts`: "22:00–06:00". */
  time: string;
  /** For a shift that ends on a later day. */
  nextDay?: Mark;
  position: { name: string; hue: PositionHue };
  /** The person's name, where the row doesn't already say it. */
  person?: string;
  state?: ShiftState;
  /** The state in words, for screen readers: "draft". Shown as an outline or an icon. */
  stateLabel: string;
  problem?: { level: 'blocks' | 'warns'; short: string; full: string };
  /** How many people an open shift still needs. */
  quantity?: Mark | undefined;
  /** Set when the shift has notes: "has notes". Shown as an icon. */
  notesLabel?: string | undefined;
  selected?: boolean;
  /** Saving. A small spinner shows after a second. */
  busy?: boolean;
}

const draft = cx(
  'border-shift-draft-border bg-shift-draft-background-default [border-style:var(--border-style-unconfirmed)]',
  'hover:bg-shift-draft-background-hover active:bg-shift-draft-background-hover',
);
const looks: Record<ShiftState, string> = {
  published: cx(
    'border-transparent bg-shift-published-background-default text-shift-published-text',
    'hover:bg-shift-published-background-hover active:bg-shift-published-background-hover',
  ),
  draft: cx(draft, 'text-shift-draft-text'),
  changed: cx(draft, 'text-shift-draft-text'),
  removed: cx(draft, 'text-shift-removed-text line-through'),
  locked: cx(
    'border-shift-locked-border bg-shift-locked-background text-shift-locked-text',
    '[border-style:var(--border-style-confirmed)]',
  ),
};
const secondLines: Record<ShiftState, string> = {
  published: cx('text-shift-published-text-secondary'),
  draft: cx('text-shift-draft-text-secondary'),
  changed: cx('text-shift-draft-text-secondary'),
  removed: cx('text-shift-removed-text'),
  locked: cx('text-shift-locked-text'),
};

function Signed({ mark, className }: { mark: Mark; className?: string }) {
  return (
    <>
      <span aria-hidden="true" className={cx('shrink-0 tabular', className)}>
        {mark.sign}
      </span>
      <span className={cx('sr-only')}>{mark.label}</span>
    </>
  );
}

type EndSlot = Pick<ShiftChipProps, 'state' | 'quantity' | 'notesLabel' | 'selected' | 'busy'>;

/** One thing only at the end of the second line: the first of these that applies. */
function endSlot(chip: EndSlot): ReactNode {
  if (chip.busy) return <Spinner size="small" late />;
  if (chip.selected) {
    return <Icon name="check" size="small" className={cx('text-shift-selected-icon')} />;
  }
  const stateIcons: Partial<Record<ShiftState, IconName>> = {
    locked: 'lock',
    removed: 'cancel',
    changed: 'change_circle',
  };
  const icon = stateIcons[chip.state ?? 'published'];
  if (icon) return <Icon name={icon} size="small" />;
  if (chip.quantity) return <Signed mark={chip.quantity} />;
  if (chip.notesLabel) return <Icon name="sticky_note_2" size="small" />;
  return null;
}

/**
 * One shift in the schedule. Each message has its own signal and none is colour alone: the outline
 * says draft, the name says the position, and an icon with a word says what is wrong.
 */
export function ShiftChip({
  time,
  nextDay,
  position,
  person,
  state = 'published',
  stateLabel,
  problem,
  quantity,
  notesLabel,
  selected = false,
  busy = false,
  className,
  ...props
}: ShiftChipProps) {
  return (
    <button
      type="button"
      {...props}
      aria-pressed={selected || undefined}
      aria-busy={busy || undefined}
      data-state={state}
      className={cx(
        '@container relative block min-h-(--size-schedule-shift) w-full text-start select-none',
        'rounded-shift border-(length:--border-width-shift) focus-ring',
        'px-[calc(var(--space-inset-shift-x)-var(--border-width-shift))]',
        'py-[calc(var(--space-inset-shift-y)-var(--border-width-shift))]',
        'transition-[background-color,scale] duration-(--duration-hover) ease-feedback',
        'active:scale-(--motion-scale-press)',
        looks[state],
        className,
      )}
    >
      {selected ? (
        <span
          className={cx(
            'absolute -inset-(--border-width-shift) rounded-shift border-shift-selected-border',
            'border-(length:--border-width-selected)',
          )}
        />
      ) : null}
      {/* Read as position, person, time, state, problem; seen with the time first. */}
      <span className={cx('flex flex-col')}>
        <span
          className={cx(
            'flex items-center gap-(--space-gap-tight) type-schedule-detail',
            secondLines[state],
          )}
        >
          <PositionTag hue={position.hue} className={cx('flex-1')}>
            {position.name}
          </PositionTag>
          {endSlot({ state, quantity, notesLabel, selected, busy })}
        </span>
        {person ? (
          <span className={cx('block truncate type-schedule-detail', secondLines[state])}>
            {person}
          </span>
        ) : null}
        <span
          className={cx(
            'order-first flex items-baseline gap-(--space-gap-tight) whitespace-nowrap',
          )}
        >
          <span className={cx('type-schedule-time tabular')}>{time}</span>
          {nextDay ? <Signed mark={nextDay} className={cx('type-schedule-detail')} /> : null}
        </span>
      </span>
      <span className={cx('sr-only')}>{stateLabel}</span>
      {problem ? (
        <span
          className={cx(
            'flex items-center gap-(--space-gap-tight) type-schedule-detail whitespace-nowrap',
            problem.level === 'blocks'
              ? 'text-shift-problem-text-blocks'
              : 'text-shift-problem-text-warns',
          )}
        >
          <Icon
            name={problem.level === 'blocks' ? 'error' : 'warning'}
            size="small"
            className={
              problem.level === 'blocks'
                ? cx('text-shift-problem-icon-blocks')
                : cx('text-shift-problem-icon-warns')
            }
          />
          <span aria-hidden="true" className={cx('@shift-full:hidden')}>
            {problem.short}
          </span>
          <span className={cx('sr-only @shift-full:not-sr-only')}>{problem.full}</span>
        </span>
      ) : null}
      {notesLabel ? <span className={cx('sr-only')}>{notesLabel}</span> : null}
    </button>
  );
}
