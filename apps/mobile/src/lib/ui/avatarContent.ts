/**
 * Story 32.11 (UX-DR64; DESIGN.md Components "avatar"): what an avatar shows,
 * as one pure function. The photo when there is one (cover), else the first
 * letter of the first name, else a `user` silhouette while no name exists. The
 * two spines differ on "initials" (EXPERIENCE) and "first letter" (DESIGN); the
 * design owns the visual, so the first letter wins.
 *
 * The letter is the first whole character after any leading space, never half
 * of a surrogate pair: an emoji (with its skin tone, variation selector, joiner
 * sequence, keycap or flag pair) is kept whole and shown as it is. A letter is
 * upper-cased when upper-casing keeps it one character ("é" to "É"; "ß" stays,
 * because its capital is two letters). Pure: no react-native import, and no
 * regular-expression property escape, which the device JavaScript engine may
 * not have.
 */

export type AvatarContent =
  | { readonly kind: 'photo'; readonly uri: string }
  | { readonly kind: 'letter'; readonly letter: string }
  | { readonly kind: 'silhouette' };

const SILHOUETTE: AvatarContent = Object.freeze({ kind: 'silhouette' });

/** Spaces, no-break spaces, zero-width characters and the byte-order mark: nothing a member would call a first letter. */
function isBlank(point: number): boolean {
  return (
    point === 0x20 ||
    (point >= 0x09 && point <= 0x0d) ||
    point === 0xa0 ||
    point === 0x1680 ||
    (point >= 0x2000 && point <= 0x200b) ||
    point === 0x2028 ||
    point === 0x2029 ||
    point === 0x202f ||
    point === 0x205f ||
    point === 0x3000 ||
    point === 0xfeff
  );
}

/** Marks that continue the character before them: combining marks, variation selectors, emoji skin tones, tag characters and the keycap. */
function isExtender(point: number): boolean {
  return (
    (point >= 0x0300 && point <= 0x036f) ||
    (point >= 0x1ab0 && point <= 0x1aff) ||
    (point >= 0x1dc0 && point <= 0x1dff) ||
    (point >= 0x20d0 && point <= 0x20ff) ||
    (point >= 0xfe00 && point <= 0xfe0f) ||
    (point >= 0xfe20 && point <= 0xfe2f) ||
    (point >= 0x1f3fb && point <= 0x1f3ff) ||
    (point >= 0xe0020 && point <= 0xe007f)
  );
}

const ZERO_WIDTH_JOINER = 0x200d;

function isRegionalIndicator(point: number): boolean {
  return point >= 0x1f1e6 && point <= 0x1f1ff;
}

/** The first whole character of `text` (already without leading blanks), or '' when there is none. */
function firstCharacter(text: string): string {
  const points = Array.from(text);
  if (points.length === 0) return '';
  let end = 1;
  const first = points[0].codePointAt(0) ?? 0;
  if (isRegionalIndicator(first) && points.length > 1 && isRegionalIndicator(points[1].codePointAt(0) ?? 0)) end = 2;
  while (end < points.length) {
    const point = points[end].codePointAt(0) ?? 0;
    if (isExtender(point)) {
      end += 1;
    } else if (point === ZERO_WIDTH_JOINER && end + 1 < points.length) {
      end += 2;
    } else {
      break;
    }
  }
  return points.slice(0, end).join('');
}

function capital(character: string): string {
  const upper = character.toUpperCase();
  return Array.from(upper).length === Array.from(character).length ? upper : character;
}

/** The first letter of the first name, upper-cased; '' when `name` is empty or only blanks. */
export function firstLetterOf(name: string | null | undefined): string {
  if (typeof name !== 'string') return '';
  const points = Array.from(name);
  let start = 0;
  while (start < points.length && isBlank(points[start].codePointAt(0) ?? 0)) start += 1;
  return capital(firstCharacter(points.slice(start).join('')));
}

export function avatarContent(name: string | null | undefined, photoUri?: string | null): AvatarContent {
  const uri = typeof photoUri === 'string' ? photoUri.trim() : '';
  if (uri !== '') return Object.freeze({ kind: 'photo', uri });
  const letter = firstLetterOf(name);
  return letter === '' ? SILHOUETTE : Object.freeze({ kind: 'letter', letter });
}
