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

## Session 2: December 20, 2026 (overall improvements)

**AI assistance used:** Claude, asked to review the app and make general improvements. It chose the changes below, tested them in a browser and redeployed.

### Added or improved

| Change | Why |
|---|---|
| Text colors darkened to pass WCAG AA (4.5:1). The old light-gray text measured 3.9–4.5:1, and the amber chips about 4.3:1. | Readability for older users; accessibility. |
| The tab title follows the page; focus moves to the page heading after navigation; Escape closes the phone menu; the calendar no longer claims to be an interactive grid it can't be navigated like. | Screen-reader and keyboard users. |
| Print styles drop the sidebar margin. | The prep sheet printed shifted right. |
| Confirmation messages for every change, with **Undo** after deletes. | Protects against accidental data loss; gives feedback that screen readers announce. |
| The ride form checks caregiver availability ("Outside Sam's usual availability"). | Real coordination help, not just record keeping. |
| Demo: Jordan is always available on the infusion morning. Sam is afternoons only, which is why a volunteer backup makes sense. | The demo dates move with today, so the story has to stay consistent. |
| Add to calendar / Export to calendar (.ics). | Families already live in Google, Apple or Outlook calendars. |
| Backup download and restore in Settings, with file validation. | Removes the "clearing browser data loses everything" limitation. |
| Create/update/delete rules moved to `store/records.ts` and unit-tested. | The cleanup rules are now provably correct, and easier to explain. |

Tests went from 7 to 17.

### Verified in the browser

Contrast values (calculated), page titles on all 8 pages, the availability hint for Jordan and the warning for Sam, deleting the demo appointment and fully restoring it with Undo (ride, reminders and checklist link came back), calendar file contents, a damaged backup being rejected with no data changed, toast placement, and no sideways scrolling at 375 px.

### Not verified

- Restoring a *valid* backup through the file picker. The parser is unit-tested and the file-reading path was exercised by the damaged-file test, but a successful restore wasn't clicked through.
- Importing the .ics file into an actual calendar app.

### What I need to review

- [ ] `store/records.ts` and its tests (how cleanup works).
- [ ] How Undo works in `store/AppStore.tsx` (the `snapshot` ref) and its limit.
- [ ] Try "Add to calendar" with my own calendar app.

## Session 3: December 20, 2026 (more functional)

**AI assistance used:** Claude, asked to make the site "better and more functional overall."

### Added

| Feature | Why it matters |
|---|---|
| **Readiness list** on each upcoming appointment (dashboard, calendar list, appointment page) | One glance shows what still needs arranging. It asks for a backup ride only when winter weather is forecast. |
| **Repeating appointments** (every 1–4 weeks, 2–12 visits) | Treatment often runs in cycles; entering each visit by hand is tedious. |
| **Click a calendar day to add** an appointment on that date | Expected calendar behavior. |
| **Clinic phone** (tap to call), **Call/Text** on caregiver cards, **pre-written text reminder** to the driver | Coordination happens by phone. The phone's own apps do the sending. |
| **Patient profile** editing in Settings | Before this, the patient's name couldn't be changed. |
| **Blank workspace** option | Lets the app be used beyond the demo. |
| Menu badge for open help requests | Caregivers can see when someone needs help. |

### Fixed while testing

- The blank-workspace confirmation said "Backup restored." Each action now has its own message.
- A blank workspace now uses live weather. Resetting to the demo brings back the demo snowstorm, so the story stays consistent.
- The confirm buttons said "Yes, delete" for resets. They now say "Yes, reset" and "Yes, clear everything".
- The clinic phone number wrapped mid-number.

Tests went from 17 to 21.

### Verified in the browser

Readiness list and badge, clicking Jan 4 created 4 visits three weeks apart (all at 10:00), call and text link contents, saving the profile (name updated in the switcher), blank workspace, reset back to the demo, no sideways scrolling at 375 px.

### Not verified

- Tapping the call and text links on a real phone (checked the link contents only).

## Session 4: December 20, 2026 (motion and polish)

**AI assistance used:** Claude, asked for "nice UI/UX changes and slightly better animations between pages."

