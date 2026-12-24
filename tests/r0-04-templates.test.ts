import { readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { readText } from './helpers.js';

const founders = ['@ShiftSchedule2026', '@hermers'];

/** The bullets of one markdown section, from its heading to the next heading of any level. */
function bullets(markdown: string, heading: string): string[] {
  const start = markdown.indexOf(`\n${heading}\n`);
  expect(start, heading).toBeGreaterThan(-1);
  const rest = markdown.slice(start + heading.length + 2);
  const end = rest.search(/\n#{1,6} /);
  return (end === -1 ? rest : rest.slice(0, end))
    .split('\n')
    .filter((line) => line.startsWith('- '))
    .map((line) => line.slice(2));
}

const headerLines = [
  /^Release: .+ {2}Epic: .+ {2}Lane: .+ {2}Size: .+$/,
  /^Features: .+ {2}PRD: .+$/,
  /^Blocked by: .+$/,
  /^Blocks: .+$/,
];

/** What is wrong with one ticket file: missing header lines, or criteria named for another ticket. */
function ticketProblems(fileName: string, text: string): string[] {
  const id = fileName.replace(/\.md$/, '');
  const lines = text.split('\n');
  const problems = headerLines
    .filter((pattern, i) => !pattern.test(lines[i + 1] ?? ''))
    .map((pattern) => `header line ${pattern.source} missing`);
  if (!lines[0]?.startsWith(`# ${id} `)) problems.push(`title does not start with "# ${id} "`);
  const criteria = bullets(text, '## Acceptance criteria');
  if (criteria.length === 0) problems.push('no acceptance criteria');
  for (const criterion of criteria) {
    const named = criterion.startsWith(`${id}.AC`) && /^\d+ /.test(criterion.slice(id.length + 3));
    if (!named) problems.push(`criterion "${criterion}"`);
  }
  return problems;
}

describe('R0-04 Ticket and pull request templates', () => {
  it('R0-04.AC1 docs/tickets/TEMPLATE.md is the ticket format in CLAUDE.md, Decisions needed included', () => {
    const format = /\n## Ticket format\n[\s\S]*?\n```\n([\s\S]*?)```\n/.exec(readText('CLAUDE.md'));
    expect(format?.[1]).toContain('## Decisions needed');
    expect(readText('docs/tickets/TEMPLATE.md')).toBe(format?.[1]);
  });

  it('R0-04.AC2 the pull request template has Ticket, What changed, criteria tests, proposed tickets and the checklist', () => {
    const template = readText('.github/pull_request_template.md');
    const headings = template.split('\n').filter((line) => line.startsWith('## '));
    expect(headings).toEqual([
      '## Ticket',
      '## What changed',
      '## Acceptance criteria and their tests',
      '## Proposed new tickets',
      '## Review checklist',
    ]);
    // One line per criterion ID, in the form the test names use.
    expect(bullets(template, '## Acceptance criteria and their tests')).toEqual([
      '<ID>.AC1 tested by `<test file>`: <test name>',
    ]);
  });

  it('R0-04.AC3 the checklist has a box for each Definition of done line and each forbidden pattern', () => {
    const checklist = bullets(readText('.github/pull_request_template.md'), '## Review checklist');
    const done = bullets(readText('CLAUDE.md'), '## Definition of done');
    const forbidden = bullets(readText('docs/PRD.md'), '### Patterns this project forbids');
    expect(done).toHaveLength(5);
    expect(forbidden).toHaveLength(11);
    expect(checklist).toEqual([...done, ...forbidden].map((line) => `[ ] ${line}`));
  });

  it('R0-04.AC4 CODEOWNERS requests both founders on migrations, contracts, docs, CLAUDE.md and auth code', () => {
    const rules = readText('.github/CODEOWNERS')
      .split('\n')
      .filter((line) => line.trim() !== '' && !line.startsWith('#'))
      .map((line) => line.split(/\s+/));
    // Every rule names both founders, so whichever rule matches last still requests both.
    for (const [, ...owners] of rules) expect(owners).toEqual(founders);
    expect(rules.map(([path]) => path)).toEqual(
      expect.arrayContaining([
        '/packages/db/migrations/',
        '/packages/contracts/',
        '/docs/',
        '/CLAUDE.md',
        'auth/',
        'permissions/',
      ]),
    );
  });

  describe('R0-04.AC5 every ticket has its header lines and criteria named for it', () => {
    // A literal path (the root Vitest runs from the repository root) keeps the fs lint rule quiet.
    const tickets = readdirSync('docs/tickets').filter(
      (name) => name.endsWith('.md') && name !== 'TEMPLATE.md' && name !== 'README.md',
    );

    it.each(tickets)('R0-04.AC5 %s', (name) => {
      expect(ticketProblems(name, readText(`docs/tickets/${name}`))).toEqual([]);
    });

    const good = [
      '# R0-99 A ticket',
      'Release: 0  Epic: 0.1  Lane: B  Size: S',
      'Features: none  PRD: 22',
      'Blocked by: none',
      'Blocks: none',
      '',
      '## Acceptance criteria',
      '- R0-99.AC1 Something testable.',
      '',
      '## Out of scope',
      '- Other things.',
    ];

    it('R0-04.AC5 passes a well-formed ticket', () => {
      expect(ticketProblems('R0-99.md', good.join('\n'))).toEqual([]);
    });

    it('R0-04.AC5 fails a ticket missing a header line', () => {
      const noBlocks = good.filter((line) => !line.startsWith('Blocks:'));
      expect(ticketProblems('R0-99.md', noBlocks.join('\n'))).not.toEqual([]);
      const noLane = good.map((line) => line.replace('  Lane: B', ''));
      expect(ticketProblems('R0-99.md', noLane.join('\n'))).not.toEqual([]);
    });

    it('R0-04.AC5 fails a criterion whose ID does not match the file name', () => {
      const wrongId = good.map((line) => line.replace('R0-99.AC1', 'R0-98.AC1'));
      expect(ticketProblems('R0-99.md', wrongId.join('\n'))).toEqual([
        'criterion "R0-98.AC1 Something testable."',
      ]);
    });
  });
});
