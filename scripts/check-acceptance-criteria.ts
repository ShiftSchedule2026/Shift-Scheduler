// CI check (docs/TESTING.md, "From acceptance criteria to tests", step 3): every acceptance
// criterion of the branch's ticket has a test whose name starts with its ID.
// Usage: node scripts/check-acceptance-criteria.ts <branch> [repository root]
import { existsSync, globSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const [branch = '', root = process.cwd()] = process.argv.slice(2);
const ids = branch.match(/\b[A-Z][A-Z0-9]*-\d+\b/g) ?? [];

if (ids.length === 0) {
  process.stdout.write(`Branch "${branch}" has no ticket ID: acceptance-criteria check skipped.\n`);
  process.exit(0);
}

const testSource = globSync('**/*.{test,spec}.{ts,tsx,mts}', {
  cwd: root,
  exclude: ['**/node_modules/**'],
})
  .map((file) => readFileSync(join(root, file), 'utf8'))
  .join('\n');

let missing = 0;
for (const id of ids) {
  const ticketPath = join(root, 'docs/tickets', `${id}.md`);
  if (!existsSync(ticketPath)) {
    console.error(`Missing docs/tickets/${id}.md for branch "${branch}".`);
    missing++;
    continue;
  }
  const criteria = [...readFileSync(ticketPath, 'utf8').matchAll(/^- (\S+\.AC\d+)\b/gm)].map(
    (match) => match[1] ?? '',
  );
  for (const criterion of criteria) {
    // A test name is a string literal that starts with the criterion ID: 'R0-05.AC1 …'.
    // eslint-disable-next-line security/detect-non-literal-regexp -- ID comes from our own ticket file, dots escaped
    const named = new RegExp(`['"\`]${criterion.replaceAll('.', '\\.')}\\b`).test(testSource);
    process.stdout.write(`${named ? 'ok     ' : 'MISSING'} ${criterion}\n`);
    if (!named) missing++;
  }
}

if (missing > 0) {
  console.error(`${missing} acceptance criteria have no test named with their ID.`);
  process.exit(1);
}
