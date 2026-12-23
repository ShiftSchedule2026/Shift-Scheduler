import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createConnection } from './connection';

let online = true;
let answers = true;
const make = () =>
  createConnection({ isOnline: () => online, ping: () => Promise.resolve(answers) });
const pass = (ms: number) => vi.advanceTimersByTimeAsync(ms);

beforeEach(() => {
  vi.useFakeTimers();
  online = true;
  answers = true;
});
afterEach(() => {
  vi.useRealTimers();
});

describe('R0-18 connection', () => {
  it('R0-18.AC5 says offline after 2 seconds, well inside the 5 allowed', async () => {
    const connection = make();
    online = false;
    connection.lost();
    await pass(1900);
    expect(connection.current().state).toBe('online');
    await pass(200);
    expect(connection.current().state).toBe('offline');
  });

  it('R0-18.AC5 a drop shorter than 2 seconds shows nothing', async () => {
    const connection = make();
    online = false;
    connection.lost();
    await pass(1000);
    online = true;
    await connection.check();
    await pass(20_000);
    expect(connection.current().state).toBe('online');
  });

  it('R0-18.AC5 coming back says so, then clears', async () => {
    const connection = make();
    online = false;
    connection.lost();
    await pass(3000);
    online = true;
    await connection.check();
    expect(connection.current().state).toBe('backOnline');
    await pass(6000);
    expect(connection.current().state).toBe('online');
  });

  it('R0-18.AC5 finds its own way back when the browser never says it is online', async () => {
    const connection = make();
    answers = false;
    connection.lost();
    await pass(3000);
    expect(connection.current().state).toBe('cantConnect');
    answers = true;
    await pass(5000);
    expect(connection.current().state).toBe('backOnline');
  });

  it('R0-18.AC5 one failed request while the server still answers shows nothing', async () => {
    const connection = make();
    connection.lost();
    await pass(10_000);
    expect(connection.current().state).toBe('online');
  });

  it('R0-18.AC5 a second drop right after coming back shows again, and clears again', async () => {
    const connection = make();
    online = false;
    connection.lost();
    await pass(3000);
    online = true;
    await connection.check();
    online = false;
    connection.lost();
    await pass(7000);
    expect(connection.current().state).toBe('offline');
    online = true;
    await pass(5000);
    expect(connection.current().state).toBe('backOnline');
    await pass(6000);
    expect(connection.current().state).toBe('online');
  });

  it('R0-18.AC5 “Try again” is busy while it checks, and says when nothing changed', async () => {
    const connection = make();
    answers = false;
    connection.lost();
    await pass(3000);
    const retry = connection.retry();
    expect(connection.current()).toMatchObject({ busy: true, stillDown: false });
    await retry;
    expect(connection.current()).toMatchObject({ busy: false, stillDown: true });
  });
});
