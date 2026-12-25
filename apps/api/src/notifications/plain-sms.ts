import { gsm7Length } from '@app/vendors/messages';

/** Letters and signs that have no plain letter inside them for `normalize` to find. */
const plain: Record<string, string> = {
  ł: 'l',
  Ł: 'L',
  đ: 'd',
  Đ: 'D',
  ð: 'd',
  Ð: 'D',
  ø: 'o',
  Ø: 'O',
  ı: 'i',
  ß: 'ss',
  æ: 'ae',
  Æ: 'AE',
  œ: 'oe',
  Œ: 'OE',
  þ: 'th',
  Þ: 'Th',
  '…': '...',
};

/**
 * The text in GSM-7 (NOTIFICATIONS.md rule 7): one character outside it would more than double the
 * price. "Zieliński" becomes "Zielinski"; a letter with no plain form becomes a question mark.
 */
export function plainSms(text: string): string {
  const unaccented = text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[‘’‚‛′]/g, "'")
    .replace(/[“”„‟″«»]/g, '"')
    .replace(/\p{Pd}|−/gu, '-')
    .replace(/\p{Zs}/gu, ' ');
  return [...unaccented]
    .map((character) => plain[character] ?? character)
    .map((character) => (gsm7Length(character) === undefined ? '?' : character))
    .join('');
}
