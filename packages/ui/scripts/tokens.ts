// Reads the designer's token files (docs/design/tokens, W3C Design Tokens format) and writes them
// as a Tailwind theme. Only semantic tokens are written, so a component can't use another tier.
import { readFileSync } from 'node:fs';

export type Mode = 'compact' | 'touch' | 'reducedMotion';

export interface Token {
  /** The path in the file joined with hyphens: `color-text-primary`. */
  name: string;
  tier: 'primitives' | 'alias' | 'semantic';
  type: string;
  value: unknown;
  modes: Partial<Record<Mode, unknown>>;
}

interface Dimension {
  value: number;
  unit: string;
}

export interface Colour {
  components: [number, number, number];
  alpha?: number;
}

interface Typography {
  fontFamily: string[];
  fontSize: Dimension;
  fontWeight: number;
  letterSpacing: Dimension;
  lineHeight: number;
}

interface Shadow {
  color: Colour;
  offsetX: Dimension;
  offsetY: Dimension;
  blur: Dimension;
  spread: Dimension;
}

type Node = Record<string, unknown>;

const folder = new URL('../../../docs/design/tokens/', import.meta.url);
const isNode = (value: unknown): value is Node =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** Every token of the three files by name, with each reference replaced by its value. */
export function loadTokens(): Map<string, Token> {
  const raw = new Map<string, Token>();
  const walk = (node: Node, path: string[], tier: Token['tier']) => {
    if ('$value' in node) {
      const extensions = node['$extensions'] as { mode?: Token['modes'] } | undefined;
      const name = path.join('-');
      if (raw.has(name)) throw new Error(`Token ${name} is defined twice`);
      raw.set(name, {
        name,
        tier,
        type: node['$type'] as string,
        value: node['$value'],
        modes: extensions?.mode ?? {},
      });
      return;
    }
    for (const [key, child] of Object.entries(node)) {
      if (!key.startsWith('$') && isNode(child)) walk(child, [...path, key], tier);
    }
  };
  for (const tier of ['primitives', 'alias', 'semantic'] as const) {
    walk(JSON.parse(readFileSync(new URL(`${tier}.json`, folder), 'utf8')) as Node, [], tier);
  }

  const resolve = (value: unknown): unknown => {
    if (typeof value === 'string' && value.startsWith('{')) {
      const target = raw.get(value.slice(1, -1).replaceAll('.', '-'));
      if (!target) throw new Error(`Token reference ${value} points at nothing`);
      return resolve(target.value);
    }
    if (Array.isArray(value)) return value.map(resolve);
    if (isNode(value)) {
      return Object.fromEntries(Object.entries(value).map(([key, part]) => [key, resolve(part)]));
    }
    return value;
  };
  return new Map(
    [...raw].map(([name, token]) => [
      name,
      {
        ...token,
        value: resolve(token.value),
        modes: resolve(token.modes) as Token['modes'],
      },
    ]),
  );
}

const rem = ({ value }: Dimension) => `${value / 16}rem`;
const px = ({ value, unit }: Dimension) => `${value}${unit}`;

/** Red, green and blue from 0 to 1, before gamma. */
export function linearRgb({ components: [l, chroma, hue] }: Colour): [number, number, number] {
  const angle = (hue * Math.PI) / 180;
  const a = chroma * Math.cos(angle);
  const b = chroma * Math.sin(angle);
  const long = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const medium = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const short = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const within = (linear: number) => Math.min(1, Math.max(0, linear));
  return [
    within(4.0767416621 * long - 3.3077115913 * medium + 0.2309699292 * short),
    within(-1.2684380046 * long + 2.6097574011 * medium - 0.3413193965 * short),
    within(-0.0041960863 * long - 0.7034186147 * medium + 1.707614701 * short),
  ];
}

/** `#1a2b3c`, for emails: mail apps do not read OKLCH. */
export function hex(value: Colour): string {
  const parts = linearRgb(value).map((linear) => {
    const channel = linear <= 0.0031308 ? 12.92 * linear : 1.055 * linear ** (1 / 2.4) - 0.055;
    return Math.round(channel * 255)
      .toString(16)
      .padStart(2, '0');
  });
  return `#${parts.join('')}`;
}

function colour({ components, alpha }: Colour): string {
  return `oklch(${components.join(' ')}${alpha === undefined ? '' : ` / ${alpha}`})`;
}

function css(token: Token, value: unknown): string {
  switch (token.type) {
    case 'color':
      return colour(value as Colour);
    case 'dimension':
      // Sizes grow with the reader's text size; lines, corners, spaces and breakpoints stay.
      return token.name.startsWith('size-') ? rem(value as Dimension) : px(value as Dimension);
    case 'duration':
      return px(value as Dimension);
    case 'cubicBezier':
      return `cubic-bezier(${(value as number[]).join(', ')})`;
    case 'shadow':
      return [value as Shadow | Shadow[]]
        .flat()
        .map(
          (s) => `${[s.offsetX, s.offsetY, s.blur, s.spread].map(px).join(' ')} ${colour(s.color)}`,
        )
        .join(', ');
    case 'number':
    case 'strokeStyle':
      return String(value);
    default:
      throw new Error(`Token ${token.name} has the unknown type ${token.type}`);
  }
}

function typeRules(value: unknown): string {
  const type = value as Typography;
  return [
    `font-family: ${type.fontFamily.map((name) => (name === 'Manrope' ? 'Manrope, "Manrope Fallback"' : name.includes(' ') ? `"${name}"` : name)).join(', ')};`,
    `font-size: ${rem(type.fontSize)};`,
    `font-weight: ${type.fontWeight};`,
    `letter-spacing: ${rem(type.letterSpacing)};`,
    `line-height: ${type.lineHeight};`,
  ].join(' ');
}

/** The Tailwind theme: variables, the values that change per mode, and one utility per type style. */
export function tokensCss(tokens = loadTokens()): string {
  const semantic = [...tokens.values()].filter((token) => token.tier === 'semantic');
  const variables = semantic.filter((token) => token.type !== 'typography');
  const line = (token: Token, value: unknown) => `  --${token.name}: ${css(token, value)};`;
  const mode = (name: Mode) =>
    variables
      .filter((token) => token.modes[name] !== undefined)
      .map((token) => line(token, token.modes[name]))
      .join('\n');

  const types = semantic
    .filter((token) => token.type === 'typography')
    .map((token) => {
      const touch = token.modes.touch;
      const touchRules = touch ? `\n  @media (pointer: coarse) { ${typeRules(touch)} }` : '';
      return `@utility ${token.name} {\n  ${typeRules(token.value)}${touchRules}\n}`;
    });

  return `/* Generated from docs/design/tokens by scripts/build-styles.ts. */
@layer theme {
@theme static {
${variables.map((token) => line(token, token.value)).join('\n')}
}

[data-density='compact'] {
${mode('compact')}
}
@media (pointer: coarse) {
:root, [data-density='compact'] {
${mode('touch')}
}
}
@media (prefers-reduced-motion: reduce) {
:root {
${mode('reducedMotion')}
}
}
}

${types.join('\n')}
`;
}
