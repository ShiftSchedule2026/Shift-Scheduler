import type { EmailParts } from '@app/contracts';
import en from '../resources/en.json' with { type: 'json' };
import type { AccountWords } from './define-message.js';
import { emailColours } from './email-colours.js';

export interface EmailContent extends AccountWords {
  subject: string;
  firstLine: string;
  /** Shown large, to type in on the page that is already open. */
  code?: string;
  parts: EmailParts;
  /** The whole address that the button, or the link in the safety line, opens. */
  url: string | null;
}

const escaped = (text: string) =>
  text.replace(/[&<>"']/g, (character) => entities[character] ?? character);
/** An email address may break after its "@", so a long one does not widen the email. */
const prose = (text: string) => escaped(text).replaceAll('@', '@<wbr>');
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
  const { title, firstLine, secondLinePlain, code, safety, safetyPlain, url } = content;
  const { fromName, header, details, button, footer } = content.parts;
  const action = button !== null && url !== null ? { button, url } : null;
  return {
    html: htmlOf(content, action),
    text: [
      // An account email is from the product alone, and its own words name the product.
      fromName === header ? '' : header,
      title,
      firstLine,
      code,
      details.map(({ label, value }) => `${label}: ${value}`).join('\n'),
      action ? `${secondLinePlain ?? `${action.button}:`}\n${action.url}` : '',
      safetyPlain && url !== null ? `${safetyPlain}\n${url}` : safety,
      footer.join(' '),
    ]
      .filter(Boolean)
      .join('\n\n')
      .concat('\n'),
  };
}

function htmlOf(
  {
    subject,
    preview,
    title,
    firstLine,
    secondLine,
    code,
    parts,
    safety,
    safetyLink,
    url,
  }: EmailContent,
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
  const link = url === null ? '' : escaped(url);
  const linkStyle = `color:${colour['color-link-default']};text-decoration:underline`;
  const open = action
    ? `<table ${table} class="button" style="margin:24px 0 0"><tr>
<td align="center" bgcolor="${colour['color-button-primary-background-default']}" style="border-radius:6px">
<a href="${link}" style="display:block;padding:10px 16px;${large};font-weight:500;color:${colour['color-button-primary-text']};text-decoration:none;${wrap}">${escaped(action.button)}</a>
</td></tr></table>
<p style="margin:16px 0 0;${small};${wrap}">${escaped(en.email.linkLine)}<br>
<a href="${link}" style="${linkStyle}">${link}</a></p>`
    : '';
  const [before = '', after] = safety && safetyLink ? safety.split(safetyLink) : [safety];
  const safetyLine =
    escaped(before) +
    (safetyLink && after !== undefined
      ? `<a href="${link}" style="${linkStyle}">${escaped(safetyLink)}</a>${escaped(after)}`
      : '');
  const card = [
    title &&
      `<h1 style="margin:0 0 12px;font-size:24px;line-height:32px;letter-spacing:-0.36px;font-weight:500;${wrap}">${escaped(title)}</h1>`,
    `<p style="margin:0;${large};${wrap}">${prose(firstLine)}</p>`,
    secondLine && `<p style="margin:16px 0 0;${large};${wrap}">${prose(secondLine)}</p>`,
    code &&
      `<p style="margin:16px 0 0;font-size:32px;line-height:40px;letter-spacing:-0.64px;font-weight:500">${escaped(code)}</p>`,
    ...details,
    open,
    safety && `<p style="margin:24px 0 0;${small};${wrap}">${safetyLine}</p>`,
  ];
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
${preview ? `<div style="display:none;max-height:0;overflow:hidden;mso-hide:all">${escaped(preview)}</div>` : ''}
<table ${table} width="100%" bgcolor="${colour['color-surface-page']}"><tr><td align="center" style="padding:24px 16px">
<table ${table} width="100%" style="max-width:600px;text-align:left">
<tr><td style="padding:0 20px 16px;${large};font-weight:500;${wrap}">${escaped(parts.header)}</td></tr>
<tr><td bgcolor="${colour['color-surface-raised']}" style="padding:20px;border:1px solid ${colour['color-border-divider']};border-radius:12px">
${card.filter(Boolean).join('\n')}
</td></tr>
<tr><td style="padding:16px 20px 0;${small};${wrap}">${escaped(parts.footer.join(' '))}</td></tr>
</table>
</td></tr></table>
</body>
</html>
`;
}
