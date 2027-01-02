import { spawn } from 'node:child_process';
import { once } from 'node:events';

/**
 * Starts `pg_dump`, `pg_restore` or `psql` on the database at `address`, or on none. Its password goes
 * through the environment, because other processes can read a command's arguments.
 */
export function postgresTool(
  tool: 'pg_dump' | 'pg_restore' | 'psql',
  address: string | null,
  args: string[],
  timeoutMinutes = 8,
) {
  // The system's own, not a setting of ours. The tool gets nothing else from our environment.
  const { PATH } = process.env;
  const url = address === null ? null : new URL(address);
  const password = decodeURIComponent(url?.password ?? '');
  if (url) url.password = '';
  const database = url ? ['--no-password', `--dbname=${url.href}`] : [];
  const child = spawn(tool, [...database, ...args], {
    env: {
      PATH,
      PGPASSWORD: password,
      // Without it, `sslmode=verify-full` looks for a certificate file that nobody has.
      ...(url?.searchParams.get('sslmode') === 'verify-full' && { PGSSLROOTCERT: 'system' }),
    },
    timeout: timeoutMinutes * 60_000,
  });
  // Node throws away what nobody has read when the tool ends, unless something listens like this.
  child.stdout.on('readable', () => undefined);
  let said = '';
  child.stderr.on('data', (text) => (said = `${said}${String(text)}`.slice(-500)));
  const closed = once(child, 'close') as Promise<[number | null, string | null]>;
  // Heard below. Until then it must not count as an error that nobody handles.
  closed.catch(() => undefined);

  return {
    stdin: child.stdin,
    /** What it prints. Throws at the end unless it succeeded, so half an answer never passes. */
    output: async function* (): AsyncGenerator<Uint8Array> {
      let cut: Error | undefined;
      try {
        yield* child.stdout;
      } catch (error) {
        cut = error as Error;
      }
      const [code, signal] = await closed;
      if (code !== 0) throw new Error(`${tool} stopped with ${code ?? signal}: ${said.trim()}`);
      if (cut) throw cut;
    },
  };
}
