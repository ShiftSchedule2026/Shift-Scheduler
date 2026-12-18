import type { HealthResponse } from '@app/contracts';
import { describe, expectTypeOf, it } from 'vitest';

describe('R0-01 web skeleton', () => {
  it('R0-01.AC5 sees the HealthResponse type exported by @app/contracts', () => {
    expectTypeOf<HealthResponse>().toEqualTypeOf<{ status: 'ok' }>();
  });
});
