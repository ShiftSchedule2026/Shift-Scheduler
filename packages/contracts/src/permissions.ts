import type { AccessRole } from './company.js';

/**
 * How far a permission reaches for a role:
 * - `company`: every record of the company
 * - `own_sites`: records of the sites the person manages
 * - `own_sites_if_granted`: as `own_sites`, once an admin has given that person the grant
 * - `own_client`: records of the client's sites, with no names
 * - `own`: the person's own records
 * - `own_if_position`: as `own`, while the person holds a position
 */
export type PermissionScope =
  'company' | 'own_sites' | 'own_sites_if_granted' | 'own_client' | 'own' | 'own_if_position';

type RoleScopes = Readonly<Partial<Record<AccessRole, PermissionScope>>>;

const ownerAndAdmin = { owner: 'company', admin: 'company' } as const satisfies RoleScopes;
const andManager = { ...ownerAndAdmin, manager: 'own_sites' } as const satisfies RoleScopes;
const sensitive = {
  ...ownerAndAdmin,
  manager: 'own_sites_if_granted',
  worker: 'own',
} as const satisfies RoleScopes;

/**
 * The permission catalogue: PRD 3's matrix, and the only place that says what a role may do. A role
 * that is not named is refused. An endpoint names its permission with `@Requires` (`apps/api`).
 */
export const permissions = {
  'billing.manage': { owner: 'company' },
  'company.settings': ownerAndAdmin,
  'setup.sites': ownerAndAdmin,
  'setup.clients': ownerAndAdmin,
  'setup.positions': ownerAndAdmin,
  'setup.contracts': ownerAndAdmin,
  /** Not named in the matrix: PRD 5.6 gives it to admins, like positions. */
  'setup.qualifications': ownerAndAdmin,
  'people.edit': andManager,
  /** With drafts. A worker's own published shifts are `shifts.work`. */
  'schedule.view': andManager,
  'schedule.edit': andManager,
  'schedule.publish': andManager,
  /** Open shift, swap, release and time-off requests. */
  'requests.approve': andManager,
  'timesheets.correct': andManager,
  'timesheets.approve': andManager,
  /** Absence reasons and sick leave. */
  'absence.view': sensitive,
  'pay.view': sensitive,
  /** Coverage and hours. */
  'reports.view': { ...andManager, client_viewer: 'own_client' },
  'audit.view': ownerAndAdmin,
  /** Work shifts, clock in and request shifts. */
  'shifts.work': {
    owner: 'own_if_position',
    admin: 'own_if_position',
    manager: 'own_if_position',
    worker: 'own',
  },
} as const satisfies Record<string, RoleScopes>;
export type Permission = keyof typeof permissions;

/** How far `permission` reaches for `role`, or null when the role does not have it. */
export function scopeOf(permission: Permission, role: AccessRole): PermissionScope | null {
  const scopes: RoleScopes = permissions[permission];
  return scopes[role] ?? null;
}
