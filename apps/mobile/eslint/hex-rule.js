// Story 32.2 (FR-252, UX-DR11), widened by Story 38.3: no hard-coded colour in a
// screen. The one place for colour values is src/constants/tokens.ts. Applied by
// eslint.config.js to src/** except test files, the token file and the files in
// hex-allowlist.json (empty since Story 38.3, so the rule is on everywhere).
//
// What fails the lint:
//  - a string or template chunk holding a hex colour (# then 3, 4, 6 or 8 hex digits);
//  - a colour function call: rgb(), rgba(), hsl(), hsla(), hwb(), lab(), lch(), oklab(), oklch();
//  - a string that is exactly a CSS named colour in lower case ("white", "red", "navy"),
//    except "transparent", which carries no colour, and a named colour as one word of a
//    composite style value ("0 2px 4px black" under boxShadow, a filter, a gradient);
//  - a 0x number of six or more digits (a colour written as a number, 0xE0971F);
//  - PlatformColor and DynamicColorIOS, called, imported or read from a namespace
//    (ReactNative.PlatformColor): a colour read from the OS.
//
// The patterns are exported as RegExp objects too, so the ratchet test counts
// with exactly what the selectors match.

// "#" not preceded by "&" (an HTML entity such as &#123;), 3, 4, 6 or 8 hex
// digits, not followed by another letter or digit ("#hashtag" is a word).
const HEX_SOURCE = '(?:^|[^&])#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{4}|[0-9a-fA-F]{3})(?![0-9a-zA-Z_])';
const RGB_SOURCE = '\\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch)\\(';

// The CSS named colours, lower case, without "transparent". A whole string must equal one ("tan", "gold", "red"); a sentence that contains one is prose.
const NAMED_COLOURS = [
  'aliceblue', 'antiquewhite', 'aqua', 'aquamarine', 'azure', 'beige', 'bisque', 'black', 'blanchedalmond', 'blue', 'blueviolet', 'brown', 'burlywood',
  'cadetblue', 'chartreuse', 'chocolate', 'coral', 'cornflowerblue', 'cornsilk', 'crimson', 'cyan', 'darkblue', 'darkcyan', 'darkgoldenrod', 'darkgray',
  'darkgreen', 'darkgrey', 'darkkhaki', 'darkmagenta', 'darkolivegreen', 'darkorange', 'darkorchid', 'darkred', 'darksalmon', 'darkseagreen',
  'darkslateblue', 'darkslategray', 'darkslategrey', 'darkturquoise', 'darkviolet', 'deeppink', 'deepskyblue', 'dimgray', 'dimgrey', 'dodgerblue',
  'firebrick', 'floralwhite', 'forestgreen', 'fuchsia', 'gainsboro', 'ghostwhite', 'gold', 'goldenrod', 'gray', 'green', 'greenyellow', 'grey', 'honeydew',
  'hotpink', 'indianred', 'indigo', 'ivory', 'khaki', 'lavender', 'lavenderblush', 'lawngreen', 'lemonchiffon', 'lightblue', 'lightcoral', 'lightcyan',
  'lightgoldenrodyellow', 'lightgray', 'lightgreen', 'lightgrey', 'lightpink', 'lightsalmon', 'lightseagreen', 'lightskyblue', 'lightslategray',
  'lightslategrey', 'lightsteelblue', 'lightyellow', 'lime', 'limegreen', 'linen', 'magenta', 'maroon', 'mediumaquamarine', 'mediumblue', 'mediumorchid',
  'mediumpurple', 'mediumseagreen', 'mediumslateblue', 'mediumspringgreen', 'mediumturquoise', 'mediumvioletred', 'midnightblue', 'mintcream',
  'mistyrose', 'moccasin', 'navajowhite', 'navy', 'oldlace', 'olive', 'olivedrab', 'orange', 'orangered', 'orchid', 'palegoldenrod', 'palegreen',
  'paleturquoise', 'palevioletred', 'papayawhip', 'peachpuff', 'peru', 'pink', 'plum', 'powderblue', 'purple', 'rebeccapurple', 'red', 'rosybrown',
  'royalblue', 'saddlebrown', 'salmon', 'sandybrown', 'seagreen', 'seashell', 'sienna', 'silver', 'skyblue', 'slateblue', 'slategray', 'slategrey', 'snow',
  'springgreen', 'steelblue', 'tan', 'teal', 'thistle', 'tomato', 'turquoise', 'violet', 'wheat', 'white', 'whitesmoke', 'yellow', 'yellowgreen',
];
const NAMED_SOURCE = `^(?:${NAMED_COLOURS.join('|')})$`;
// A named colour as one word of a longer value: after the start, a space, a comma or "(", and before the end, a space, a comma or ")". Only looked for under
// the style keys whose value is a composite that carries a colour; everywhere else a sentence that contains a colour name is prose.
const NAMED_WORD_SOURCE = `(?:^|[\\s,(])(?:${NAMED_COLOURS.join('|')})(?=$|[\\s,)])`;
const COMPOSITE_KEY_SOURCE = '^(?:boxShadow|textShadow|dropShadow|filter|background|backgroundImage|experimental_backgroundImage|border|borderTop|borderRight|borderBottom|borderLeft|outline)$';

