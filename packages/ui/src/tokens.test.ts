import { readdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { compile } from 'tailwindcss';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';
import { iconsModule } from '../scripts/build-icons.ts';
import { type Colour, loadTokens, tokensCss } from '../scripts/tokens.ts';

const src = import.meta.dirname;
const require = createRequire(import.meta.url);
const tokens = loadTokens();
const styles = readFileSync(join(src, 'styles.css'), 'utf8');

/** Every class name written inside a `cx()` call, with the component it is in. */
function componentClasses(): { file: string; name: string }[] {
  const found: { file: string; name: string }[] = [];
  for (const file of readdirSync(src).filter((entry) => entry.endsWith('.tsx'))) {
    const source = ts.createSourceFile(
      file,
      readFileSync(join(src, file), 'utf8'),
      ts.ScriptTarget.Latest,
      true,
      ts.ScriptKind.TSX,
    );
    const visit = (node: ts.Node, inCx: boolean) => {
      const isCx =
        ts.isCallExpression(node) &&
        ts.isIdentifier(node.expression) &&
        node.expression.text === 'cx';
      // Not the words a condition compares with: cx(size === 'small' ? … : …).
      const compared =
        ts.isBinaryExpression(node.parent) &&
        node.parent.operatorToken.kind !== ts.SyntaxKind.AmpersandAmpersandToken;
      if (inCx && ts.isStringLiteralLike(node) && !compared) {
        for (const name of node.text.split(/\s+/).filter(Boolean)) found.push({ file, name });
      }
      ts.forEachChild(node, (child) => {
        visit(child, inCx || isCx);
      });
    };
    ts.forEachChild(source, (node) => {
      visit(node, false);
    });
  }
  return found;
}

const classes = componentClasses();

async function tailwind() {
  return compile(styles, {
    base: src,
    loadStylesheet: (id, base) => {
      const content =
        id === './tokens.css'
          ? tokensCss(tokens)
          : readFileSync(require.resolve(id.endsWith('.css') ? id : `${id}.css`), 'utf8');
      return Promise.resolve({ path: id, base, content });
    },
  });
}

describe('R0-17 design tokens', () => {
  it('R0-17.AC1 every class in a component is made from the tokens', async () => {
    expect(classes.length).toBeGreaterThan(300);
    const compiler = await tailwind();
    let before = compiler.build([]);
    const unknown = [];
    for (const name of new Set(classes.map((entry) => entry.name))) {
      if (name === 'group') continue; // Only marks the parent that group-… classes look at.
      const after = compiler.build([name]);
      // A class Tailwind can't make from our theme, such as p-4 or bg-red-500, adds nothing.
      if (after === before) unknown.push(classes.find((entry) => entry.name === name));
      before = after;
    }
    expect(unknown).toEqual([]);
    expect(compiler.build(['p-4', 'bg-red-500', 'text-sm', 'font-sans'])).toBe(before);
  });

  it('R0-17.AC1 every variable a component or the stylesheet names exists', () => {
    const css = `${tokensCss(tokens)}\n${styles}`;
    const defined = new Set([...css.matchAll(/(--[a-z][\w-]*):/g)].map(([, name]) => name));
    // Base UI sets these on its popups.
    for (const name of [
      '--anchor-width',
      '--available-height',
      '--drawer-swipe-movement-y',
      '--transform-origin',
    ]) {
      defined.add(name);
    }
    const used = [
      ...classes.map((entry) => entry.name),
      ...[...styles.matchAll(/var\((--[\w-]+)/g)].map(([, name]) => name ?? ''),
    ].flatMap((text) => text.match(/--[a-z][\w-]*/g) ?? []);
    expect(used.length).toBeGreaterThan(100);
    expect([...new Set(used)].filter((name) => !defined.has(name))).toEqual([]);
  });

  it('R0-17.AC1 the stylesheet has no raw colours, and components get semantic tokens only', () => {
    expect(styles).not.toMatch(/#[0-9a-f]{3,8}\b|\b(rgba?|hsla?|oklch|oklab)\(/i);
    const css = tokensCss(tokens);
    for (const { name, tier, type } of tokens.values()) {
      if (type === 'typography') continue;
      expect(css.includes(`--${name}: `), name).toBe(tier === 'semantic');
    }
  });

  it('R0-17.AC1 the icons are the ones the generator writes', () => {
    const plain = (text: string) => text.replace(/\s+/g, ' ').replace(/['"]/g, "'");
    expect(plain(readFileSync(join(src, 'icons.ts'), 'utf8'))).toBe(plain(iconsModule()));
  });

  it('R0-17.AC7 sizes and type grow with the reader’s text size', () => {
    const css = tokensCss(tokens);
    expect(css).toMatch(/--size-control-default: [\d.]+rem;/);
    const sizes = [...css.matchAll(/font-size: ([^;]+);/g)].map(([, size]) => size);
    expect(sizes.length).toBeGreaterThan(10);
    expect(sizes.filter((size) => !size?.endsWith('rem'))).toEqual([]);
  });
});

/** Contrast by WCAG 2.2, from the tokens' OKLCH values. */
function luminance({ components: [l, chroma, hue] }: Colour): number {
  const angle = (hue * Math.PI) / 180;
  const a = chroma * Math.cos(angle);
  const b = chroma * Math.sin(angle);
  const long = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const medium = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const short = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const [red = 0, green = 0, blue = 0] = [
    4.0767416621 * long - 3.3077115913 * medium + 0.2309699292 * short,
    -1.2684380046 * long + 2.6097574011 * medium - 0.3413193965 * short,
    -0.0041960863 * long - 0.7034186147 * medium + 1.707614701 * short,
  ].map((linear) => Math.min(1, Math.max(0, linear)));
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

function contrast(one: string, other: string): number {
  const [low = 0, high = 0] = [one, other]
    .map((name) => {
      const token = tokens.get(name);
      if (token?.type !== 'color') throw new Error(`${name} is not a colour token`);
      return luminance(token.value as Colour);
    })
    .sort((x, y) => x - y);
  return (high + 0.05) / (low + 0.05);
}

/** The designer's list of colours that may be used together: design-system.md, "Allowed pairs". */
function allowedPairs() {
  const doc = readFileSync(join(src, '../../../docs/design/design-system.md'), 'utf8');
  const start = doc.indexOf('### Allowed pairs');
  const section = doc.slice(start, doc.indexOf('\n## ', start));
  return [...section.matchAll(/^\| ([^|]+) \| `([\w-]+)` \| ([\d.]+) \| ([^|]+)/gm)].flatMap(
    ([, use = '', colour = '', needs = '', on = '']) =>
      [...on.matchAll(/([a-z][\w-]*) \*\*([\d.]+)\*\*/g)].map(([, background, measured]) => ({
        use,
        colour,
        background: `color-${background}`,
        needs: Number(needs),
        measured: Number(measured),
      })),
  );
}

describe('R0-17 contrast', () => {
  const pairs = allowedPairs();

  it('R0-17.AC4 every pair of colours used together has the contrast it needs', () => {
    expect(pairs.length).toBeGreaterThan(300);
    const low = pairs.filter(
      ({ colour, background, needs }) => contrast(colour, background) < needs,
    );
    expect(low).toEqual([]);
    // Text needs 4.5 and marks 3. Only a disabled label or a shift left behind may be held to less.
    const lenient = pairs.filter(
      ({ use, colour, needs }) =>
        needs < 4.5 && /-text(-|$)/.test(colour) && !/held to 3:1/.test(use),
    );
    expect(lenient).toEqual([]);
  });

  it('R0-17.AC4 the contrast is the one the designer measured', () => {
    const different = pairs
      .map((pair) => ({ ...pair, now: contrast(pair.colour, pair.background) }))
      .filter(({ measured, now }) => Math.abs(measured - now) > 0.011);
    expect(different).toEqual([]);
  });

  it('R0-17.AC4 every colour a component writes or draws with is on that list', () => {
    const listed = new Set(pairs.map(({ colour }) => colour));
    const drawn = classes.flatMap(({ file, name }) => {
      const colour = /(?:^|:)text-([a-z][\w-]*)$/.exec(name)?.[1];
      const token = `color-${colour ?? ''}`;
      return tokens.get(token)?.type === 'color' ? [{ file, token }] : [];
    });
    expect(drawn.length).toBeGreaterThan(30);
    expect(drawn.filter(({ token }) => !listed.has(token))).toEqual([]);
  });
});
