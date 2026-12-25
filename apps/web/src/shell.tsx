'use client';
import { AppShell, Button, OfflineStrip, SignedOutFrame } from '@app/ui';
import { type ReactNode, useEffect } from 'react';
import { connection, useConnection, watchConnection } from './connection';
import { useFormat } from './format';
import { navCookie } from './nav-cookie';
import { t } from './resources/t';

function ConnectionStrip() {
  const { state, savedAt, busy, stillDown } = useConnection();
  const format = useFormat();
  useEffect(watchConnection, []);

  if (state === 'online') return <OfflineStrip state="hidden" />;
  if (state === 'backOnline') return <OfflineStrip state="back">{t('offline.back')}</OfflineStrip>;

  const sentences = [t(`offline.${state}`)];
  if (savedAt !== null) {
    const date = format.date(savedAt);
    const time = format.time(savedAt);
    const today = date === format.date(Date.now());
    sentences.push(
      today ? t('offline.savedToday', { time }) : t('offline.savedEarlier', { date, time }),
    );
  }
  return (
    <OfflineStrip
      state="down"
      announcement={stillDown ? t('offline.still') : null}
      action={
        <Button size="small" busy={busy} onClick={() => void connection.retry()}>
          {busy ? t('offline.checking') : t('action.retry')}
        </Button>
      }
    >
      {sentences.join(' ')}
    </OfflineStrip>
  );
}

const year = 60 * 60 * 24 * 365;

export function Shell({
  company,
  navigation,
  settings,
  defaultNavOpen,
  children,
}: {
  /** Shown once a page knows the person's company (R0-15); a switcher joins it with ACC-08. */
  company?: string;
  /** The places this person can go. Each arrives with its feature, from Release 1. */
  navigation?: ReactNode;
  settings?: ReactNode;
  defaultNavOpen?: boolean | undefined;
  children: ReactNode;
}) {
  return (
    <AppShell
      strip={<ConnectionStrip />}
      company={company}
      navigation={navigation}
      settings={settings}
      defaultNavOpen={defaultNavOpen}
      onNavOpenChange={(open) => {
        document.cookie = `${navCookie}=${open}; path=/; max-age=${year}; samesite=lax`;
      }}
      skipLabel={t('shell.skip')}
      navLabel={t('shell.navigation')}
      toggleLabel={t('shell.toggle')}
      expandLabel={t('shell.expand')}
      collapseLabel={t('shell.collapse')}
    >
      {children}
    </AppShell>
  );
}

export function SignedOutShell({ children }: { children: ReactNode }) {
  return <SignedOutFrame strip={<ConnectionStrip />}>{children}</SignedOutFrame>;
}
