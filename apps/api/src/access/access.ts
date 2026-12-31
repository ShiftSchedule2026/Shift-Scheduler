import type { Permission } from '@app/contracts';

/** Who may call an endpoint. */
export type Access =
  /** Anyone. */
  | { kind: 'public' }
  /** Whoever is signed in, in no company yet or before they choose one. */
  | { kind: 'signed_in' }
  /** A member of the company in `X-Company-Id` whose role has this permission. */
  | { kind: 'company'; permission: Permission };

const key = Symbol('access');

/** Adds to what the endpoint or controller already says, so that saying two things is noticed. */
function says(access: Access): MethodDecorator & ClassDecorator {
  return (target: object, _name?: string | symbol, descriptor?: PropertyDescriptor) => {
    const on = (descriptor?.value ?? target) as object;
    const before = (Reflect.getOwnMetadata(key, on) ?? []) as Access[];
    Reflect.defineMetadata(key, [...before, access], on);
  };
}

/** An endpoint, or a whole controller, that needs no session. */
export const Public = () => says({ kind: 'public' });

/** An endpoint that needs a session and no company. It reads the person with `@CurrentPerson()`. */
export const SignedIn = () => says({ kind: 'signed_in' });

/**
 * The one permission an endpoint needs, from the catalogue in `@app/contracts`:
 * `@Requires('schedule.publish')`. It reads who is calling, and how far the permission reaches for
 * them, with `@CurrentMember()`.
 */
export const Requires = (permission: Permission) => says({ kind: 'company', permission });

/** What an endpoint says, or else its controller. Undefined when that is nothing, or two things. */
export function accessOf(handler: object, controller: object): Access | undefined {
  const said = (Reflect.getMetadata(key, handler) ?? Reflect.getMetadata(key, controller)) as
    Access[] | undefined;
  return said?.length === 1 ? said[0] : undefined;
}
