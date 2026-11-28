# Research: competitors, design devices, theming, RTL, African context

Date: 2026-11-28. Method: generic web searches (no product or company names from the brief), page fetches of the key sources, one Mobbin lookup. Research only; no scope decisions.

Evidence quality warning: web search returned mostly vendor marketing, agency blogs and student critiques. Where a claim rests on a single vendor or secondary source it is marked (V) vendor, (S) secondary, (P) primary/official, (U) unverified. Several fetches of design-critique pages returned thin or no body text; those gaps are stated explicitly.

---

## 1. White-label / multi-tenant gym member apps

### Key findings

Branding depth comes in three tiers across the market (FitBudd guide, V, written by a competing white-label vendor):
1. Surface theming: tenant logo and colours inside the vendor's shared app (clients still download the vendor's app). Example named: TrueCoach.
2. Full app branding: own app icon, name and store listing under the gym's name.
3. Content/experience branding: naming, onboarding, welcome messages, on-demand video, branded sign-up site.

Theming depth is shallow almost everywhere. Every vendor page I could read describes logo + primary/secondary colours + icon + splash screen. None describes layout changes per tenant, typography changes, or tenant-controlled light/dark mode. FITR is the only one found that states primary/secondary/background/text colour plus light and dark modes (search-result summary of FITR help article, V, not opened).

Named examples:
- **Glofox (ABC Glofox)**: standalone branded app; studio name, logo, colours, app icon; studio is publisher on App Store and Google Play; members see no Glofox branding; push notifications "on brand". Member screens listed: live timetable, booking, waitlists, visual floor/bike maps for spot choice, membership/payment info, in-app store (memberships, credit packs, drop-ins, retail) with Apple Pay/Google Pay, barcode self check-in, door access integration, on-demand videos/articles (gateable), attendance and transaction history, iFrame-embedded custom content. Page lists no pricing. Source (P/V): https://www.glofox.com/features/custom-branded-app/
- **Virtuagym**: "fully customizable" white label with own logo and colours (V, search summary). FitBudd comparison says icon, name, colours, store listing customisable (V). Reviewers on Capterra call the interface user-friendly; one praised a "nine tiles on the dashboard" home. Sources: https://business.virtuagym.com/custom-mobile-app/ ; https://www.capterra.com/p/132191/Virtuagym/reviews
- **PushPress**: icon, splash, colours, menu items, home-screen background image (changeable monthly), store listing, plus a custom link on home. Setup needs only a logo and a home background image. Add-on pricing sources conflict ($81/month current page vs $97 in a 2021 post). Sources (search summaries, V): https://www.pushpress.com/branded-member-app ; https://help.pushpress.com/en/articles/8349519-configuring-member-app-and-branded-app-features (direct fetch of the product page returned 404, so details are from search snippets).
- **Wodify**: branded app add-on from $79/month, white-glove setup and store submission (V). Product page is mostly a waitlist. https://www.wodify.com/products/branded-app
- **Trainerize (ABC Trainerize)**: logo and brand colours on login screen, buttons, top nav bar, graphs and icons; three tiers; custom icon, splash on login; store listings only on top tier (V, search summary). https://www.trainerize.com/features/custom-branded-fitness-apps/
- **Mindbody**: no evidence found of a true white-label app; one competitor table says "No" (V, weak). Reviews call the branded app "minimal and chaotic" (TrustRadius), design "rudimentary" (Software Advice), plus crashes and frequent logouts (G2 summary, Capterra). https://www.trustradius.com/reviews/mindbody-2022-03-31-15-05-09 ; https://www.g2.com/survey_responses/mindbody-review-5072095
- **TeamUp, Gymdesk, Zen Planner, Hapana, Exercise.com**: nothing retrieved (unverified).

Platform-policy constraint worth knowing (P): Trainerize published that Apple's App Store policy changed so brands "can no longer submit many white-label apps that are identical in code and functionality"; personalised icons alone are no longer enough, so "differentiation" is required. The article did not name the guideline number; it also floated a single container app with a swapped icon. Source: https://www.trainerize.com/blog/its-all-about-differentiation-changes-coming-to-custom-branded-fitness-apps/ . This is the one finding with direct bearing on how far per-gym branding must go beyond colour+logo.

