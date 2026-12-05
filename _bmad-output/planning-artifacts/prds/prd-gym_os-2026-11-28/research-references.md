# Reference research: Gymnation kit vs shipped app, and Mobbin patterns

Written 2026-11-28. Method: read two Gymnation kit boards (`ux-gym_os-2026-07-04/imports/gymnation-ui-kit-home.png`, `-class.png`) and ran three Mobbin iOS searches (home, class schedule, streak/progress). Not yet covered: onboarding, profile, check-in QR, payments, notifications, empty/error states. Compared against `00-current-state-audit.md`, which covers only Home and the shared primitives, so the comparison below is partial and unverified on a device.

## 1. What the Gymnation kit does that the shipped app does not (read from the boards)

- **Photography carries the screens.** Full-bleed hero images on class detail, image tiles for categories (Bodyweight, Dumbbell, Row, Tread), image-led list rows with the title laid over the picture.
- **Varied layouts per screen, not one container.** Hero banner, 2-column tile grid, one segmented stat strip (streak / workout goal / steps), tabbed lists (Classes, Plans, Trainers), bottom sheets for date and filter.
- **One high-chroma accent used sparingly.** A neon lime for the primary action, selected state and progress. Everything else is black, white and photography.
- **Outlined pills for filters and selection, a single filled pill for the primary action.**
- **Condensed uppercase display type for headings**, regular weight for body. Closer to what the app already uses (Barlow).

Gap, as a hypothesis: Epic 15 (2026-09-02) deliberately dropped photography ("white-label multi-tenant, per-gym stock photography would look generic") and kept the card pattern. The kit's character comes mostly from the part that was dropped. This is a reading of the images against the audit, not a tested cause.

## 2. Patterns on Mobbin (iOS)

| Pattern | Seen in | Note |
|---|---|---|
| Home as a sequence of different modules (date strip, hero programme, challenge, insights) with strong size contrast | [Centr](https://mobbin.com/screens/781957fc-8d0b-4687-82b7-ec9b92c97e21), [Tempo](https://mobbin.com/screens/2d33804b-c137-4f11-b057-fbf984ca16f7), [Future Pro](https://mobbin.com/screens/7381582a-b1e7-4598-a33c-d167466de0c2) | Hero module is much larger than the rest |
| Dark home with one greeting line, mono-spaced labels, portrait photography | [Equinox+](https://mobbin.com/screens/a11854df-7179-446b-9270-5a1522914279) | Premium feel from type and photos, not from cards |
| Class schedule as a plain list: time, class name, coach photo, no card chrome | [Open](https://mobbin.com/screens/1e339d42-4e73-4aab-b876-429c65c0a3d7), [ClassPass](https://mobbin.com/screens/a9206935-ea96-4974-9f61-c65467311d3c) | Dividers and whitespace instead of boxes |
| Week date strip as the schedule's navigation | Open, Equinox+ (https://mobbin.com/screens/5723cb09-e064-490d-adc3-128f5f6e8fc3), ClassPass | Common to all three |
| Streak as a hero number plus flame | [Hevy](https://mobbin.com/screens/d9d34fad-9f60-4040-b53c-61bd8f6f8be9), [adidas Running](https://mobbin.com/screens/9d27ac65-a9fa-4bad-98e6-3b48462e1337), [Strava](https://mobbin.com/screens/02f8ff4a-0d9d-492b-8be8-08fb9e9fe486) | Number is the largest element on the screen |
| Streak or milestone as a shareable moment | [Ladder](https://mobbin.com/screens/71401625-f188-4059-9d11-3b2e3f032e29), Hevy | Relevant to the existing celebration route |
| Weekly progress as a month grid with filled days | Strava | Matches the app's calendar and streak features |
| Trend tiles with a big numeral and a 7-dot week row | [Withings](https://mobbin.com/screens/4f910ac9-dadf-443e-a79c-9bfc293ee5af) | Light, calm alternative to ring charts |

## 3. Implications (observations, not decisions)

- Every reference screen has one dominant element. The shipped Home has none.
- Most references use photography or large imagery on at least Home and the class or programme screens. Per-gym photography is the open question: the gym's own photos, a platform image set, or none.
- Plain lists with dividers appear in the schedule screens of the strongest references. The card is not the only container available.
- All references are consumer apps. None shows per-tenant branding, so how a gym accent coexists with the platform look is not answered by Mobbin and needs its own design work.
- No Arabic or right-to-left examples were searched yet.
