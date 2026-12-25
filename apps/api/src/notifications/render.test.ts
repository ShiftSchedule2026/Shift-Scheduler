import { type CompanyLabels, labelPresets, localToInstant, Temporal } from '@app/contracts';
import { gsm7Length } from '@app/vendors/messages';
import { describe, expect, it } from 'vitest';
import { accountEmail } from './account-email.js';
import { testMessage } from './catalogue.js';
import { defineMessage, definedMessages, type MessageDefinition } from './define-message.js';
import { layoutEmail } from './email-layout.js';
import type { MessageData } from './notification.js';
import { render, type RenderCompany } from './render.js';

const company = (name: string, labels: CompanyLabels): RenderCompany => ({
  name,
  settings: { labels },
  timeZone: 'Europe/Dublin',
});
const harbour = company('Harbour Guard Security', labelPresets.security);
const meadowbrook = company('Meadowbrook Care', labelPresets.care);

function at(date: string, time: string) {
  const local = localToInstant(date, time, 'Europe/Dublin');
  if (local.kind !== 'exact') throw new Error(`${date} ${time} is not one moment.`);
  return local.instant;
}
const night = { start: at('2027-02-09', '18:00'), end: at('2027-02-10', '06:00') };

/** A message that is not kept with the real ones. */
const message = (words: Partial<MessageDefinition>): MessageDefinition => ({
  id: 'TEST-X',
  eventType: 'test.x',
  channels: ['email'],
  ...words,
});
const body = (words: string, data: MessageData = {}, from = harbour) =>
  render(message({ push: { title: '{company_short}', body: words } }), {
    company: from,
    firstName: 'Aoife',
    data,
  }).push?.body;
const sms = (words: string, data: MessageData = {}) =>
  render(message({ sms: words }), { company: harbour, firstName: 'Aoife', data }).sms;

describe('R0-22 labels', () => {
  it('R0-22.AC3 gives each company its own word, in lower case, sentence case and plural', () => {
    const words = '{L:shift}, {L:Shift}, {L:shifts}, {L:Shifts}';
    expect(body(words)).toBe('duty, Duty, duties, Duties');
    expect(body(words, {}, meadowbrook)).toBe('shift, Shift, shifts, Shifts');
    expect(body('{L:open_shift}, {L:open_shifts}, {L:clock_in}')).toBe(
      'uncovered duty, uncovered duties, book on',
    );
  });

  it('R0-22.AC3 never lowers a label in capitals', () => {
    const wbs = company('Meadowbrook Care', { worker: { singular: 'WBS', plural: 'WBS' } });
    expect(body('{L:worker}, {L:Worker}, {L:workers}', {}, wbs)).toBe('WBS, WBS, WBS');
  });

  it('R0-22.AC4 a label after {count} is singular for 1 and plural for any other number', () => {
    const counted = (count: number, words = '{count} {L:Worker}') => body(words, { count });
    expect([0, 1, 3].map((count) => counted(count))).toEqual([
      '0 Officers',
      '1 Officer',
      '3 Officers',
    ]);
    // As the spec writes them, already plural.
    expect(counted(1, '{count} {L:open_shifts} at {count} {L:sites}')).toBe(
      '1 uncovered duty at 1 site',
    );
    expect(counted(1, '{count} of the {L:shifts}')).toBe('1 of the duties');
  });
});

describe('R0-22 data tokens', () => {
  it('writes shift times in the site zone, across a clock change too', () => {
    const data = {
      when: night,
      time: night.start,
      deadline: night.start,
      date: Temporal.PlainDate.from('2027-02-09'),
      range: {
        from: Temporal.PlainDate.from('2027-02-15'),
        to: Temporal.PlainDate.from('2027-02-19'),
      },
      period: {
        from: Temporal.PlainDate.from('2027-02-08'),
        to: Temporal.PlainDate.from('2027-02-14'),
      },
    };
    expect(body('{when} | {time} | {deadline} | {date} | {range} | {period}', data)).toBe(
      'Tue 9 Feb, 18:00-06:00 GMT | 18:00 GMT | Tue 9 Feb, 18:00 GMT | Tue 9 Feb | ' +
        'Mon 15 Feb to Fri 19 Feb | 8 Feb to 14 Feb',
    );
    expect(body('{when}', { when: night, timeZone: 'America/New_York' })).toBe(
      'Tue 9 Feb, 13:00-01:00 EST',
    );
    const change = { start: at('2027-03-27', '22:00'), end: at('2027-03-28', '06:00') };
    expect(body('{when}', { when: change })).toBe('Sat 27 Mar, 22:00 GMT-06:00 IST');
  });

  it('cuts the company short name at a word, to 15 characters', () => {
    const short = (name: string) =>
      render(message({ push: { title: '{company_short}', body: 'x' } }), {
        company: company(name, {}),
        firstName: 'Aoife',
        data: {},
      }).push?.title;
    expect(short('Harbour Guard Security')).toBe('Harbour Guard');
    expect(short('Meadowbrook Care')).toBe('Meadowbrook');
    expect(short('Fifteen letters')).toBe('Fifteen letters');
    expect(short('Donaudampfschifffahrt GmbH')).toBe('Donaudampfschif');
  });

  it('fails, naming the token, when a value it needs is missing', () => {
    expect(() => body('At {site}')).toThrow('Message TEST-X needs {site}.');
  });

  it('leaves braces that arrive inside a value alone', () => {
    expect(body('At {site}', { site: '{actor} {L:shift}' })).toBe('At {actor} {L:shift}');
  });
});