What the home foregrounds (verified for Glofox listing only; others inferred): schedule/booking and membership status are the primary jobs; PushPress foregrounds a gym-supplied background photo plus menu items; Virtuagym reviewers describe a tile dashboard.

Look-and-feel reception (store reviews not retrievable; software-review sites only):
- Criticism clusters around stability and speed, not aesthetics: Wodify member app "sometimes slow and often needs to be un/reinstalled" (Capterra); G2 themes app issues/slow/bugs. One low-volume JustUseApp review says the redesign "looks the same ... with some slightly different colors" and misses the dark background (S, unreliable). https://www.capterra.com/p/159663/Wodify/reviews/ ; https://justuseapp.com/en/app/1563729830/wodify-client/reviews
- Praise: ease of use and navigability (Glofox, Virtuagym, Wodify "good history of past workouts and progress").
- I found no review that explicitly says these apps "look generic"; the sameness problem across tenants is an inference from the Apple differentiation policy, not a reviewer finding.

### Confidence
Verified: Glofox feature list (fetched); Trainerize differentiation notice (fetched); FitBudd tier taxonomy (fetched, vendor). Inferred: that theming is shallow everywhere (absence of evidence in marketing pages). Unverified: Mindbody white-label status, TeamUp/others, actual App Store/Play review text.

---

## 2. Praised consumer fitness apps: distinctive design devices

Honest summary: primary design analysis for these apps was thin. Most results were Pratt student critiques, teardown aggregators and Dribbble concepts. What is verified is below; everything else is flagged.

