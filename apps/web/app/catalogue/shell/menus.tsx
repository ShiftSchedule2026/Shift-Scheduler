'use client';
// Example content for the component catalogue (R0-29), not product text. The app's own menu is
// empty until each place arrives with its feature.
import { type CompanyLabels, label, labelPresets, type LabelTerm } from '@app/contracts';
import { AppShellContent, Nav } from '@app/ui';
import type { ReactNode } from 'react';
import { Shell } from '../../../src/shell';

/** A label at the start of a line: "Schedule", "Officers". */
const words = (labels: CompanyLabels, term: LabelTerm, count = 1) =>
  label({ labels }, term, { form: 'sentence', count });

function Example({
  company,
  labels,
  current,
  late,
  children,
}: {
  company: string;
  labels: CompanyLabels;
  current: 'inbox' | 'schedule';
  /** How many people aren't where they should be right now. */
  late?: number;
  children: ReactNode;
}) {
  return (
    <Shell
      company={company}
      navigation={
        <>
          <Nav.Item
            href="#inbox"
            icon="inbox"
            label="Inbox"
            active={current === 'inbox'}
            count={3}
            countLabel="3 unread"
          />
          <Nav.Group label="Planning">
            <Nav.Item
              href="#schedule"
              icon="calendar_month"
              label={words(labels, 'schedule')}
              active={current === 'schedule'}
              {...(late ? { count: late, countLabel: `${late} not where they should be` } : {})}
              countTone="attention"
            />
          </Nav.Group>
          <Nav.Group label="Records">
            <Nav.Item href="#workers" icon="group" label={words(labels, 'worker', 2)} />
            <Nav.Item href="#licences" icon="badge" label="Licences" />
            <Nav.Item href="#sites" icon="location_on" label={words(labels, 'site', 2)} />
          </Nav.Group>
        </>
      }
      settings={<Nav.Item href="#settings" icon="settings" label="Settings" />}
    >
      {children}
    </Shell>
  );
}

export function OwnerShell({ children }: { children: ReactNode }) {
  return (
    <Example company="Harbour Guard Security" labels={labelPresets.security} current="schedule">
      {children}
    </Example>
  );
}

const longLabels: CompanyLabels = {
  ...labelPresets.care,
  schedule: { singular: 'Spa', plural: 'Spas' },
  worker: {
    singular: 'Night residential care worker',
    plural: 'Night residential care workers',
  },
};

export function LongShell({ children }: { children: ReactNode }) {
  return (
    <Example
      company="Meadowbrook Residential and Community Care Services"
      labels={longLabels}
      current="inbox"
      late={120}
    >
      {children}
    </Example>
  );
}

/** Enough to scroll, with something to focus on every line. */
export function Lines() {
  return (
    <AppShellContent className="flex flex-col gap-(--space-gap-group)">
      {Array.from({ length: 40 }, (_, index) => (
        <p key={index} id={`line-${index + 1}`}>
          Line {index + 1}. <a href={`#line-${index + 1}`}>Link to line {index + 1}</a>
        </p>
      ))}
    </AppShellContent>
  );
}
