'use client';
import { type ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { ApiError } from './api';
import { connection, useConnection } from './connection';
import { t } from './resources/t';
import { FailedState, Loading } from './states';

export interface PageDataProps<T> {
  /** Asks the API. Keep it the same function between renders: a new one loads again. */
  load: () => Promise<T>;
  /** The shape of the content, for while it loads. */
  skeleton?: ReactNode;
  children: (data: T) => ReactNode;
}

/**
 * Loads what a page shows, with a state for everything that can go wrong. Not found and no
 * permission replace the whole page, its header included, so they go up to error.tsx.
 */
export function PageData<T>({ load, skeleton, children }: PageDataProps<T>) {
  const [loaded, setLoaded] = useState<{ data: T }>();
  const [failure, setFailure] = useState<{ error: unknown; times: number }>();
  const [busy, setBusy] = useState(true);
  const [long, setLong] = useState(false);
  const latest = useRef(0);
  const area = useRef<HTMLDivElement>(null);
  const { state } = useConnection();

  const attempt = useCallback(async () => {
    const mine = ++latest.current;
    setBusy(true);
    try {
      const data = await load();
      if (mine !== latest.current) return;
      // "Try again" is about to go, so its focus moves to what it loaded.
      if (area.current?.contains(document.activeElement)) area.current.focus();
      setLoaded({ data });
      setFailure(undefined);
      connection.saved(Date.now());
    } catch (error) {
      if (mine !== latest.current) return;
      // The browser is on its way to sign-in: keep loading until it gets there.
      if (error instanceof ApiError && error.code === 'not_signed_in') return;
      setFailure((before) => ({ error, times: (before?.times ?? 0) + 1 }));
    }
    setBusy(false);
  }, [load]);
  const retry = useCallback(() => void attempt(), [attempt]);

  useEffect(() => {
    setLoaded(undefined);
    setFailure(undefined);
    void attempt();
    return () => {
      latest.current++;
      connection.saved(null);
    };
  }, [attempt]);

  // Fresh data as soon as the connection is back.
  useEffect(() => {
    if (state === 'backOnline') void attempt();
  }, [state, attempt]);

  const waiting = !loaded && !failure;
  useEffect(() => {
    if (!waiting) return;
    const timer = setTimeout(() => setLong(true), 10_000);
    return () => {
      clearTimeout(timer);
      setLong(false);
    };
  }, [waiting]);

  const { error } = failure ?? {};
  if (error instanceof ApiError && (error.code === 'not_found' || error.code === 'forbidden')) {
    throw error;
  }

  let announcement = '';
  if (waiting && !long) announcement = t('loading.title');
  else if (failure && !loaded && !busy) {
    const wait = error instanceof ApiError && error.code === 'rate_limited';
    announcement = wait ? t('wait.title') : t(failure.times > 1 ? 'error.again' : 'error.title');
  }

  return (
    <div ref={area} tabIndex={-1} aria-busy={busy} className="outline-none">
      <p role="status" className="sr-only">
        {announcement}
      </p>
      {loaded ? children(loaded.data) : null}
      {waiting ? <Loading>{skeleton}</Loading> : null}
      {waiting && long ? <p role="status">{t('loading.long')}</p> : null}
      {failure && !loaded ? <FailedState error={error} retry={retry} busy={busy} /> : null}
    </div>
  );
}
