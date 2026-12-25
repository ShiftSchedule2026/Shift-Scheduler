import type { EmailParts } from '@app/contracts';
import en from '../resources/en.json' with { type: 'json' };

export interface EmailContent {
  subject: string;
  firstLine: string;
  parts: EmailParts;
  /** The whole address the button opens. Not shown when there is no button. */
  url: string | null;
}

/**
 * The colour tokens an email uses, as hex, because mail apps read neither variables nor OKLCH.
 * `tests/r0-22-email-colours.test.ts` compares them with the designer's files.
 */
export const emailColours = {
  'color-surface-page': '#f5f5f6',
  'color-surface-raised': '#ffffff',
  'color-border-divider': '#d6d7d9',
  'color-text-primary': '#1d1e20',
  'color-text-secondary': '#616366',
  'color-link-default': '#1957d2',
  'color-button-primary-background-default': '#1957d2',
  'color-button-primary-text': '#ffffff',
};

const escaped = (text: string) =>
  text.replace(/[&<>"']/g, (character) => entities[character] ?? character);
const entities: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

/**
 * The one email layout (NOTIFICATIONS.md, Email layout; docs/design/components.md, section 45), as
 * HTML and as plain text with the same words in the same order. Its input is plain text: everything
 * is escaped here. It holds no image and loads nothing.
 */
export function layoutEmail(content: EmailContent): { html: string; text: string } {
  const { header, details, button, footer } = content.parts;
  const action = button !== null && content.url !== null ? { button, url: content.url } : null;
  return {
    html: htmlOf(content, action),
    text: [
      header,
      content.firstLine,
      details.map(({ label, value }) => `${label}: ${value}`).join('\n'),
      action ? `${action.button}:\n${action.url}` : '',
      footer.join(' '),
    ]
      .filter(Boolean)
      .join('\n\n')
      .concat('\n'),
  };
}

function htmlOf(
  { subject, firstLine, parts }: EmailContent,
  action: { button: string; url: string } | null,
): string {
  const colour = emailColours;
  const large = 'font-size:16px;line-height:24px';
  const small = `font-size:14px;line-height:20px;color:${colour['color-text-secondary']}`;
  const wrap = 'overflow-wrap:anywhere;word-break:break-word';
  const table = 'role="presentation" cellpadding="0" cellspacing="0" border="0"';
  const details = parts.details.map(
    ({ label, value }) =>
      `<p style="margin:12px 0 0;${wrap}"><span style="${small}">${escaped(label)}</span><br>` +
      `<span style="${large};font-weight:500">${escaped(value)}</span></p>`,
  );
  const link = action && escaped(action.url);
  const open = action
    ? `<table ${table} class="button" style="margin:24px 0 0"><tr>
<td align="center" bgcolor="${colour['color-button-primary-background-default']}" style="border-radius:6px">
<a href="${link}" style="display:block;padding:10px 16px;${large};font-weight:600;color:${colour['color-button-primary-text']};text-decoration:none;${wrap}">${escaped(action.button)}</a>
</td></tr></table>
<p style="margin:16px 0 0;${small};${wrap}">${escaped(en.email.linkLine)}<br>
<a href="${link}" style="color:${colour['color-link-default']};text-decoration:underline">${link}</a></p>`
    : '';
  return `<!doctype html>
<html lang="en-GB">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light">
<title>${escaped(subject)}</title>
<style>@media (max-width:599px){.button{width:100%}}</style>
</head>
<body style="margin:0;padding:0;background-color:${colour['color-surface-page']};color:${colour['color-text-primary']};font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif">
<table ${table} width="100%" bgcolor="${colour['color-surface-page']}"><tr><td align="center" style="padding:24px 16px">
<table ${table} width="100%" style="max-width:600px;text-align:left">
<tr><td style="padding:0 20px 16px;${large};font-weight:600;${wrap}">${escaped(parts.header)}</td></tr>
<tr><td bgcolor="${colour['color-surface-raised']}" style="padding:20px;border:1px solid ${colour['color-border-divider']};border-radius:12px">
<p style="margin:0;${large};${wrap}">${escaped(firstLine)}</p>
${details.join('\n')}
${open}
</td></tr>
<tr><td style="padding:16px 20px 0;${small};${wrap}">${escaped(parts.footer.join(' '))}</td></tr>
</table>
</td></tr></table>
</body>
</html>
`;
}
