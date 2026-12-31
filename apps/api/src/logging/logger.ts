import { AsyncLocalStorage } from 'node:async_hooks';
import { trackError } from '@app/vendors';
import type { LoggerService } from '@nestjs/common';
import { redact } from './redact.js';

export type LogLevel = 'debug' | 'info' | 'warn' | 'error';
export type LogSink = (line: string) => void;

/** What every log line written during a request or a job is tagged with. */
export interface LogContext {
  /** `req_…`, or `job_…` in the worker. */
  requestId: string;
  /** Set by `AccessGuard`, once it is known that the caller belongs to the company. */
  companyCode?: string;
}

export const logContext = new AsyncLocalStorage<LogContext>();

const writeToStdout: LogSink = (line) => {
  process.stdout.write(`${line}\n`);
};

/**
 * Structured JSON logger: one JSON object per line, tagged with the request id
 * (and later the company code), every field passed through the redaction list.
 * Also serves as Nest's own logger, so framework messages are JSON too.
 */
export class JsonLogger implements LoggerService {
  constructor(
    private readonly sink: LogSink = writeToStdout,
    private readonly app: 'api' | 'worker' = 'api',
  ) {}

  write(level: LogLevel, msg: string, fields: Record<string, unknown> = {}): void {
    const context = logContext.getStore();
    const entry = {
      ...(redact(fields) as Record<string, unknown>),
      time: new Date().toISOString(),
      level,
      msg: redact(msg) as string,
      ...(context ?? {}),
    };
    this.sink(JSON.stringify(entry));
  }

  info(msg: string, fields?: Record<string, unknown>): void {
    this.write('info', msg, fields);
  }

  /** An unexpected error, with its stack, scrubbed. It is also reported to error tracking. */
  failure(
    msg: string,
    error: unknown,
    fields: Record<string, unknown> & { job?: string } = {},
  ): void {
    const err =
      error instanceof Error
        ? { name: error.name, message: noValues(error.message), stack: noValues(error.stack) }
        : { value: String(error) };
    this.write('error', msg, { ...fields, err });
    trackError(error, { app: this.app, job: fields.job, ...logContext.getStore() });
  }

  // LoggerService, for Nest's own messages.
  log(message: unknown, ...rest: unknown[]): void {
    this.write('info', String(message), nestFields(rest));
  }
  error(message: unknown, ...rest: unknown[]): void {
    this.write('error', String(message), nestFields(rest));
  }
  warn(message: unknown, ...rest: unknown[]): void {
    this.write('warn', String(message), nestFields(rest));
  }
  debug(message: unknown, ...rest: unknown[]): void {
    this.write('debug', String(message), nestFields(rest));
  }
  verbose(message: unknown, ...rest: unknown[]): void {
    this.write('debug', String(message), nestFields(rest));
  }
}

/** A failed query's error lists its values, such as a password's hash. No pattern would find those. */
function noValues(text = ''): string {
  return text.replace(/\bparams: [\s\S]*?(?=\n\s+at |$)/g, 'params: left out');
}

function nestFields(rest: unknown[]): Record<string, unknown> {
  const strings = rest.filter((item): item is string => typeof item === 'string');
  const source = strings.at(-1);
  return {
    ...(source === undefined ? {} : { source }),
    ...(strings.length > 1 ? { detail: strings.slice(0, -1).join('\n') } : {}),
  };
}
