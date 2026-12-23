// Asks an address for an answer 4 times a second and counts the misses, while someone stops an
// instance or starts a bad deploy (docs/runbooks/environments.md, Live checks).
// Usage: node scripts/watch-staging.ts <url> [seconds]
const [url = '', seconds = '60'] = process.argv.slice(2);
const end = Date.now() + Number(seconds) * 1000;
let answered = 0;
let missed = 0;
let last = '';

while (Date.now() < end) {
  const result = await fetch(url, { signal: AbortSignal.timeout(5000) }).then(
    async (response) => {
      await response.arrayBuffer();
      return String(response.status);
    },
    (error: unknown) => (error instanceof Error ? error.name : 'no answer'),
  );
  if (result === '200') answered++;
  else missed++;
  if (result !== last) process.stdout.write(`${new Date().toISOString()} ${result}\n`);
  last = result;
  await new Promise((resolve) => setTimeout(resolve, 250));
}

process.stdout.write(`${answered} answered, ${missed} missed\n`);
if (missed > 0 || answered === 0) process.exitCode = 1;