describe('R0-22 length', () => {
  // 30 characters each.
  const long = {
    site: 'Docklands Main Gate North East',
    position: 'Senior Door Supervisor Level 3',
    person: 'Bartholomew Featherstone-Haugh',
    when: night,
  };
  const words =
    '{person} asked to be released from the {L:shift} at {site} as {position}, {when}. Tap to answer.';

  it('R0-22.AC5 shortens a push, an email subject and an SMS to their limits', () => {
    for (const value of [long.site, long.position, long.person]) expect(value).toHaveLength(30);
    const subject = render(
      message({ email: { subject: '{person} at {site}: {position}, {when}', footer: 'x' } }),
      { company: harbour, firstName: 'Aoife', data: long },
    ).email?.subject;
    const texts = [body(words, long), subject, sms(`{company_short}: ${words}`, long)];
    expect(texts).toEqual([
      'Bartholomew Featherstone-Haugh asked to be released from the duty at Docklands M… as Senior Door Supervis…, Tue 9 Feb, 18:00-06:00 GMT. Tap to answer.',
      'Bartholomew F at Docklands M…: Senior Door…, Tue 9 Feb, 18:00-06:00 GMT',
      'Harbour Guard: Bartholomew Featherstone-Haugh asked to be released from the duty at Docklands... as Senior Door S..., Tue 9 Feb, 18:00-06:00 GMT. Tap to answer.',
    ]);
    expect(texts[0]?.length).toBeLessThanOrEqual(150);
    expect(texts[1]?.length).toBeLessThanOrEqual(78);
    expect(gsm7Length(texts[2] ?? '')).toBeLessThanOrEqual(160);
  });

  it('R0-22.AC5 cuts the site first, then the position, then names, and only as far as needed', () => {
    const fill = (extra: number) => body(`{site}|{position}|{person}${'x'.repeat(extra)}`, long);
    const fields = (extra: number) => fill(extra)?.replace(/x+$/, '').split('|');
    const { site, position, person } = long;
    // 92 characters of fields and bars: 58 more is exactly 150.
    expect(fields(58)).toEqual([site, position, person]);
    expect(fields(59)).toEqual(['Docklands Main Gate North Ea…', position, person]);
    expect(fields(76)).toEqual(['Docklands M…', position, person]);
    expect(fields(77)).toEqual(['Docklands M…', 'Senior Door Supervisor Level…', person]);
    expect(fields(94)).toEqual(['Docklands M…', 'Senior Door…', person]);
    expect(fields(95)).toEqual(['Docklands M…', 'Senior Door…', 'Bartholomew F']);
    expect(fields(112)).toEqual(['Docklands M…', 'Senior Door…', 'Bartholomew…']);
  });

  it('R0-22.AC5 cuts qualification and client last, and leaves short values whole', () => {
    const data = {
      site: 'Quay 4',
      qualification: 'Close Protection Licence',
      client: 'x'.repeat(30),
    };
    const [site, qualification, client] =
      body(`{site}|{qualification}|{client}|${'y'.repeat(100)}`, data)?.split('|') ?? [];
    expect(site).toBe('Quay 4');
    expect(qualification).toBe('Close Prote…');
    expect(client).toMatch(/^x{11,}…$/);
  });

  it('R0-22.AC5 ends a cut with three dots in an SMS', () => {
    const text = sms(`{company_short}: {site} {position} ${'x'.repeat(90)}`, long) ?? '';
    expect(text).toMatch(/^Harbour Guard: \S.{8,}\.\.\. /);
    expect(gsm7Length(text)).toBeLessThanOrEqual(160);
  });

  it('R0-22.AC5 never goes over the limit, even when every field is at its shortest', () => {
    expect(body(`{site} ${'x'.repeat(200)}`, long)).toMatch(/^Docklands M… x+…$/);
    expect(body(`{site} ${'x'.repeat(200)}`, long)).toHaveLength(150);
  });
});

