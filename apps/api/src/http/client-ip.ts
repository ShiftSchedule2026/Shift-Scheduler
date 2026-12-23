import type { IncomingMessage } from 'node:http';
import { isIP, isIPv6 } from 'node:net';

type Env = Readonly<Record<string, string | undefined>>;

/**
 * Reads the caller's IP address. Behind a proxy that is in the header `CLIENT_IP_HEADER` names,
 * which the proxy must overwrite on every request (R0-03.AC10 checks that Railway does). With
 * none named, no header is believed, so a caller cannot forge an address.
 */
export function clientIpReader(env: Env): (req: IncomingMessage) => string {
  const header = env['CLIENT_IP_HEADER']?.trim().toLowerCase() ?? '';
  return (req) => {
    const named = req.headers[header];
    const address = typeof named === 'string' && isIP(named) ? named : req.socket.remoteAddress;
    return oneCaller(address ?? 'unknown');
  };
}

/** One IPv6 caller usually holds a whole /64 network, so its first 4 groups stand for them. */
function oneCaller(address: string): string {
  const plain = address.replace(/^::ffff:(?=\d+\.)/i, '');
  if (!isIPv6(plain)) return plain;
  const [head = '', tail = ''] = plain.split('%', 1)[0]?.split('::') ?? [];
  const before = head.split(':').filter(Boolean);
  const after = tail.split(':').filter(Boolean);
  const zeros = Array.from({ length: 8 - before.length - after.length }, () => '0');
  const groups = [...before, ...zeros, ...after].slice(0, 4);
  return `${groups.map((group) => Number.parseInt(group, 16).toString(16)).join(':')}::/64`;
}
