import { useSyncExternalStore } from 'react';
import { apiUrl } from './api-url';

export interface ConnectionStatus {
  /** `cantConnect`: this device is online, but the API doesn't answer. */
  state: 'online' | 'offline' | 'cantConnect' | 'backOnline';
  /** When the page on screen last loaded, or null if none of it came from the API. */
  savedAt: number | null;
  /** Checking, because the person pressed "Try again". */
  busy: boolean;
  /** That check found nothing had changed. */
  stillDown: boolean;
}

interface Outside {
  /** Whether this device has a network at all. */
  isOnline: () => boolean;
  /** Whether the API answers. */
  ping: () => Promise<boolean>;
}

const start: ConnectionStatus = { state: 'online', savedAt: null, busy: false, stillDown: false };
/** A drop shorter than this shows nothing (components.md, Offline strip). */
const graceMs = 2000;
const recheckMs = 5000;
/** `duration-toast-visible`. */
const backOnlineMs = 6000;

export function createConnection({ isOnline, ping }: Outside) {
  const listeners = new Set<() => void>();
  let status = start;
  let down = false;
  let grace: ReturnType<typeof setTimeout> | undefined;
  let recheck: ReturnType<typeof setInterval> | undefined;
  let closing: ReturnType<typeof setTimeout> | undefined;

  const set = (change: Partial<ConnectionStatus>) => {
    status = { ...status, ...change };
    for (const listener of listeners) listener();
  };
  const shown = () => status.state === 'offline' || status.state === 'cantConnect';
  const show = () => {
    clearTimeout(closing);
    set({ state: isOnline() ? 'cantConnect' : 'offline' });
  };

  /** Something failed for want of a connection: the browser says so, or a request got no answer. */
  function lost(): void {
    if (!down) {
      down = true;
      grace = setTimeout(show, graceMs);
      recheck = setInterval(() => void check(), recheckMs);
    }
    void check();
  }

  /** Looks once, and clears the message if the connection is back. */
  async function check(): Promise<void> {
    if (!down) return;
    const answered = isOnline() && (await ping()) && isOnline();
    if (!answered) {
      if (shown()) show();
      return;
    }
    down = false;
    clearTimeout(grace);
    clearInterval(recheck);
    if (!shown()) return;
    set({ state: 'backOnline', stillDown: false });
    closing = setTimeout(() => set({ state: 'online' }), backOnlineMs);
  }

  return {
    current: () => status,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    lost,
    check,
    /** "Try again". */
    retry: async () => {
      set({ busy: true, stillDown: false });
      await check();
      set({ busy: false, stillDown: down });
    },
    /** A page put fresh data on screen, or took its data away. */
    saved: (savedAt: number | null) => set({ savedAt }),
  };
}

export const connection = createConnection({
  isOnline: () => navigator.onLine,
  ping: () =>
    fetch(`${apiUrl}/health`, { cache: 'no-store', signal: AbortSignal.timeout(recheckMs) }).then(
      () => true,
      () => false,
    ),
});

/** Starts listening to the browser. The offline strip does this once, for the whole page. */
export function watchConnection(): () => void {
  const back = () => void connection.check();
  if (!navigator.onLine) connection.lost();
  window.addEventListener('offline', connection.lost);
  window.addEventListener('online', back);
  return () => {
    window.removeEventListener('offline', connection.lost);
    window.removeEventListener('online', back);
  };
}

export function useConnection(): ConnectionStatus {
  return useSyncExternalStore(connection.subscribe, connection.current, () => start);
}