describe('R0-22 SMS', () => {
  it('R0-22.AC6 turns accents, quotes, dashes and odd spaces into plain characters', () => {
    const person = 'Zieliński';
    expect(sms('{person} – “now” — it’s\u00a0on…', { person })).toBe(
      `Zielinski - "now" - it's on...`,
    );
    expect(sms('{person}', { person: 'Łukasz Đặng Åsa Strauß Øystein' })).toBe(
      'Lukasz Dang Asa Strauss Oystein',
    );
  });

  it('R0-22.AC6 gives one segment, whatever is in a name', () => {
    const person = 'Zieliński Жук 李 🙂 {[~]}€';
    const text = sms(`{company_short}: {person} at {site}. ${'€'.repeat(60)}`, {
      person,
      site: 'Docklands Main Gate North East',
    });
    expect(gsm7Length(text ?? '')).toBeLessThanOrEqual(160);
  });
});

/** Every text of a message, by where it is shown. */
const textsOf = ({ push, sms: text, email }: MessageDefinition): Record<string, string> =>
  Object.fromEntries(
    Object.entries({
      'push title': push?.title,
      'push body': push?.body,
      sms: text,
      'email subject': email?.subject,
      'email first line': email?.firstLine,
      'email button': email?.button,
      'email footer': email?.footer,
    }).flatMap(([place, words]) => (words === undefined ? [] : [[place, words]])),
  );

describe('R0-22 every template', () => {
  const all = [...definedMessages.values()];
  const relativeWords = (one: MessageDefinition) =>
    Object.entries(textsOf(one))
      .filter(([, words]) => /\b(today|tonight|tomorrow)\b/i.test(words))
      .map(([place]) => `${one.id}: ${place}`);
  const withoutCompany = (one: MessageDefinition) => {
    if (one.id === 'MSG-03' || one.id === 'MSG-04') return [];
    return [
      ...(one.push && one.push.title !== '{company_short}' ? [`${one.id}: push title`] : []),
      ...(one.sms && !one.sms.startsWith('{company_short}:') ? [`${one.id}: sms`] : []),
    ];
  };

  it('has the two Release 0 messages', () => {
    expect(all.map(({ id }) => id)).toEqual(['MSG-03', 'TEST']);
  });

  it('R0-22.AC7 none says today, tonight or tomorrow', () => {
    expect(all.flatMap(relativeWords)).toEqual([]);
    const wrong = message({
      push: { title: 'x', body: 'Your {L:shift} is tomorrow' },
      sms: 'Tonight: {when}',
      email: { subject: 'Today', footer: 'x' },
    });
    expect(relativeWords(wrong)).toEqual([
      'TEST-X: push body',
      'TEST-X: sms',
      'TEST-X: email subject',
    ]);
  });

  it('R0-22.AC12 each names the company first', () => {
    expect(all.flatMap(withoutCompany)).toEqual([]);
    const wrong = message({
      push: { title: 'New {L:shift}', body: 'x' },
      sms: 'New {L:shift}',
    });
    expect(withoutCompany(wrong)).toEqual(['TEST-X: push title', 'TEST-X: sms']);
  });

  it('R0-22.AC11 refuses a token for an absence, a time-off type, a note or pay', () => {
    for (const token of [
      'absence_category',
      'absence_note',
      'time_off_type',
      'worker_note',
      'note',
      'pay',
      'pay_rate',
      'L:absence_category',
      'L:pay',
    ]) {
      const words = message({
        id: `TEST-${token}`,
        channels: ['sms'],
        sms: `{company_short}: {${token}}`,
      });
      expect(() => defineMessage(words), token).toThrow(`{${token}}, which no message may use`);
      expect(definedMessages.has(words.id)).toBe(false);
      expect(() => sms(`{${token}}`), token).toThrow(token);
    }
  });

  it('R0-22.AC11 a value given under another name is never shown', () => {
    const data = { site: 'Quay 4', absence_note: 'secret' } as MessageData;
    expect(body('At {site}', data)).toBe('At Quay 4');
  });

  it('refuses a message defined twice, or with nothing to send on one of its channels', () => {
    expect(() => defineMessage(testMessage)).toThrow('Message TEST is defined twice.');
    expect(() => defineMessage(message({ id: 'TEST-Y', channels: ['sms'] }))).toThrow(
      'Message TEST-Y has no words for sms.',
    );
  });
});

