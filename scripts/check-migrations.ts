// CI check on a pull request's migrations (docs/TECHNICAL-DECISIONS.md, Database migrations):
// at most one, named and numbered correctly, nothing already on main touched, and nothing
// the running code would trip over unless it is an approved contract migration.
// Usage: node scripts/check-migrations.ts <base ref> [pull request facts, as JSON from `gh pr view`]
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

interface PullRequest {
  author: { login: string };
  headRefOid: string;
  labels: { name: string }[];
  reviews: { author: { login: string }; state: string; commit: { oid: string } }[];
}

const folder = 'packages/db/migrations';
const label = 'contract-migration';
const [base = 'origin/main', pullFile] = process.argv.slice(2);
const git = (...args: string[]) => execFileSync('git', args, { encoding: 'utf8' });

const problems: string[] = [];
const added: string[] = [];

const changes = git('diff', '--name-status', '--no-renames', '-z', `${base}...HEAD`, '--', folder);
const fields = changes.split('\0');
for (let i = 0; i + 1 < fields.length; i += 2) {
  const [status, path = ''] = [fields[i], fields[i + 1]];
  const file = path.slice(folder.length + 1);
  if (!file.endsWith('.sql')) continue;
  if (status === 'A') added.push(file);
  else problems.push(`${file} is already on main and is never edited or deleted. Add a new one.`);
}

if (added.length > 1) {
  problems.push(`One migration per pull request, found ${added.length}: ${added.join(', ')}.`);
}

const forkPoint = git('merge-base', base, 'HEAD').trim();
const numbersOnMain = git('ls-tree', '-z', '--name-only', forkPoint, `${folder}/`)
  .split('\0')
  .filter((path) => path.endsWith('.sql'))
  .map((path) => Number.parseInt(path.slice(folder.length + 1), 10));
const next = String(Math.max(-1, ...numbersOnMain) + 1).padStart(4, '0');

for (const file of added) {
  if (!/^\d{4}_[A-Z][A-Z0-9]*-\d+_[a-z0-9_]+\.sql$/.test(file)) {
    problems.push(`${file} must be named <number>_<ticket id>_<what>.sql, in lower case.`);
  } else if (added.length === 1 && !file.startsWith(`${next}_`)) {
    problems.push(`${file} must have the next number, ${next}. Regenerate it on the latest main.`);
  }

  const breaking = breakingChanges(readFileSync(`${folder}/${file}`, 'utf8'));
  const refusal = breaking.length > 0 ? contractRefusal() : undefined;
  if (refusal) {
    problems.push(
      `${file} would break the code already running (${breaking.join(', ')}). It needs the ` +
        `"${label}" label and both founders' approval, but ${refusal}. Then re-run this check.`,
    );
  }
}

if (problems.length > 0) {
  for (const problem of problems) console.error(problem);
  process.exit(1);
}
process.stdout.write(`Migrations: ${added.length === 0 ? 'none added' : `${added[0]} is fine`}.\n`);

/** What a migration does that a later release should do instead (expand, then contract). */
function breakingChanges(migration: string): string[] {
  // Blank out comments, stepping over quoted text so that '--' inside it is not one.
  const sql = migration.replace(
    /('[^']*'|"[^"]*")|--[^\n]*|\/\*[\s\S]*?\*\//g,
    (_match, quoted?: string) => quoted ?? ' ',
  );
  const found = new Set<string>();
  for (const statement of sql.split(';')) {
    if (/\bDROP\s+(TABLE|SCHEMA)\b/i.test(statement)) found.add('drops a table');
    if (!/\bALTER\s+TABLE\b/i.test(statement)) continue;
    if (/\bDROP\s+(?!(CONSTRAINT|DEFAULT|NOT|IDENTITY|EXPRESSION)\b)/i.test(statement)) {
      found.add('drops a column');
    }
    if (/\bRENAME\s+(?!CONSTRAINT\b)/i.test(statement)) found.add('renames a column or table');
    if (/\b(SET|ADD|ADD\s+CONSTRAINT\s+\S+)\s+NOT\s+NULL\b/i.test(statement)) {
      found.add('makes a column required');
    }
  }
  return [...found];
}

/** Why a breaking migration may not merge yet, or undefined when it may. */
function contractRefusal(): string | undefined {
  if (!pullFile) return 'there is no pull request to read them from';
  const pull = JSON.parse(readFileSync(pullFile, 'utf8')) as PullRequest;
  if (!pull.labels.some(({ name }) => name === label)) return 'the label is missing';

  // GitHub does not let an author approve, so writing it counts as the author's approval.
  const approved = new Set([pull.author.login]);
  for (const review of pull.reviews) {
    if (review.state === 'COMMENTED') continue;
    if (review.state === 'APPROVED' && review.commit.oid === pull.headRefOid) {
      approved.add(review.author.login);
    } else if (review.author.login !== pull.author.login) {
      approved.delete(review.author.login);
    }
  }
  const missing = founders().filter((login) => !approved.has(login));
  return missing.length > 0
    ? `the latest commit is not approved by ${missing.join(' and ')}`
    : undefined;
}

/** The founders, from the CODEOWNERS rule for this folder. */
function founders(): string[] {
  const rule = readFileSync('.github/CODEOWNERS', 'utf8')
    .split('\n')
    .find((line) => line.startsWith(`/${folder}/ `));
  const logins = rule?.match(/(?<=@)\S+/g) ?? [];
  if (logins.length < 2) throw new Error(`CODEOWNERS must name both founders for /${folder}/.`);
  return logins;
}
