'use client';
import { Button, CopyButton, EmptyState, Icon, type IconName, Skeleton } from '@app/ui';
import Link from 'next/link';
import { type ReactNode, useEffect } from 'react';
import { ApiError } from './api';
import { useConnection } from './connection';
import { useErrorReport } from './report-error';
import { useFormat } from './format';
import { t } from './resources/t';

/** `h1` when it replaces the whole page, header and all; `h2` under a page header that stays. */
type Level = 'h1' | 'h2';

// Never an inline function: React would call it, and move the focus, on every render.
const focusTitle = (title: HTMLHeadingElement | null) => title?.focus();

/** What every state below is made of. A title that is the page's own takes focus when it opens. */
function State({
  icon,
  failed = false,
  level,
  title,
  text,
  children,
}: {
  icon: IconName;
  failed?: boolean;
  level: Level;
  title: string;
  text: string;
  children?: ReactNode;
}) {
  return (
    <EmptyState.Root layout="screen">
      <EmptyState.Icon name={icon} tone={failed ? 'failed' : 'default'} />
      <EmptyState.Title
        size="large"
        level={level}
        {...(level === 'h1' ? { tabIndex: -1, ref: focusTitle } : {})}
      >
        {title}
      </EmptyState.Title>
      <EmptyState.Description>{text}</EmptyState.Description>
      {children}
    </EmptyState.Root>
  );
}

function HomeLink() {
  return (
    <EmptyState.Actions>
      <Button variant="primary" nativeButton={false} role="link" render={<Link href="/" />}>
        {t('action.home')}
      </Button>
    </EmptyState.Actions>
  );
}

/** Holds the shape of a page while it loads for the first time. */
export function Loading({ children = <PageSkeleton /> }: { children?: ReactNode }) {
  return <div className="appear-late pt-(--space-gap-group)">{children}</div>;
}

function PageSkeleton() {
  return (
    <div className="flex max-w-(--size-layout-form-max) flex-col gap-(--space-gap-group)">
      <Skeleton />
      <Skeleton shape="block" />
      <Skeleton shape="block" />
      <Skeleton shape="block" />
    </div>
  );
}

interface RetryProps {
  retry: () => void;
  busy?: boolean;
  level?: Level;
}

/** The page's content didn't load. `reference` is what to quote when asking for help. */
export function ErrorState({
  reference,
  offline = false,
  text = t(reference ? 'error.referenceText' : 'error.text'),
  title = t('error.title'),
  retry,
  busy = false,
  level = 'h2',
}: RetryProps & {
  reference?: string | undefined;
  offline?: boolean;
  text?: string;
  title?: string;
}) {
  return (
    <State
      icon={offline ? 'wifi_off' : 'error'}
      failed={!offline}
      level={level}
      title={offline ? t('notLoaded.title') : title}
      text={offline ? t('notLoaded.text') : text}
    >
      <EmptyState.Actions>
        <Button variant="primary" busy={busy} onClick={retry}>
          <Icon name="refresh" />
          {busy ? t('action.retrying') : t('action.retry')}
        </Button>
      </EmptyState.Actions>
      {reference && !offline ? (
        <EmptyState.Reference>
          <span>{t('error.reference', { reference })}</span>
          <CopyButton
            value={reference}
            label={t('error.copy')}
            copiedLabel={t('error.copied')}
            copiedMessage={t('error.copiedMessage')}
          />
        </EmptyState.Reference>
      ) : null}
    </State>
  );
}

/**
 * Too many requests. Says how long to wait and the clock time, never a countdown, then loads by
 * itself (design-system.md, decision 42).
 */
function WaitState({ retryAt, retry, ...props }: RetryProps & { retryAt: number }) {
  const format = useFormat();
  useEffect(() => {
    const timer = setTimeout(retry, retryAt - Date.now());
    return () => clearTimeout(timer);
  }, [retry, retryAt]);
  const minute = 60_000;
  return (
    <State
      icon="info"
      level={props.level ?? 'h2'}
      title={t('wait.title')}
      text={t('wait.text', {
        wait: format.wait(retryAt - Date.now()),
        // The next whole minute, so it is never too early.
        time: format.time(Math.ceil(retryAt / minute) * minute),
      })}
    />
  );
}

/** The person's role can't open this part of the product. */
export function NoPermission() {
  return (
    <State
      icon="lock_person"
      level="h1"
      title={t('noPermission.title')}
      text={t('noPermission.text')}
    >
      <HomeLink />
    </State>
  );
}

/**
 * Missing, deleted or not this person's to see: always the same page, which takes nothing from
 * the address or the record, so it never says which.
 */
export function NotFound() {
  useEffect(() => {
    document.title = t('notFound.documentTitle');
  }, []);
  return (
    <State icon="link_off" level="h1" title={t('notFound.title')} text={t('notFound.text')}>
      <HomeLink />
    </State>
  );
}

/** The state that goes with whatever a page or its request threw. Reports it, if it is a fault. */
export function FailedState({ error, ...props }: RetryProps & { error: unknown }) {
  const { state } = useConnection();
  useErrorReport(error);
  if (!(error instanceof ApiError)) return <ErrorState {...props} />;
  switch (error.code) {
    case 'not_found':
      return <NotFound />;
    case 'forbidden':
      return <NoPermission />;
    case 'rate_limited':
      return error.retryAt === undefined ? (
        <ErrorState {...props} title={t('wait.title')} text={t('wait.unknown')} />
      ) : (
        <WaitState {...props} retryAt={error.retryAt} />
      );
    case 'network':
      return <ErrorState {...props} offline={state === 'offline'} />;
    default:
      return <ErrorState {...props} reference={error.requestId} />;
  }
}