describe('R0-22 emails', () => {
  const data: MessageData = {
    site: 'Docklands Main Gate',
    position: 'Door Supervisor',
    person: 'Sean Murphy',
    when: night,
    date: Temporal.PlainDate.from('2027-02-09'),
    link: '/schedule?week=2027-02-08&view=mine',
  };
  const email = (from = harbour, changes: MessageData = {}) => {
    const words = render(testMessage, {
      company: from,
      firstName: 'Aoife',
      data: { ...data, ...changes },
    }).email;
    if (!words) throw new Error('The test message has no email.');
    const { subject, firstLine, parts } = words;
    return {
      ...words,
      ...layoutEmail({
        subject,
        firstLine,
        parts,
        url: 'https://app.example.test/schedule?week=2027-02-08&view=mine',
      }),
    };
  };

  it('R0-22.AC8 is HTML and plain text, with every part of the layout in order', () => {
    const { parts, subject, html, text } = email();
    expect(parts.fromName).toBe('Harbour Guard Security via Shift Scheduler');
    expect(subject).toBe('Test message: duty at Docklands Main Gate, Tue 9 Feb');
    const url = 'https://app.example.test/schedule?week=2027-02-08&view=mine';
    const inOrder = [
      'Harbour Guard Security',
      'This is a test for Aoife',
      'Site',
      'Docklands Main Gate',
      'Position',
      'Door Supervisor',
      'When',
      'Tue 9 Feb, 18:00-06:00 GMT',
      'Who',
      'Sean Murphy',
      'View schedule',
      'Sent to you as part of Harbour Guard Security.',
      'To reply, contact Harbour Guard Security directly.',
    ];
    const visible = html.slice(html.indexOf('<body'));
    for (const content of [visible, text]) {
      let from = 0;
      for (const part of inOrder) {
        const found = content.indexOf(part, from);
        expect(found, part).toBeGreaterThanOrEqual(from);
        from = found + part.length;
      }
    }
    // One button, and its link written out below it.
    const written = url.replace('&', '&amp;');
    expect(html.match(/<a /g)).toHaveLength(2);
    expect(html.split(`href="${written}"`)).toHaveLength(3);
    expect(html).toContain(`>${written}</a>`);
    expect(text).toContain(`\n${url}\n`);
    expect(text).not.toMatch(/<[a-z]|&amp;/);
  });

  it('R0-22.AC8 holds no image, script, tracking or anything loaded from elsewhere', () => {
    const { html } = email();
    expect(html).not.toMatch(/<(img|script|link|iframe|object|video|svg|form)\b|url\(|@import/i);
    expect(
      html.match(/https?:\/\/[^/"<]+/g)?.every((it) => it === 'https://app.example.test'),
    ).toBe(true);
    // Nothing is wider than the narrowest phone; the browser test measures it.
    expect([...html.matchAll(/[^-]width[:=]"?(\d+)px/g)].map(([, px]) => px)).toEqual([]);
  });

  it('R0-22.AC8 leaves out the button of a message that opens nothing, and facts it does not have', () => {
    const { html, text } = accountEmail('MSG-03', { code: '482913' });
    expect(html).not.toContain('<a ');
    expect(text).not.toContain('http');
    const withoutTwo = { ...data };
    delete withoutTwo.position;
    delete withoutTwo.person;
    const words = render(testMessage, {
      company: harbour,
      firstName: 'Aoife',
      data: withoutTwo,
    });
    expect(words.email?.parts.details.map(({ label }) => label)).toEqual(['Site', 'When']);
  });

  it('R0-22.AC9 shows markup in a label or a name as text', () => {
    const script = '<script>alert("1")</script>';
    const label = { singular: '<script>x</script>', plural: 'y' };
    const { html, text } = email(company(script, { site: label, schedule: label }), {
      site: script,
      person: `Sean <b>O'Murphy</b> & Co`,
    });
    expect(html).not.toMatch(/<script|<b>/i);
    expect(html).toContain('&lt;script&gt;alert(&quot;1&quot;)&lt;/script&gt;');
    expect(html).toContain('&lt;script&gt;x&lt;/script&gt;');
    expect(html).toContain('Sean &lt;b&gt;O&#39;Murphy&lt;/b&gt; &amp; Co');
    expect(text).toContain(script);
  });

  it('MSG-03 has the exact words of the spec, from the product and not a company', () => {
    const { fromName, subject, text, html } = accountEmail('MSG-03', { code: '482913' });
    expect(fromName).toBe('Shift Scheduler');
    expect(subject).toBe('482913 is your Shift Scheduler sign-in code');
    const firstLine =
      '482913 is your Shift Scheduler sign-in code. It expires in 10 minutes. Never share it.';
    expect(text).toContain(firstLine);
    expect(html).toContain(firstLine);
    expect(text).not.toContain('as part of');
  });

  it('refuses to send a company message as an account email', () => {
    expect(() => accountEmail('TEST', {})).toThrow('Message TEST belongs to a company.');
  });
});
