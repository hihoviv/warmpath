# WarmPath development log

## Session 1: December 19–20, 2026

**AI assistance used:** Claude (Opus 5.5) in Claude Code. I wrote a detailed specification. The AI planned the architecture, wrote the code, demo data, tests and documentation, ran the app in a browser to test it, and fixed the problems it found.

### What was built (in order)

1. **Foundation.** Vite + React + TypeScript + Tailwind v4 project. Typed models in `types.ts`. localStorage persistence isolated in `services/storage.ts`. A central store (`store/AppStore.tsx`) with `upsert`, `remove`, `setSettings` and an automatic activity log. Fictional scenario in `data/demo.ts`, with dates relative to today.
2. **Design system.** Color tokens as CSS variables (navy ink, ivory paper, muted teal, frost blue), so high-contrast mode can swap them. Fraunces (headings) and Inter (text) fonts bundled locally. Shared classes: `card`, `btn-*`, `field`, `chip`.
3. **Core screens.** Dashboard, calendar (month/week/list), appointment detail, care team, checklists, settings.
4. **Differentiating features.** Open-Meteo weather integration with caching, a demo forecast, an error state and city search. Backup ride planning. Transportation reminders. Rule-based prep sheet with print and copy.
5. **Demo walkthrough.** A 7-step guide whose checkmarks come from real data.
6. **Polish.** Responsive fixes, code splitting, focus handling, accessibility settings.

### Problems found during testing and fixed

| Problem | Fix |
|---|---|
| The lab appointment, not the infusion, showed as "next appointment," which broke the demo story. | Moved the lab visit to 6 days out. |
| With live weather, the scenario's snowstorm might not appear. | The demo scenario defaults to the **labeled** demo forecast. Live is one click away. |
| Three-column layouts were cramped on laptop-width screens. | Switched to three columns only on wide screens (`xl`). |
| Pages scrolled sideways on phones. | Grids got explicit single columns, and section headers wrap. |
| Typing after opening a dialog did nothing (focus was on the close button). | The dialog now focuses its first form field. |
| "Next treatment cycle … same day of the week" was sorted under scheduling. | Removed the over-general keywords "day" and "week". Added a test. |
| The weather card said "beyond forecast range" when the weather service had failed. | That note now appears only when a forecast exists. |
| **A unit test caught this:** the demo data shared one settings object, so changing it could leak into later resets. | Each demo build now gets its own copy. |
| The first download was 820 KB. | The chart pages load on demand (about 370 KB initial). |

### Verified (actually run)

- `npm test`: 7 of 7 unit tests pass.
- `npm run build`: strict TypeScript, no errors.
- In a browser: the whole demo walkthrough (all 7 steps ticked), form validation, create/edit/delete of an appointment, list search, month view, data still present after reload, live Open-Meteo weather, the error state (forced with an invalid location), city search, Largest text, high contrast, and a 375 px phone width on every page with no horizontal scrolling.

### Not verified

- Printing on paper (the print styles were written, but only the screen view was checked).
- Copy-to-clipboard in every browser (it shows an error message if the browser blocks it).
- Screen readers (NVDA/VoiceOver), Safari, and Firefox. Testing used a Chromium-based browser.
- Every page in the week view and at tablet width.

### What I need to review before judging

- [ ] Read `store/AppStore.tsx` and `services/storage.ts` until I can explain how data is saved and why deletes clean up related records.
- [ ] Read `services/weather.ts`: how the API URL is built, and why `travelNote()` gives no health advice.
- [ ] Read `services/prepDoc.ts` and its tests: how keyword categorization works and what its limits are.
- [ ] Read `components/DemoGuide.tsx`: how each step decides it is done.
- [ ] Run the demo myself at least twice, timing it to 3 minutes.
- [ ] Check the wording on every screen for anything that sounds like medical advice.
- [ ] Try it on my own phone.

### Remaining limitations

See the README's "Known limitations" section. The main ones: one device only (perspective switching is simulated), in-app reminders only, 14-day forecast range, and not suitable for real health data.

### Ideas if there's time (not started)

- Export/import data as a file.
- Real accounts and sync with a backend (the storage file is the place to start).
- Add-to-calendar (.ics) export for appointments.