- **Page transitions:** each page fades in and its cards rise in a short stagger.
- **Sliding menu highlight** that glides to the page you choose; the mobile menu slides in from the side.
- **Micro-interactions:** buttons press in slightly, dialogs scale in, toasts slide up, checkmarks pop when something is completed.
- **Loading skeleton** in place of "Loading…" for the chart pages.
- **Snowfall** on the next-appointment and weather cards, shown only when snow is in the forecast for that day (decorative, hidden from screen readers).
- All motion is off when **Reduce motion** is on in Settings or in the device's own settings; snowfall is also hidden in High contrast.

Verified in the browser: page fade and stagger finish, the menu highlight lands on the right item, the dialog animates and still focuses its first field, Reduce motion disables page animation and snowfall, the mobile menu slides in, no sideways scrolling at 375 px. 21 tests pass.

## Session 5: December 20, 2026 (features for judges)

**AI assistance used:** Claude suggested features likely to stand out; I picked three.

| Feature | What it does |
|---|---|
| **Works offline** | A service worker saves every built file on the first visit (the build writes the exact file list into `sw.js`; no new packages). The app then opens and works with no connection. Weather is network-first with the last forecast as fallback. Offline banner, install-to-home-screen manifest and icons. |
| **Storm plan** | A printable one-page plan for the next 7 days: rides, backups with phone numbers, forecast, "if a ride falls through", who to call, help arranged. |
| **Care coverage** | Dashboard counts for the next 30 days: confirmed rides, backup rides on winter-weather days, help requests with a volunteer, fully ready appointments, number of helpers. Counts only, no health scoring. 3 new tests. |

### Bugs found while testing offline

- **Chart pages failed offline.** They were saved, but the server sends `Vary: Origin`, and the browser's module requests include an Origin header, so the cache lookup missed. Fixed with `ignoreVary`.
- **A failed page download left a blank screen.** It now shows "This page couldn't load" with a reload button.
- `vite preview` used the wrong base path, so it didn't match the live site. Fixed so preview tests the real setup.

### Verified

With the built site's server stopped: all 9 pages opened from the saved copy, and the offline banner appeared. A new version replaced the old saved copy and cleaned it up. 24 tests pass.

### Not verified

