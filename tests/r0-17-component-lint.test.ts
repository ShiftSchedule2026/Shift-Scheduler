import { ESLint } from 'eslint';
import { describe, expect, it } from 'vitest';
import { repoRoot } from './helpers.js';

const eslint = new ESLint({ cwd: repoRoot });

/** The messages of the style and word rules when a component file holds this source. */
async function messages(source: string, filePath = 'packages/ui/src/button.tsx') {
  const [result] = await eslint.lintText(source, { filePath: `${repoRoot}/${filePath}` });
  return (result?.messages ?? [])
    .filter(({ ruleId }) => ruleId === 'no-restricted-syntax')
    .map(({ message }) => message);
}

describe('R0-17 lint rules for components', () => {
  it('R0-17.AC1 a raw colour or pixel value in a component fails lint', async () => {
    const raw = [
      `export const a = 'bg-[#1a56db]';`,
      `export const a = 'text-[#fff]';`,
      `export const a = 'p-[12px]';`,
      `export const a = 'w-[1.5rem]';`,
      `export const a = 'bg-[rgb(0,0,0)]';`,
      `export const a = { color: 'oklch(0.5 0.2 262)' };`,
      'export const a = (n: string) => `m-[3px] ${n}`;',
      `export const A = () => <p style={{ color: '#1a56db' }} />;`,
    ];
    for (const source of raw) {
      expect(await messages(source), source).toEqual([expect.stringContaining('Use a token')]);
      expect(await messages(source, 'apps/web/app/layout.tsx'), source).toHaveLength(1);
    }
    const fine = [
      `export const a = 'bg-surface-raised p-(--space-inset-card)';`,
      `export const a = 'max-h-[85dvh] w-3/5';`,
      `export const a = '#section';`,
      `export const a = 'Post #12 to the noticeboard';`,
    ];
    for (const source of fine) expect(await messages(source), source).toEqual([]);
  });

  it('R0-17.AC8 a typed-in word in a component fails lint, and words from props pass', async () => {
    const typed = [
      `export const A = () => <p>Save</p>;`,
      `export const A = () => <button aria-label="Close" />;`,
      `export const A = () => <input placeholder="Name" />;`,
      `export const A = () => <img alt="Logo" />;`,
    ];
    for (const source of typed) {
      expect(await messages(source), source).toEqual(['Take this text as a prop.']);
    }
    const passed = `export const A = ({ label, text }: { label: string; text: string }) => (
  <button aria-label={label}>{text}</button>
);`;
    expect(await messages(passed)).toEqual([]);
  });

  it('R0-17.AC8 no component has a typed-in word or a raw value today', async () => {
    const results = await eslint.lintFiles(['packages/ui/src/**/*.tsx']);
    expect(results.length).toBeGreaterThan(15);
    expect(
      results.flatMap((result) =>
        result.messages.filter(({ ruleId }) => ruleId === 'no-restricted-syntax'),
      ),
    ).toEqual([]);
  });
});
