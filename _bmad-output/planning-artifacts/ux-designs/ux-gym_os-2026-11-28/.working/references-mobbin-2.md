# Mobbin references, second pass (iOS) — 2026-11-28

Adds to `prds/prd-gym_os-2026-11-28/research-references.md`. Read from screenshots; not tested on a device.

## Membership pass / check-in code
- [Nike Run Club Pass](https://mobbin.com/screens/fc470692-d84c-40fe-bef1-a924cb6f5bbc): name, "member since", one large QR on a plain card. Nothing else competes with the code.
- [lululemon membership pass](https://mobbin.com/screens/06965159-2fc4-4ec1-9646-6aaad970e039): the brand colour fills the screen behind a white card holding the QR. Shows how a tenant colour can frame a high-contrast code.
- [CLEAR pass](https://mobbin.com/screens/3cc1d99f-7942-48b5-825a-3301157d164a): a patterned brand band above the QR, "Member since" in a large numeral.
- [Shangri-La Circle](https://mobbin.com/screens/1c46893c-c975-4b9a-854d-3839e3dc7d7f): card with illustration, tier and balance. Serif display plus sans body.
Pattern: the QR sits on a white (light) tile even in dark UIs, with a brand-coloured frame. The code is the dominant element.

## Payment waiting and status
- [MoonPay order status](https://mobbin.com/screens/f5692db8-3524-4280-a7d7-cc85875837de): amount as the headline, a vertical three-step timeline (Pending, Processing, Updating balance), and "You can safely close this screen. We'll let you know when it's complete." Closest match to a mobile-money pending state.
- [Shell "Authorizing…"](https://mobbin.com/screens/c0ee33a7-bdf1-4583-bb04-1f22244067f3): one icon, one line of state, one paragraph that sets expectation.
- [Deliveroo "Payment in progress"](https://mobbin.com/screens/0d8f7ef0-5115-400e-b6b4-d396519c4ea8) and [Klarna](https://mobbin.com/screens/2208f0b0-e28a-40ee-a62f-ada88ff7c0e3) ("don't close this window"): the instruction not to leave is a common pattern, but for mobile money the member must leave to approve on their phone, so the copy must say the opposite.

## Profile
- [Hevy](https://mobbin.com/screens/f4d2dd73-7a30-4a55-9229-fda8a1c7b39a), [Strava](https://mobbin.com/screens/51bce98c-d1b4-40d0-b47e-77a024c21d85): name, three stat numerals in a row, then a weekly chart.
- [Ladder](https://mobbin.com/screens/b3e5ddf6-f89e-4bec-91b3-864a586f1eff): large name, a row of ring stats, badge shelf under tabs.
- [Sweatcoin](https://mobbin.com/screens/0f4b326f-2d38-48b6-a20b-72ec8267fdda): plan name as a large word with a "Change" action, member-since line.
Pattern: identity at top, a stat strip, then content. Settings sit behind a gear, not in the main scroll.

## Arabic right-to-left
- [talabat](https://mobbin.com/screens/2cc6e184-8778-4d5f-a8bd-97904e30ddae): fully mirrored layout, Arabic headings in a heavy weight, Latin brand names left unmirrored inside the Arabic text, Western digits ("30%", "4.0+"), carousels that start from the right. A working example of the PRD's Western-digit and bidi-isolation rules.
Only one Arabic result was returned; onboarding and notification references are not covered.