- **WHOOP** (S, https://www.925studios.co/blog/whoop-design-breakdown): oversized type for the primary metric (Recovery score) readable at arm's length, small secondary text; a narrow green/yellow/red system where each hue has a fixed meaning on near-black; three-tier progressive disclosure (overview, trend, deep dive) each on its own screen; home as three tiles (Recovery, Strain, Sleep) that are "a doorway, not a destination"; motion that preserves spatial context between tiers. WHOOP's own page on its information designer returned 403. Community thread asks for a light mode (dark-only is a known complaint): https://www.community.whoop.com/t/light-dark-mode/1034.md . Font claims (Inter, lime accent) come from a design-reference aggregator and are unverified.
- **Hevy** (S): praised as minimal and fast; 2-tap set logging; checkmark animation when a set completes; custom-logo loading animation instead of a generic spinner; looping 3D exercise demos. Critiques: logging screen is dense for beginners, early paywall. Hevy's founder article says the team prepared "a library of reusable components, a text & color style guide, and an icon library" before building and built in React Native. Sources: https://screensdesign.com/showcase/hevy-workout-tracker-gym-log ; https://www.hevyapp.com/how-we-built-hevy/ (P)
- **Nike Training Club** (S, thin): library with duration/level/intensity/equipment filters, pre-workout overview card (duration, focus, equipment), video previews, scheduling, "Train and Collect" achievement gamification, six-step onboarding without a paywall. Pratt critique finds it intuitive but notes difficulty is not shown on the first page. No source verified NTC typography or photography direction. https://screensdesign.com/showcase/nike-training-club-wellness ; https://ixd.prattsi.org/2023/09/design-critique-nike-training-club-iphone-app/
- **Strava** (S/P): five labelled tabs Home, Maps, Record, Groups, You with Record centred (confirmed visually on Mobbin screens, https://mobbin.com/screens/fc8edd78-81e8-48c6-a3fe-b24e971627fd ); home is a social feed, not personal metrics (Pratt 2026 critique, https://ixd.prattsi.org/2026/02/design-critique-strava-ios-app-3/ ); activity cards lead with a map thumbnail in brand orange; 2025 Record redesign overlays live metrics on the map. Illustrated challenge badges were redesigned by an agency "with motivation in mind" (https://itsnicethat.com/news/illo-strava-graphic-design-illustration-200123 , not opened). Custom typeface "Boathouse" appears only on an AI-prompt aggregator: unverified.
- **Gymshark Training** (S): Tom's Guide says photos/videos "feel like they belong in a more premium app", "clean, modern, minimal"; users note no leaderboard/community. https://www.tomsguide.com/wellness/fitness/gymshark-training-app-review-effective-workouts-for-free
- **Apple Fitness / activity rings** (P): HIG says rings are for Move/Exercise/Stand only, on black, cannot be recoloured or have opacity changed, not used for branding. https://developer.apple.com/design/human-interface-guidelines/activity-rings.md . Apple tab-bar guidance: each tab has symbol plus short text title; SF Symbols recommended; no current max tab count found. https://developer.apple.com/design/human-interface-guidelines/tab-bars.md
- **Ladder** (S): onboarding frames the user as joining a coach "team"; haptics per rep; dashboard criticised for many equally weighted cards without prioritisation (a Screensdesign teardown). https://screensdesign.com/showcase/ladder-strength-training-plans
- **Peloton** (S): has a design system called Kinetic (Figma customer story, P: https://www.figma.com/customers/peloton-speeds-up-design-handoff-by-5x-with-figma/ ); token-level colour claims (near-black plus single red) are from an unofficial aggregator, unverified.
- **Fitbod**: nothing retrieved.

Devices that recur across the verified sources: one primary metric at very large scale; a single semantic colour system on a neutral base; progressive disclosure instead of one card type for everything; motion on the moment of completion (set done, rings closing) rather than decoration; brand-specific rather than generic loading/empty states; labelled tab bars with 5 items.

### Confidence
Verified: WHOOP devices as described by one agency (S); Hevy and NTC features as described by teardown aggregator; Apple HIG rings and tab-bar text; Strava tab order. Unverified: all typeface claims, photography direction claims for NTC/Peloton/Gymshark, Fitbod, tab-bar patterns beyond Strava/Apple HIG.

---

## 3. What makes apps read as generic / AI-generated, and fixes

Practitioner consensus (all blog/essay level, not research; the topic is new):
- Cause: models and templates default to the most common, well-documented patterns when product context is missing; the "AI look" is mostly defaults. https://dev.to/alanwest/how-to-fix-the-ai-generated-look-in-your-frontend-1ahh ; https://geekyants.com/blog/why-everything-your-ai-builds-looks-the-same
- Specific tells named: identical same-sized cards (icon, heading, text) repeated; nested cards flattening hierarchy; the same rounded-corner-plus-shadow on every component; one sans (Inter) for everything with default weights and tracking; default palette; same icon family everywhere (lucide/Material); centred layouts; filler copy ("Empower", "Unlock"); per-component radius/spacing drift.
- Fixes named: define a type scale, spacing, radius and colour as semantic tokens once; pair a distinctive display face with a body face; one deliberate card vocabulary (borders/contrast instead of shadow+radius) and avoid nested cards; asymmetric layouts; one clear priority per screen; real content and specific numeric copy before layout; style references / anti-examples; lint rules banning default classes. The geekyants piece frames this as five layers: foundations, components, product rules, examples/anti-examples, enforcement. (The cited articles do not substantively cover photography or bespoke iconography; those recommendations in the brief are not backed by a source I retrieved.)
- Corroboration from product teardowns: Ladder dashboard criticised for equally weighted cards; WHOOP uses tiles of different importance and a hero number.
- Another source set (uxdesign.cc "AI design isn't ugly, it's fluent", builtin.com "AI makes bad design look good enough", Medium/Towards AI "10 signs") appeared in results but I could not read them (403 or paywall); treat as unverified.

### Confidence
Verified: the dev.to and GeekyAnts articles were fetched. Medium confidence that the tells match the owner's perceived problem (one card pattern, Material icons, same text styles) because the tells list matches closely, but this is the writers' opinion, not measured.

---

## 4. Dark + light theming with per-tenant accent

Findings:
- Use semantic role tokens, not raw values: Android guidance says assign colours by role ("on-primary rather than on-blue"), build light and dark schemes, and ideally contrast themes. https://developer.android.com/design/ui/mobile/guides/styles/color (P, fetched)
- Material 3 derives a full scheme from one source colour via HCT (hue, chroma, tone): five key colours, tonal palettes, and role pairs (container / on-container) whose tone gaps are designed for accessible contrast; light and dark have separate tone assignments. Tone, not hue, drives contrast. Some hues cannot be both vivid and light (yellow) or vivid and dark; physical limits matter for very pale or very dark brand colours. Same source. Implementation: Material Color Utilities (TypeScript package exists). https://github.com/material-foundation/material-color-utilities (P, README seen via search only)
- Guardrails for tenants: validated pairings enforced via tokens; derive text-on-accent automatically from contrast; CI contrast checks; restrict tenant value ranges. Sources (S): Victoria Ripple design system https://ripple.sdp.vic.gov.au/design-system/design/theming-guidance-for-designers ; Cieden multi-brand colour guide https://cieden.com/book/sub-atomic/color/multibrand-app-color-system ; Texas DIR notes contrast matrix must be regenerated for custom tokens https://dir.texas.gov/txds/accessibility/color-contrast/
- WCAG thresholds (P): text 4.5:1 (3:1 for large text, 18pt or 14pt bold) under SC 1.4.3; UI components and state indicators 3:1 against adjacent colours under SC 1.4.11. https://www.w3.org/WAI/WCAG21/Understanding/contrast-minimum ; https://www.w3.org/WAI/WCAG21/Understanding/non-text-contrast
- Dark theme: Material's dark-theme page lists #121212 base surface, desaturated accents, 15.8:1 and 4.5:1 reference ratios, elevation overlays (page fetched as outline only). https://m2.material.io/design/color/dark-theme.html
- Android guidance also warns not to use colour as the only affordance, and to keep a restrained palette; muted accent on primary actions makes them blend in, so primary actions should use the vibrant role.
- A brand accent that works as a button fill on dark can fail as text on white (and vice versa). Standard practice implied by sources: one tenant seed produces separate light-mode and dark-mode accent tones plus a computed on-accent colour, rather than one hex used everywhere. This synthesis is mine; no source states the full recipe for multi-tenant apps (unverified as a named best practice).

### Confidence
Verified: Android/Material colour doc, WCAG thresholds. Inferred: the per-tenant recipe. Unverified: how any named gym vendor does it (none documented).

---

## 5. Arabic / RTL pitfalls

React Native / Expo (P, verified): https://reactnative.dev/docs/i18nmanager
- `allowRTL` and `forceRTL` changes "take effect on the next app start", persist across restarts; docs say avoid `forceRTL` in production because it needs a full restart and gives poor UX. `isRTL` is true if forced; false if allowRTL is false; otherwise true only if the device language is RTL and, on iOS, the app lists that language in knownRegions, on Android `supportsRtl="true"` is set. `swapLeftAndRightInRTL` swaps left/right style props; absolutely positioned elements and animations may need manual `isRTL` handling.
- Expo `expo-localization` config plugin: `supportsRTL` (default true), `forcesRTL` (default false), `supportedLocales`; plugin props need a new native binary; on iOS the device language must be in `supportedLocales`. https://docs.expo.dev/guides/localization/ (P via search summary)
- Practical consequence: an in-app language switch to or from Arabic requires an app restart (reload) when the device language differs; community posts claim no-restart workarounds (GeekyAnts) and an `expo-rtl` package, both unverified. Expo forum reports RTL only activating after restart when device language was English.
- Use start/end (logical) style props instead of left/right; mirror only directional icons.

Mirroring and numerals:
- Apple HIG: reverse order of numerals that show progress or counting; never flip the numeral glyphs themselves; use leading/trailing constraints. Material bidirectionality page lists icons, numbers, clocks, progress bars, text fields, mixed content (page body not retrievable). Sources: https://developer.apple.com/design/human-interface-guidelines/right-to-left ; https://m2.material.io/design/usability/bidirectionality.html (outline only)
- Mirror icons that imply direction (back, forward, progress, send); do not mirror play, checkmarks, clocks, media-transport icons, phone numbers or maths (S: Material/Wikimedia Codex guidance as summarised).
- Numerals: Maghreb uses Western digits (0-9) in practice; most of the Middle East uses Eastern Arabic-Indic digits; Egypt and Sudan use both; usage varies within countries (sources: Wikipedia and W3C alreq draft, S, https://github.com/w3c/alreq/wiki/Arabic-numerals-%28Draft%29 ). Apple notes digit choice is a locale question. Consistency across UI, notifications and receipts matters most (DEV checklist, S). Not verified: Algeria, Tunisia, Mauritania, Sudan specifics; no source on the right default for a Cameroon/Chad-type Arabic-speaking gym member.
- Mixed-direction text: phone numbers, currency codes (XAF/FCFA), Latin gym names and QR codes embedded in Arabic need bidi isolation (U+2068/U+2069 or equivalent); frameworks do not fix this automatically (DEV checklist, S: https://dev.to/jam-techcirkle/an-rtl-checklist-that-catches-what-frameworks-miss-jcd , fetch 404 so from search summary).
- Typography: Noto Sans Arabic UI is the Android system default for Arabic (S: https://www.Github.com/jvarn/arabic-system-font-stack ); Cairo, Noto Naskh Arabic and Almarai are commonly listed for apps (Shakuro, S); Arabic often needs different sizing than Latin (Mozilla bug thread suggests Arabic fonts often need ~30% size adjustment in some contexts; old, U). Some Android devices lack proper Arabic shaping tables in system fonts, and Unity reports fixed missing glyphs by bundling Noto Sans Arabic as fallback (S/U). Bundling a font costs APK size; no figures found.
- Process lessons (S, vendor blogs): design RTL from the first sketch rather than mirror at the end (Careem anecdote), engage translators early, test on a device set to Arabic. Dialect: Gulf vs Egyptian vs Levantine tone differs; Francophone/Sahelian Arabic audience not covered by any source.
- The "20 to 40 percent conversion lift" for RTL store listings is an unsupported vendor claim; ignore.
- No retrieved case studies of RTL in fitness or fintech apps with real lessons beyond generic checklists (an Arabic-first Saudi fitness app and a Dubai fitness UX case study exist but I could not read their content).

### Confidence
High for React Native/Expo mechanics (official docs fetched). Medium for numeral geography (Wikipedia-grade). Low for font/performance claims. Mixed-direction pitfalls are well known but only blog-sourced here.

---

## 6. African context

Verified or reasonably sourced:
- **Mobile money in Cameroon**: Orange Money 2025 about 1.431 billion transactions worth 17,176 bn FCFA; MTN MoMo about 1.291 billion worth 15,491 bn FCFA (EcoMatin, French, partly paywalled, S: https://ecomatin.net/cameroun-orange-conserve-la-tete-du-mobile-money-malgre-lacceleration-de-mtn ). MTN and Orange handle about 95% of electronic transactions (Budde, S). Mobile money contributes over 5% of GDP (GSMA via press, S: https://www.financialafrik.com/2025/04/14/cameroun-le-mobile-money-contribue-a-5-du-pib/ ). Adult adoption 29.9% in 2017 to 42.7% in 2022 (INS, via press). Camtel announced a third platform, Blue Money (2026, S). A new 4 FCFA per-transaction duty was introduced by the 2025 finance law (GSMA via press).
- **Payment flow UX**: mobile-money collection is a USSD/STK push the customer approves on their phone; the app waits for webhook/polling. Practitioner guidance (vendor blogs, S, mostly Ghana/Rwanda): treat a timeout as unknown not failed; poll with backoff (about 5, 10, 20, 40 seconds); do not issue a second prompt for at least about 90 seconds; reuse idempotency keys; give a self-service fallback (dial the operator's approvals menu, e.g. *170# for MTN in Ghana); prompt windows quoted from about 60 seconds to 5 minutes and conflicting. Sources: https://dev.to/deval123/a-timeout-is-not-a-failure-4a9d ; https://kolonell.com/en/blog/momo-ussd-timeout-retry-kumasi-2026 ; https://developer.notchpay.co/accept-payments/mobile-money.md . No official MTN MoMo or Orange Money Cameroon documentation retrieved: verify directly.
- **Wave (Senegal)**: app-to-app payments bypassing USSD, QR codes, 1% transfer fee and free deposit/withdrawal; Orange Money cut to 0.8% in response; QR cards for non-smartphone users; critics say Wave "didn't bring any new technology", success was pricing and marketing; cash still widely used. Wave claims 75% of Senegalese adults have an account (self-reported). Sources: https://restofworld.org/2022/how-wave-is-disrupting-francophone-africas-mobile-money-market/ (fetched) ; https://african.business/2023/04/technology-information/senegal-is-experiencing-mobile-money-revolution-says-waves-west-africa-director . Wave's app UX specifics were not documented in any source I could open.
- **Fitness/wellness apps in Africa** (mostly short press/profile items, S): Manyactive (Kenya, M-Pesa integrated, marketplace for gyms and trainers, 2020-era coverage), PayGym (Nigeria, 2025 single-subscription gym access), Classvisa, Kocha, FitStark, Grow Kinesis, The Well-Being Collective, Ahead Fitness (Nigerian gym; support via in-app chat, WhatsApp and call). Sources: https://afrikanheroes.com/?p=27590 ; https://thesun.ng/paygym-transforming-fitness-access-in-nigeria/ ; https://apps.apple.com/app/id6749767378 . No UX teardown of any of these found. None confirmed to be Francophone/Arabic.
- **WhatsApp**: described as the operating system of African SMEs for sales and support (Techeconomy, S: https://techeconomy.ng/whatsapp-operating-system-for-african-smes ). In-chat payment links are emerging (Payaza "Chat & Pay", April 2026; Paystack links with MoMo in Ghana) but not established in South Africa and not found for Cameroon/Francophone markets. Nothing found on WhatsApp usage in Cameroon specifically (unverified).
- **Device and data conditions**: Android about 82-83% of mobile web traffic in Cameroon, iOS about 17-18% (StatCounter 2026, web traffic not ownership, S: https://gs.statcounter.com/os-market-share/mobile/cameroon ). Dominant Android versions 13 and 12 per StatCounter. Data price: only an old A4AI-based 2019 figure (about $3.48/GB, Cameroon among the more expensive, S: https://techweez.com/2019/03/22/africas-most-expensive-countries-to-buy-1gb-of-mobile-data/ ); current Cameroon price not found. Low-bandwidth practice (S, agency blogs): cache locally, queue actions for sync, show connectivity state not blank screens, compress and lazy-load images, keep install size small; one source warns a separate "lite" build doubles maintenance. No rigorous recent field study.

### Confidence
Verified: Cameroon mobile-money totals (as reported in press), Wave facts from Rest of World. Unverified: WhatsApp in Cameroon, current data prices, low-end device RAM profile, any African gym app's UX conventions, official operator API behaviour.

---

## Implications for a PRD (observations only)

- Competitor branding is mostly logo + 2 colours + icon + splash; a deeper theme (accent-driven surfaces, imagery, tenant home photo as PushPress does) would exceed the typical market offering, and Apple's differentiation policy (Trainerize notice) makes identical-code per-tenant apps a store-review risk.
- Reviews of incumbents criticise crashes, slowness and logouts far more than looks; performance on mid-range Android is a competing quality attribute to the visual revamp.
- Praised apps use one dominant hero metric, a semantic colour system and varied-weight tiles; "same-sized cards for everything" is the named anti-pattern, and the same practitioners recommend defining type scale, radius and semantic tokens first.
- A single tenant seed colour needs derived light/dark accent tones and a computed on-accent colour; Material HCT tooling exists in TypeScript and WCAG 4.5:1 / 3:1 thresholds are the acceptance numbers; very pale or very dark seeds are the failure cases to test.
- React Native RTL: switching to/from Arabic needs an app restart; Expo needs `supportedLocales` and a new native build; absolutely positioned elements, directional icons and embedded LTR runs (phone numbers, FCFA amounts, Latin names) need explicit handling.
- Digit choice for Arabic is locale-dependent (Maghreb Western, Mashreq Eastern, Egypt/Sudan mixed); no source says which default suits the target gyms.
- Mobile-money pending/timeout states are a core UX surface (treat timeout as unknown, backoff polling, fallback instructions); MTN and Orange dominate Cameroon, with Camtel a possible third.
- Android is about 82-83% of mobile traffic in Cameroon; data cost and low-end device figures for the target gyms are unverified and could be gathered from the owner's own analytics.