Installing to a phone home screen, printing the storm plan on paper, and switching off real Wi-Fi (I stopped the server and simulated the browser's offline signal instead).

## Session 6: December 20, 2026 (more functional)

**AI assistance used:** Claude, asked to work out what would make the app more functional and then build it.

I looked for the biggest gaps in daily use and picked three:

| Gap | Fix |
|---|---|
| Nothing leaves the device (no sync), so family had to be told everything by hand | **Share as text**: the storm plan, and an **Ask** button on open help requests. Uses the phone's share sheet, or copies on desktop. If copying is blocked, the text appears selected so it can be copied by hand. |
| Routine chores had to be re-entered every week | **Repeating tasks** (every 1, 2 or 4 weeks). Marking one done adds the next. If it was finished late, the next date skips ahead past today. Ticking it again doesn't make duplicates. 1 new test. |
| Finding things meant clicking through pages | **Quick search** (Ctrl/⌘+K or /) across appointments, tasks, people, pages and quick actions, with keyboard navigation. |

### Found while testing

The in-app browser blocks clipboard access, which showed that copying can fail in real browsers too. Instead of only an error message, the text now opens selected and ready to copy. Also fixed double brackets around phone numbers in the shared text.

### Verified in the browser

- Searching "jordan" and "lab", then Enter, opened the right page.
- A weekly task, marked done, created next week's copy with the right message.
- The storm plan text is correct.
- The copy fallback appears with the text selected.
- Search opens from the phone header, and there's no sideways scrolling at 375 px.

25 tests pass.

### Not verified

The share sheet on a real phone (my test browser is desktop).

## Session 7: December 20, 2026 (big changes)

**AI assistance used:** Claude, asked for "improvements and some big changes."

| Change | Details |
|---|---|
| **Dark mode** | A full night palette using the existing color variables, with Light / Dark / Match device options in Settings and a switch in the menu. Chart bars and tooltips use theme colors. The logo keeps its own navy. High contrast still takes priority. |
| **This week** page | A day-by-day agenda for the next 7 days: rides come before the appointments they lead to, and tasks come after timed items. Caregivers see only their own items by default, and switching "Viewing as" resets the filter. **Read aloud** uses the browser's speech synthesis. 2 new tests. |
| **Welcome screen** | Shown on the first visit: what WarmPath does and doesn't do, then Explore the demo or Start with a blank workspace. It doesn't come back after a reload. |

### Found while testing

- The menu switch said "Dark mode" while already dark (it read the page before the theme was applied). It now reads the setting.
- The "open tasks" chart bars were hard-coded light gray and glared in dark mode.
- The week filter didn't change when switching person.
- Spoken text had stray " , " separators.

### Verified

- Every page checked in dark mode, at desktop and 375 px.
- The welcome screen's two buttons, and that it stays dismissed.
- Jordan's week shows only their ride and the appointment they drive to.
- The spoken text for a day is correct.

27 tests pass.

### Not verified

Hearing the speech. My test browser has no voices installed, so check it on a real computer.

## Session 8: December 20, 2026 (fixing real-world problems from a review)

**AI assistance used:** Claude, given an outside review of real-world problems and asked to "find solutions for all of these and ways to integrate them in the website."

| Problem from the review | What I did |
|---|---|
| No cross-device coordination | Didn't fake sync. Added **Send [caregiver] their week**, which turns their 7-day agenda into a message. The "simulated profiles" label stays. |
| Missed reminders when the app is closed | Calendar export now includes alerts 1 day and 2 hours before, so the phone's calendar does the reminding. Settings explains this. |
| A requested backup counted as arranged | Readiness now has three states: done, waiting for confirmation, missing. Coverage, alerts and the storm plan count confirmed rides only. Added a "Driver unavailable" status. |
| Too much manual entry | Saved clinics (address and phone filled in from past visits), Duplicate appointment, and editing a whole series at once. |
| Overwhelming interface | **Simple view** on Today: big text, next visit, who's driving, large Call buttons, read aloud. |
| Return rides overlooked | Rides are "to the appointment" or "home afterward", with an optional flexible "call when ready" pickup. Readiness checks for a ride home. |
| Weather uses only one location | Partly solved: the page names the forecast's place and says a clinic elsewhere may differ. Per-clinic forecasts are listed as a limitation. |
| Personal info in shares | Every share opens a preview with Hide phone numbers / Hide addresses and a forwarding warning. |

Smaller items: availability checked over the whole trip and for overlapping rides by the same driver; "No questions this time"; postponed and cancelled statuses; rescheduling moves the rides and asks drivers to confirm again; the forecast's real update time (also correct for the offline copy); a backup reminder plus a request for persistent storage; and accept/decline for assigned tasks.

### Found while testing

- JavaScript's date parser turned nonsense text into the year 2000, so the forecast time check now verifies the format first. A unit test caught this.
- The dashboard's All/Mine task filter didn't reset when switching person (the same bug fixed on the Week page in session 7).
- Two identical "Text Jordan a reminder" buttons; each now names its ride.

### Verified in the browser

Readiness showing "waiting for confirmation" for the requested ride home; the whole-trip warning for Jordan (free until 12:00, ride home 12:30–1:15); postponing, then rescheduling, which moved both rides an hour and set them back to Requested; Jordan's week preview with addresses hidden; Sam accepting a task; and Simple view at 375 px.

40 tests pass.

### Not verified

The calendar alarms actually going off on a phone, the phone share sheet (my test browser has no touch screen), and the persistent-storage request (browsers decide quietly).

## Session 9: December 20, 2026 (visual polish)

**AI assistance used:** Claude, asked to "make the UI look a lot nicer."

- Cards now have softer, layered shadows, rounder corners and a faint top highlight. The page background gains a warm glow in the lower left to balance the frosty one at the top.
- The primary button has a subtle navy gradient that turns teal on hover. In dark mode it is light teal with dark text.
- The sidebar has a soft winter-to-warm gradient. The active page uses a gradient pill.
- Page headings are larger, with a teal eyebrow and a short accent line. Chips are rounded.
- Heads up has an icon badge and a count. Care coverage numbers sit in their own tiles.
- Readiness labels are simply "Ride there" / "Ride home", so they no longer read "Ride there confirmed (waiting for confirmation)".
- Fixed: the "Appointment" tag overflowed the narrow forecast column (it is now a small "Visit" pill), and a centered wrapped button label on Care team.

Checked in light, dark and 375 px. High contrast turns off the gradients and shadows. 40 tests pass.

## Session 10: December 20, 2026 (signature visuals for the UI award)

**AI assistance used:** Claude, asked to "make it look better" to compete for best UI.

- **Illustrated Today hero.** A hand-built SVG winter scene (no images or libraries): snowy hills, pines, and a winding path that leads to a house with a lit window. The name WarmPath becomes a picture. The sky follows the time of day (morning, afternoon, evening), and dark mode always shows the night sky with a moon and twinkling stars. The path lamps and window glow flicker gently. Reduce motion stops this, and high contrast hides the scene completely. Screen readers skip it.
- **Ticket card for the next appointment.** A big date block (month, day, weekday) and a "In 4 days" chip. Address, rides and weather sit in tiles with icons.
- **Care coverage rings.** Each stat has an icon inside a progress ring: teal when complete, amber when not.
- **Phone tab bar.** A floating, frosted bar with Today, Week, Calendar, Care team and More, within thumb reach. The demo guide moves up above it.

Checked in light, dark, high contrast and 375 px. Found and fixed while checking: the scene was cropped so the house fell off the edge; coverage labels overflowed at 4 across; the date ticket stretched on phones; and high contrast left an empty gap where the scene was. 40 tests pass.

## Session 11: December 20, 2026 (carrying the new look to every page)

**AI assistance used:** Claude, asked for "better UI" after the Today redesign.

| Where | Change |
|---|---|
| Every page | A page icon badge next to each heading, matching the menu icon. Custom rounded checkboxes with a drawn check mark (thicker borders in high contrast). |
| This week | Rebuilt as a timeline: date badges on a vertical line (today highlighted), and color-coded rows (teal appointments, blue rides, amber tasks). Empty days collapse to one line. Phones drop the side column so the text has room. |
| Appointment page | The same date ticket as Today. Readiness shows "Ready: 1 of 5" with a segmented meter (striped for waiting) and colored pills. This also applies on Today. |
| Calendar | Today has a gradient date marker, cells highlight on hover, weekends are lightly shaded, and event pills have a teal accent edge. |
| Care team | Each caregiver card has an accent bar in their own color and a 7-day strip showing which days they're usually free (exact hours are still listed and read to screen readers). |
| Winter planning | Each forecast day has a temperature range bar scaled to the week, like a weather app. Heavy snow days are tinted and get a bold snow badge. |

Checked in light, dark, high contrast and 375 px. Found and fixed while checking: the timeline squeezed text on phones. 40 tests pass.

## Session 12: December 20, 2026 (from playful to refined)

**Feedback:** "now it's too kiddish."

What I toned down:
- **Hero:** the cartoon scene (sun, pine trees, house, twinkling stars, flickering lamps) became three soft, abstract ridgelines with one fine dotted path ending in a small warm light. The colors are muted versions of the time-of-day sky. The snowfall animation on cards is gone.
- **Surfaces:** flat navy buttons and menu pill instead of gradients, smaller corner radii, lighter shadows, square-ish tags instead of rounded pills, neutral gray eyebrow labels, and a much fainter background glow.
- **Removed:** the gradient page-icon badges.
- **Quieter details:**
  - Readiness is plain text with a thin meter.
  - Agenda rows use plain gray icons, and appointments get a thin teal edge.
  - Caregiver availability is letters with thin bars.
  - Forecast snow is text rather than colored badges.
  - The coverage rings are thinner.

The layout and features are unchanged. Checked in light, dark and 375 px. 40 tests pass.
