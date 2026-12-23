import { describe, expect, it } from 'vitest';
import { routeOf } from './route-of';

describe('R0-25 the route in an error report', () => {
  it.each([
    ['/', {}, '/'],
    ['/people/42', { id: '42' }, '/people/[id]'],
    ['/invite/a%2Bb%40c.example', { token: 'a%2Bb%40c.example' }, '/invite/[token]'],
    ['/invite/a%20b', { token: 'a b' }, '/invite/[token]'],
    ['/files/a/b', { path: ['a', 'b'] }, '/files/[path]/[path]'],
    ['/broken/%E0%A4%A', { id: '%E0%A4%A' }, '/broken/[id]'],
  ])('R0-25.AC3 %s leaves out what was put in the address', (pathname, params, route) => {
    expect(routeOf(pathname, params)).toBe(route);
  });
});
