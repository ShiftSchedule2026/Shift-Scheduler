import { describe, expect, it } from 'vitest';
import { envProblems } from './env';

describe('R0-03 startup checks', () => {
  it('R0-03.AC4 names each variable that is wrong and never prints a value', () => {
    const problems = envProblems({
      CATALOGUE_ENABLED: 'hunter2',
      NEXT_PUBLIC_API_URL: 'https://hunter2.example.test/v1',
    });
    expect(problems.map((line) => line.split(' ')[0])).toEqual([
      'CATALOGUE_ENABLED',
      'NEXT_PUBLIC_API_URL',
    ]);
    expect(problems.join()).not.toContain('hunter2');
  });

  it('R0-03.AC4 accepts good and empty values', () => {
    expect(envProblems({ CATALOGUE_ENABLED: '', NEXT_PUBLIC_API_URL: '' })).toEqual([]);
    expect(
      envProblems({ CATALOGUE_ENABLED: 'true', NEXT_PUBLIC_API_URL: 'http://localhost:3001' }),
    ).toEqual([]);
  });
});
