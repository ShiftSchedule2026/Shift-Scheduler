import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  type Permission,
  type PermissionScope,
  accessRoles,
  permissions,
  scopeOf,
} from './index.js';

const readDoc = (name: string) =>
  readFileSync(new URL(`../../../docs/${name}.md`, import.meta.url), 'utf8');
const cellsOf = (row: string) =>
  row
    .split('|')
    .slice(1, -1)
    .map((cell) => cell.trim());

/** Each action of PRD 3's matrix, and the permissions that stand for it. */
const actions: Record<string, Permission[]> = {
  'Manage billing and plan': ['billing.manage'],
  'Edit company settings, labels and rules': ['company.settings'],
  'Create sites, clients, positions, contracts': [
    'setup.sites',
    'setup.clients',
    'setup.positions',
    'setup.contracts',
    'setup.qualifications',
  ],
  'Invite and edit people': ['people.edit'],
  'Build and publish schedules': ['schedule.view', 'schedule.edit', 'schedule.publish'],
  'Approve open shift, swap, release and time-off requests': ['requests.approve'],
  'Correct clock times, approve timesheets': ['timesheets.correct', 'timesheets.approve'],
  'See absence reasons and sick leave': ['absence.view'],
  'See pay rates': ['pay.view'],
  'Coverage and hours reports': ['reports.view'],
  'Audit log': ['audit.view'],
  'Work shifts, clock in, request shifts': ['shifts.work'],
};

const scopes: Record<string, PermissionScope | null> = {
  Yes: 'company',
  No: null,
  'Own sites': 'own_sites',
  'Only if granted': 'own_sites_if_granted',
  'Own only': 'own',
  "Own client's sites, no names": 'own_client',
  'If they hold a position': 'own_if_position',
};

const matrix = (readDoc('PRD').split('### Permission matrix')[1] ?? '')
  .split('### Rules')[0]!
  .split('\n')
  .filter((line) => line.startsWith('| '))
  .map(cellsOf);
const [heading = [], , ...rows] = matrix;

describe('R0-15 permission catalogue', () => {
  it('R0-15.AC5 the catalogue covers every action of the PRD matrix, and nothing else', () => {
    expect(heading).toEqual(['Action', 'Owner', 'Admin', 'Manager', 'Worker', 'Client viewer']);
    expect(rows.map(([action]) => action)).toEqual(Object.keys(actions));
    expect(Object.values(actions).flat().sort()).toEqual(Object.keys(permissions).sort());
  });

  it.each(rows)('R0-15.AC5 each role gets what the PRD says: %s', (action, ...cells) => {
    const expected = cells.map((cell) => {
      expect(scopes).toHaveProperty([cell]);
      // "Yes" on this row is about the worker's own shifts, not everyone's.
      if (cell === 'Yes' && action.startsWith('Work shifts')) return 'own';
      return scopes[cell];
    });
    for (const permission of actions[action] ?? []) {
      expect(accessRoles.map((role) => scopeOf(permission, role))).toEqual(expected);
    }
  });

  it('R0-15.AC5 every permission named in API-CONVENTIONS.md is in the catalogue', () => {
    const named = readDoc('API-CONVENTIONS')
      .split('\n')
      .filter((line) => /^\| `(GET|POST|PATCH|DELETE)/.test(line))
      .flatMap((line) => [...(cellsOf(line)[1] ?? '').matchAll(/`([^`]+)`/g)])
      .map((match) => match[1]);
    expect(named.length).toBeGreaterThan(0);
    for (const name of named) expect(Object.keys(permissions)).toContain(name);
  });
});
