// One ESLint config for the whole repository. Every app and package lints with this file.
import js from '@eslint/js';
import comments from '@eslint-community/eslint-plugin-eslint-comments/configs';
import { defineConfig } from 'eslint/config';
import security from 'eslint-plugin-security';
import tseslint from 'typescript-eslint';

// `pg`, pg-boss and every part of Drizzle that can open a connection.
const databaseClient = String.raw`^(pg(-boss)?($|\u002F)|drizzle-orm\u002F(?!pg-core$))`;
const useWithCompany =
  'Only packages/db connects to the database. Use withCompany or withPerson from @app/db.';

// Every vendor's own package (R0-21), so that limits, the send log and the fakes cannot be skipped.
const vendorSdk = String.raw`^(resend|posthog-[a-z-]+|sib-api-v3-(sdk|typescript)|twilio|plivo|stripe|svix|standardwebhooks|expo-server-sdk|mapbox-gl|@(getbrevo|posthog|stripe|aws-sdk|googlemaps|mapbox|vis\.gl)\u002F.+)($|\u002F)`;
const useWrapper =
  'Only packages/vendors imports a vendor. Use its wrappers, such as sendEmail from @app/vendors/messages.';
const vendorImport = {
  selector: `ImportExpression[source.value=/${vendorSdk}/]`,
  message: useWrapper,
};

// Refused everywhere: the machine's time zone (R0-24) and a dynamic import of the database client.
const restrictedSyntax = [
  {
    selector:
      "CallExpression[callee.property.name=/^toLocale(Date|Time)?String$/]:not(:has(Property[key.name='timeZone']))",
    message: 'toLocale…String needs an explicit timeZone. Use the time module in @app/contracts.',
  },
  {
    selector:
      ":matches(NewExpression, CallExpression)[callee.object.name='Intl'][callee.property.name='DateTimeFormat']:not(:has(Property[key.name='timeZone']))",
    message:
      'Intl.DateTimeFormat needs an explicit timeZone. Use the time module in @app/contracts.',
  },
  {
    selector: "NewExpression[callee.name='Date'][arguments.length>=2]",
    message: "new Date(year, month, …) reads the machine's time zone. Use localToInstant.",
  },
  {
    selector:
      "CallExpression[callee.object.property.name='Now'][callee.property.name='timeZoneId']",
    message: "Temporal.Now.timeZoneId() reads the machine's time zone.",
  },
  {
    selector:
      "CallExpression[callee.object.property.name='Now'][callee.property.name=/^(plainDateTimeISO|plainDateISO|plainTimeISO|zonedDateTimeISO)$/][arguments.length=0]",
    message: "Temporal.Now without a zone reads the machine's time zone; pass the site's zone.",
  },
  // No dynamic import of the database client either; packages/db itself has none (R0-07).
  {
    selector: `ImportExpression[source.value=/${databaseClient}/]`,
    message: useWithCompany,
  },
  vendorImport,
];
const database = { regex: databaseClient, message: useWithCompany };
const vendor = { regex: vendorSdk, message: useWrapper };

// Components take every colour, size and font from a design token (R0-17).
const rawStyle = String.raw`#([0-9a-fA-F]{3,4}){1,2}(?![\w-])|\d(px|rem|em)\b|\b(rgba?|hsla?|oklch|oklab)\u0028`;
const useToken =
  'Raw colours and sizes are not allowed. Use a token from docs/design/tokens, such as bg-surface-raised or p-(--space-inset-card).';
const rawStyles = [
  { selector: `Literal[value=/${rawStyle}/]`, message: useToken },
  { selector: `TemplateElement[value.raw=/${rawStyle}/]`, message: useToken },
];

// No typed-in words in JSX (CLAUDE.md rule 8): as text, or in an attribute that is shown or read
// out. `{'Save'}`, `{`Save`}` and `{busy ? 'Saving' : 'Save'}` count too.
const wordAttribute =
  'JSXAttribute[name.name=/^(aria-label|aria-description|title|alt|placeholder|label|disabledReason)$/]';
const typedWords = (message) =>
  [
    'JSXText[value=/[A-Za-z]/]',
    `${wordAttribute} > Literal[value=/[A-Za-z]/]`,
    ...[wordAttribute, ':matches(JSXElement, JSXFragment)'].flatMap((parent) =>
      ['', ':matches(ConditionalExpression, LogicalExpression) > '].flatMap((choice) => [
        `${parent} > JSXExpressionContainer > ${choice}Literal[value=/[A-Za-z]/]`,
        `${parent} > JSXExpressionContainer > ${choice}TemplateLiteral > TemplateElement[value.raw=/[A-Za-z]/]`,
      ]),
    ),
  ].map((selector) => ({ selector, message }));

