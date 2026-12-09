# FitSync app visual system

**Direction: bold athletic.** Pure black, one energy colour (lime `#C5F460`) for action and progress, condensed italic display type for headlines and big numbers, and motion that feels like training: rings that fill, bars that rise, numbers that count up.

## Type

- **Google Sans** (`font-sans`, `font-sans-medium`, `font-sans-semibold`, `font-sans-bold`) carries body text and controls. `Txt weight="…"` maps to these.
- **Barlow Condensed** is the athletic display face: `font-display` (700), `font-display-heavy` (800), `font-display-italic` (800 italic) and `font-display-black` (900 italic). Use it uppercase for headlines, stats, step counters and CTA labels. `Display` in `src/components/athletic.tsx` wraps the common sizes.
- Passing a `font-*` class to `Txt` replaces its body weight.
- Both families are SIL Open Font License, loaded in `src/app/_layout.tsx`. `F` in `src/constants/theme.ts` names them for native styles and SVG text.

## Colour

`C` (`theme.ts`) and Tailwind share: `bg`, `panel`, `elevated`, `border`, `brand`, `brand-deep`, `brand-ink` (text on lime), `ink`, `muted`, `subtle`, plus accents `amber`, `teal`, `violet`, `coral` for categories and `danger` for destructive states. Lime means "do this" or "progress"; don't use it decoratively next to a lime CTA.

## Athletic kit (`src/components/athletic.tsx`)

- `Display`, `Eyebrow`: headline and tracked label.
- `GlowOrb`, `PulseGlow`: static or breathing radial light behind hero content.
- `AnimatedNumber`, `StatBlock`: UI-thread count-up numbers (no React re-render per frame).
- `ProgressRing`: sweeping SVG ring.
- `Marquee`: seamless feature ticker.
- `LimeButton`: primary CTA with a breathing halo.

All loops run on the UI thread with Reanimated and stop under system or in-app reduced motion.

## Redesigned so far

- **Sign-in**: animated barbell hero (rotating rings, filling arc, floating PR/streak/volume chips), kinetic headline with a rotating lime word, feature ticker, Google button.
- **Onboarding**: step counter and animated lime progress bar, condensed headlines, goal tiles (2×2), experience strength meters, lime day pills and segments, big display readouts in the height/weight pickers, an "athlete card" review, and a completion screen with a sweeping ring, counting stats and a lime slide-to-enter.
- **Global**: `PrimaryButton` is lime; `PageHeading` and `SectionHeading` use the display face.

Remaining screens still use the previous layouts with the new fonts and tokens.

## Lists and performance

Long lists use `@shopify/flash-list` (v2, New Architecture): exercise library, Explore browse grid and the workout exercise picker. Recycled cells use `recyclingKey` on `expo-image` and `useRecyclingState` for per-item state, so images and flags never leak between rows.

## Foundation

- `src/constants/theme.ts` and `tailwind.config.js` share the colour tokens above.
- `src/app/_layout.tsx` loads the Google Sans and Barlow Condensed weights before the navigator becomes visible.
- `src/components/ui.tsx` provides text, borderless cards, pills, buttons, section headings and the page heading.
- `src/components/motion.tsx` keeps short native press feedback and focus entrances, and respects both system and in-app reduced-motion settings.
- The floating tab bar uses original SVG navigation artwork and an active label to the left of its symbol. It contracts while scrolling down and expands on upward scrolling, near the top, when changing tabs, or when tapping a tab. Native shared values animate the real width and height; touch targets remain at least 44 points. Direction thresholds ignore small reversals and native bounce. System and app reduced-motion preferences are respected, and the blur fallback remains in place.

## Journeys

Home leads with the next workout, then weekly activity, personal plans and daily check-ins. Train puts starting or resuming a session before discovery and saved content. Routine cards have separate, comfortably sized preview and start actions. The live workout header contains long names, and logged sets use a checked state with an explicit undo action.

Library keeps search, categories, published content, loading, empty and retry states. Progress keeps all tracking, targets, histories, export, foreground walks and charts. Its overview/health/history control shares the same segmented pattern as the rest of the app.

Profile groups everyday tools and account preferences, uses the saved weight unit and presents membership separately. Sign-in, onboarding selections, measurement controls, coaching, programs, health import, meals, settings, dialogs and billing use the same surfaces and typography. Purchase offers, prices, subscription terms and restore/manage controls still come from the existing billing flow.

Red remains available for real error or destructive states. Selected muscles use the brand accent. Exercise/media content is retained; decorative palettes and card outlines have been removed.

## Verification

- TypeScript check and Expo lint pass.
- All 19 existing test files pass, including workout/offline, notifications, progress, coaching, health, calendar and billing checks.
- Android Metro export succeeds with Poppins assets bundled locally.
- NativeWind utility generation succeeds.

A device or emulator visual pass is still required. Compilation and automated checks do not establish device layout, accessibility or animation conformance.

Restart Metro with `npm run start:clean` after this change so the NativeWind config and font assets reload in the existing development client. The new font package contains assets and does not add a native module.
