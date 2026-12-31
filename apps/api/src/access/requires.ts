import type { Permission } from '@app/contracts';
import { Reflector } from '@nestjs/core';

/**
 * The one permission an endpoint needs, from the catalogue in `@app/contracts`:
 * `@Requires('schedule.publish')`. It only declares: nothing is refused until R0-15's guard reads it.
 */
export const Requires = Reflector.createDecorator<Permission>();