export default defineConfig(
  {
    ignores: [
      '**/node_modules/**',
      '**/dist/**',
      '**/.next/**',
      '**/.turbo/**',
      '**/coverage/**',
      '**/next-env.d.ts',
    ],
  },
  {
    linterOptions: { reportUnusedDisableDirectives: 'error' },
  },
  js.configs.recommended,
  tseslint.configs.recommendedTypeChecked,
  comments.recommended,
  // Security static analysis (R0-13.AC11): high-severity findings are errors and
  // fail `pnpm lint` in CI; the rest stay warnings for a person to judge.
  security.configs.recommended,
  {
    rules: {
      'security/detect-eval-with-expression': 'error',
      'security/detect-child-process': 'error',
      'security/detect-non-literal-require': 'error',
      'security/detect-unsafe-regex': 'error',
      'security/detect-buffer-noassert': 'error',
      'security/detect-new-buffer': 'error',
      'security/detect-pseudoRandomBytes': 'error',
      'security/detect-no-csrf-before-method-override': 'error',
      'security/detect-disable-mustache-escape': 'error',
      'security/detect-bidi-characters': 'error',
      // Flags every `obj[key]`; in typed code it is nearly all false positives.
      'security/detect-object-injection': 'off',
    },
  },
  {
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      // `any` only with an eslint-disable comment that gives the reason.
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-floating-promises': 'error',
      '@typescript-eslint/no-unused-vars': 'error',
      'no-console': ['error', { allow: ['warn', 'error'] }],
      // Every eslint-disable must say why: `// eslint-disable-next-line rule -- reason`.
      '@eslint-community/eslint-comments/require-description': 'error',
      '@eslint-community/eslint-comments/no-unlimited-disable': 'error',
    },
  },
  {
    // No code reads the machine's own time zone (R0-24): time maths and display go
    // through the time module in @app/contracts, always with a site's zone.
    rules: {
      'no-restricted-properties': [
        'error',
        ...[
          'getFullYear',
          'getYear',
          'getMonth',
          'getDate',
          'getDay',
          'getHours',
          'getMinutes',
          'getTimezoneOffset',
          'setFullYear',
          'setYear',
          'setMonth',
          'setDate',
          'setHours',
          'setMinutes',
          'toDateString',
          'toTimeString',
        ].map((property) => ({
          property,
          message: "Reads the machine's time zone. Use the time module in @app/contracts.",
        })),
      ],
      'no-restricted-syntax': ['error', ...restrictedSyntax],
    },
  },
  {
    files: ['packages/vendors/**'],
    rules: {
      'no-restricted-syntax': ['error', ...restrictedSyntax.filter((it) => it !== vendorImport)],
    },
  },
  // Every query runs through withCompany or withPerson, which set the company (R0-07), and every
  // vendor through its wrapper (R0-21).
  ...[
    { ignores: ['packages/db/**', 'packages/vendors/**'], patterns: [database, vendor] },
    { files: ['packages/db/**'], patterns: [vendor] },
    { files: ['packages/vendors/**'], patterns: [database] },
  ].map(({ patterns, ...where }) => ({
    ...where,
    rules: { 'no-restricted-imports': ['error', { patterns }] },
  })),
  {
    files: ['packages/ui/src/**/*.tsx', 'apps/web/**/*.tsx'],
    rules: { 'no-restricted-syntax': ['error', ...restrictedSyntax, ...rawStyles] },
  },
  {
    files: ['packages/ui/src/**/*.tsx'],
    rules: {
      'no-restricted-syntax': [
        'error',
        ...restrictedSyntax,
        ...rawStyles,
        ...typedWords('Take this text as a prop.'), // R0-17
      ],
    },
  },
  {
    // The catalogue's example content never reaches a customer: every page of it is off unless
    // CATALOGUE_ENABLED is set, so its words are not product text (R0-18).
    files: ['apps/web/**/*.tsx'],
    ignores: ['apps/web/app/**/catalogue/**'],
    rules: {
      'no-restricted-syntax': [
        'error',
        ...restrictedSyntax,
        ...rawStyles,
        ...typedWords('Put this text in src/resources/en.json and show it with t().'),
      ],
    },
  },
  {
    // Dates, times and numbers follow the person's setting, so one file formats them (R0-18).
    files: ['apps/web/{app,src}/**/*.{ts,tsx}'],
    ignores: ['apps/web/src/format.ts'],
    rules: {
      'no-restricted-globals': [
        'error',
        { name: 'Intl', message: 'Use useFormat() from apps/web/src/format.ts.' },
      ],
    },
  },
  {
    files: ['**/*.{js,mjs,cjs}'],
    extends: [tseslint.configs.disableTypeChecked],
  },
);