// A numeric literal as written in the source: 0x followed by six or more hex digits (underscore separators allowed).
const HEX_NUMBER_SOURCE = '^0[xX][0-9a-fA-F_]{6,}$';
const PLATFORM_COLOR_SOURCE = '^(?:PlatformColor|DynamicColorIOS)$';

const HEX_PATTERN = new RegExp(HEX_SOURCE);
const RGB_PATTERN = new RegExp(RGB_SOURCE, 'i');
const NAMED_PATTERN = new RegExp(NAMED_SOURCE);
const HEX_NUMBER_PATTERN = new RegExp(HEX_NUMBER_SOURCE);
const PLATFORM_COLOR_PATTERN = new RegExp(PLATFORM_COLOR_SOURCE);
const NAMED_WORD_PATTERN = new RegExp(NAMED_WORD_SOURCE);
const COMPOSITE_KEY_PATTERN = new RegExp(COMPOSITE_KEY_SOURCE);

const MESSAGE =
  'Hard-coded colour. Colour values live in src/constants/tokens.ts only; read them with useTheme().';

// esquery reads a regex between slashes, so none of the sources above holds a "/".
const textSelectors = [
  {
    selector: `:matches(Literal[value=/${HEX_SOURCE}/], TemplateElement[value.raw=/${HEX_SOURCE}/])`,
    message: MESSAGE,
  },
  {
    selector: `:matches(Literal[value=/${RGB_SOURCE}/i], TemplateElement[value.raw=/${RGB_SOURCE}/i])`,
    message: MESSAGE,
  },
  {
    selector: `:matches(Literal[value=/${NAMED_SOURCE}/], TemplateLiteral[expressions.length=0] > TemplateElement[value.cooked=/${NAMED_SOURCE}/], Property[key.name=/${COMPOSITE_KEY_SOURCE}/] > Literal[value=/${NAMED_WORD_SOURCE}/], Property[key.name=/${COMPOSITE_KEY_SOURCE}/] > TemplateLiteral > TemplateElement[value.raw=/${NAMED_WORD_SOURCE}/])`,
    message: MESSAGE,
  },
  {
    selector: `:matches(CallExpression[callee.name=/${PLATFORM_COLOR_SOURCE}/], ImportSpecifier[imported.name=/${PLATFORM_COLOR_SOURCE}/], MemberExpression[property.name=/${PLATFORM_COLOR_SOURCE}/], MemberExpression[property.value=/${PLATFORM_COLOR_SOURCE}/])`,
    message: MESSAGE,
  },
];

// A colour written as a number. Kept apart so the one file that holds the accent test inputs (src/lib/accentFixtures.ts: ten 0x numbers and the fixture names
// "grey" and "red", which accent.test.ts pins) can be exempted from this selector and the named-colour one and still be held to the rest.
const numberSelector = {
  selector: `Literal[raw=/${HEX_NUMBER_SOURCE}/]`,
  message: MESSAGE,
};

const selectors = [...textSelectors, numberSelector];
// Hex, colour functions and the native colour API: what the accent fixtures file is still held to.
const selectorsForFixtures = [textSelectors[0], textSelectors[1], textSelectors[3]];

module.exports = {
  HEX_PATTERN,
  RGB_PATTERN,
  NAMED_PATTERN,
  HEX_NUMBER_PATTERN,
  PLATFORM_COLOR_PATTERN,
  NAMED_WORD_PATTERN,
  COMPOSITE_KEY_PATTERN,
  NAMED_COLOURS,
  MESSAGE,
  selectors,
  selectorsForFixtures,
};
