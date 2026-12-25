import { once } from 'node:events';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { describe, expect, it } from 'vitest';
import { createFakePasswordCheck, livePasswordCheck } from './breached-passwords.js';

// SHA-1 of "password1234": E6B6A | FBD6D76BB5D2041542D7D2E3FAC5BB05593.
const breached = 'FBD6D76BB5D2041542D7D2E3FAC5BB05593';

/** Answers as the range API does, and says what it was asked. */
async function askedWith(password: string, answer: { status?: number; body?: string }) {
  const asked: { url: string; padding: unknown }[] = [];
  const server = createServer((request, response) => {
    asked.push({ url: request.url ?? '', padding: request.headers['add-padding'] });
    response.writeHead(answer.status ?? 200).end(answer.body);
  }).listen(0, '127.0.0.1');
  await once(server, 'listening');
  const host = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  try {
    const result = await livePasswordCheck({ host, waitMs: 1000 })(password).catch(String);
    return { asked, result };
  } finally {
    server.close();
  }
}

describe('R0-09 breached passwords', () => {
  const list = `0018A45C4D1DEF81644B54AB7F969B88D65:3\r\n${breached}:24\r\n`;

  it('R0-09.AC2 finds a leaked password and sends only 5 characters of its hash', async () => {
    const { asked, result } = await askedWith('password1234', { body: list });
    expect(result).toBe(true);
    expect(asked).toEqual([{ url: '/range/E6B6A', padding: 'true' }]);
  });

  it('R0-09.AC2 accepts one that is not listed, or only there as padding', async () => {
    expect((await askedWith('a long and unusual one', { body: list })).result).toBe(false);
    const padded = { body: `${breached}:0` };
    expect((await askedWith('password1234', padded)).result).toBe(false);
  });

  it('R0-09.AC9 an error names neither the password nor its hash', async () => {
    const { result } = await askedWith('password1234', { status: 503, body: 'down' });
    expect(result).toBe('Error: The breached password list could not be read (Error 503).');
  });

  it('R0-09.AC2 the fake knows password1234', async () => {
    const fake = createFakePasswordCheck();
    expect([await fake('password1234'), await fake('harbour gate lamp')]).toEqual([true, false]);
  });
});
