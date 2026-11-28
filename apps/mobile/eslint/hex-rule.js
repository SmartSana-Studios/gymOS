// Story 32.2 (FR-252, UX-DR11): no hard-coded colour in a screen. A string or
// template literal that holds a hex colour (# then 3, 4, 6 or 8 hex digits) or
// an rgb()/rgba() call fails the lint, so the one place for colour values is
// src/constants/tokens.ts. Applied by eslint.config.js to src/** except test
// files and the token file; files still carrying literals are listed in
// hex-allowlist.json, which can only shrink (src/lib/hexLiterals.test.ts).
//
// The patterns are exported as RegExp objects too, so the ratchet test scans
// with exactly what the selectors match.

// "#" not preceded by "&" (an HTML entity such as &#123;), 3, 4, 6 or 8 hex
// digits, not followed by another letter or digit ("#hashtag" is a word).
const HEX_SOURCE = '(?:^|[^&])#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{4}|[0-9a-fA-F]{3})(?![0-9a-zA-Z_])';
const RGB_SOURCE = '\\brgba?\\(';

const HEX_PATTERN = new RegExp(HEX_SOURCE);
const RGB_PATTERN = new RegExp(RGB_SOURCE, 'i');

const MESSAGE =
  'Hard-coded colour. Colour values live in src/constants/tokens.ts only; read them with useTheme().';

// Two selectors, one per pattern, each matching a string literal (including a
// JSX attribute string) or a template literal chunk. esquery reads a regex
// between slashes, so the sources above hold no "/".
const selectors = [
  {
    selector: `:matches(Literal[value=/${HEX_SOURCE}/], TemplateElement[value.raw=/${HEX_SOURCE}/])`,
    message: MESSAGE,
  },
  {
    selector: `:matches(Literal[value=/${RGB_SOURCE}/i], TemplateElement[value.raw=/${RGB_SOURCE}/i])`,
    message: MESSAGE,
  },
];

module.exports = { HEX_PATTERN, RGB_PATTERN, MESSAGE, selectors };
