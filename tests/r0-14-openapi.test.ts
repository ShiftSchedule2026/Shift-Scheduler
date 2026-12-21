import { describe, expect, it } from 'vitest';
import { readText } from './helpers.js';

describe('R0-14 generated OpenAPI document', () => {
  it('R0-14.AC6 CI builds the API and fails when the committed openapi.json differs', () => {
    expect(readText('.github/workflows/ci.yml')).toMatch(
      /- run: pnpm build --filter=@app\/api\n +- run: git diff --exit-code -- apps\/api\/openapi\.json\n/,
    );
  });
});
