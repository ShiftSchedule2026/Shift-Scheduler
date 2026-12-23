// Writes dist/tokens.css from the designer's token files, and puts the styles and fonts beside it.
import { copyFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { tokensCss } from './tokens.ts';

const root = join(import.meta.dirname, '..');
const dist = join(root, 'dist');
const require = createRequire(import.meta.url);

mkdirSync(join(dist, 'fonts'), { recursive: true });
writeFileSync(join(dist, 'tokens.css'), tokensCss());
copyFileSync(join(root, 'src/styles.css'), join(dist, 'styles.css'));
for (const subset of ['latin', 'latin-ext']) {
  copyFileSync(
    require.resolve(`@fontsource-variable/manrope/files/manrope-${subset}-wght-normal.woff2`),
    join(dist, `fonts/manrope-${subset}.woff2`),
  );
}
