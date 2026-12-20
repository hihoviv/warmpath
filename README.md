# WarmPath

**Making the journey through winter care easier.**

WarmPath is a web app that helps cancer patients and their caregivers handle the *logistics* of winter: appointments, rides, backup plans when snow hits, everyday help like groceries and snow clearing, and getting ready for each visit.

It handles logistics only. It never interprets symptoms, recommends medication, judges medical urgency, or replaces the care team.

Built for the CodeTheCure Winter Hackathon 2026–2027.

**Try it live:** https://hihoviv.github.io/warmpath/ (fictional demo data, saved only in your browser)

---

## The problem

In winter, getting to an oncology appointment can turn into a logistics project. A snowstorm can cancel a ride. Icy walkways need clearing. A caregiver may only be free on certain mornings. The questions you meant to ask get forgotten in the rush. All of this usually lives in scattered texts, calendars and sticky notes.

WarmPath puts it in one place and connects it to the weather forecast, so a family can see early that, for example, "the infusion is Tuesday, 7 inches of snow are forecast, and we don't have a backup ride yet."

## Features

| Area | What works |
|---|---|
| **Dashboard** | A **Care coverage** summary for the next 30 days (appointments with a confirmed ride, winter-weather days with a backup ride, help requests with a volunteer, appointments fully ready, and how many people are helping). Plain counts, no scores. Date and local weather, next appointment (with ride, forecast and links), heads-up panel, today's prep checklist, outstanding tasks (All / Mine), rides, who's available today, upcoming appointments, recent activity, quick actions. Every widget reads live app data. |
| **Appointments** | Month, week and list views; click any day to add an appointment on it; repeating appointments for treatment cycles (every 1–4 weeks, up to 12 visits); create, edit, delete; location, notes and questions; mark completed or reopen; filter upcoming/past/all; search across name, clinic, address, notes and questions; export upcoming appointments to Google, Apple or Outlook Calendar (.ics). |
| **Appointment page** | A readiness list (ride confirmed, backup ride when winter weather is forecast, checklist done, questions written), clinic phone you can tap to call, one-tap pre-written text reminder to the driver, weather for that day, primary and backup rides, attached checklist, related tasks, notes, questions, one-click backup-plan creation, Add to calendar (rides included in the event). |
| **Storm plan** | One printable page for the coming 7 days: each appointment with its ride and backup ride (driver phone and pickup time), that day's forecast, what to do if a ride falls through, who to call, and help arranged this week. Made for the fridge, in case phones or internet go down. |
| **Welcome screen** | First-time visitors get a short introduction (what WarmPath does, and what it never does), then choose **Explore the demo** or **Start with a blank workspace**. |
| **This week** | One day-by-day list of appointments, pickups and tasks for the next 7 days, with each day's weather. Caregivers see only their own rides and tasks. **Read aloud** speaks a day's plan using the browser's built-in speech (not AI), for patients with low vision or who prefer listening. |
| **Dark mode** | Light, dark, or match the device (Settings, or the switch in the menu). Every text color stays at WCAG AA contrast. High contrast mode takes priority over dark. |
| **Quick search** | Press Ctrl+K / ⌘K (or /), or use the Search button, to find any appointment, task, person or page, or start an action (add appointment, add task, request a ride). Arrow keys and Enter work. |
| **Share as text** | Because nothing syncs between devices, plans can be sent out as text. **Share as text** on the storm plan, and **Ask** on any open help request, open the phone's share sheet (Messages, WhatsApp, email) or copy to the clipboard. If the browser blocks copying, the text appears selected so it can be copied by hand. WarmPath never sends anything itself. |
| **Works offline** | After the first visit the whole app is saved on the device (service worker), so it opens and works with no connection. An offline banner explains what still works; live weather shows the last forecast downloaded. It can also be installed to the home screen. |
| **Winter planning** | Live forecast from Open-Meteo (current conditions + 7 days), or a clearly labeled **demo forecast**. Appointments next to their day's forecast, snowfall chart, backup ride planning, user-defined transportation reminders, checklist progress, logistics due this week. Error state with retry and demo fallback. |
| **Care team** | Repeating tasks (every 1, 2 or 4 weeks; the next one is added when one is marked done). Caregiver profiles (add/edit/remove) with Call and Text links, a menu badge counting open help requests, weekly availability (the ride form warns when a driver isn't usually free at the pickup time), shared week schedule, quick help requests (ride, groceries, meal, snow clearing), task filters, "I'll do it" claiming for caregivers, completion chart, activity timeline. |
| **Checklists** | Reusable templates (create/edit/delete), checklists from a template or blank, attach to an appointment, add/remove/check items, progress bars. |
| **Prep sheet** | Turns an appointment's notes, questions, rides, forecast, checklist and tasks into a printable sheet. Questions are grouped by topic. Copy as plain text or print. |
| **Settings** | Patient profile, text size (4 levels), high contrast, reduced motion, in-app reminder preferences, °F/°C, date and time format, preferred location (city search), dashboard widget toggles, backup download and restore (validated before anything is replaced), demo reset, and a blank workspace for use beyond the demo. All saved. |
| **Perspectives** | Switch between the patient (Elena) and three caregivers (Jordan, Sam, Priya) to see each person's view. |
| **Feedback and Undo** | Every change is confirmed in a small message that screen readers announce. Right after a delete, **Undo** brings everything back, including rides and reminders that were removed with it. |
| **Rides done honestly** | A ride is **Requested**, **Confirmed**, **Driver unavailable** or **Cancelled**, and only a confirmed ride counts as arranged: the readiness list shows "waiting for confirmation", and Care coverage counts confirmed backups only. Each ride is **to the appointment** or **home afterward**, and a ride home can be **flexible** ("call when ready") because visits run long. The ride form checks the driver's availability for the **whole trip**, not just the pickup minute, and warns when the driver already has another ride at that time. |
| **Changes of plan** | Appointments can be **postponed** or **cancelled** (with a reminder to tell the drivers, and one click to cancel the rides). Changing the date logs "rescheduled to…", moves the rides by the same amount, and sets confirmed rides back to Requested because the driver agreed to the old time. Repeating visits are linked as a **series**: one edit can update all later visits. **Duplicate** copies an appointment a week later, and **Saved clinic** fills in the address and phone from earlier visits. **No questions this time** counts as done. |
| **Accepting tasks** | Assigning a task to someone else asks them to accept it ("Waiting for Sam to accept"). In their view they get **Accept** or **Can't do it**, which turns it back into an open request. Care coverage only counts accepted help. |
| **Share preview** | Everything shared (storm plan, help requests, a caregiver's week) opens a preview first, with **Hide phone numbers** and **Hide addresses** switches and a reminder that messages can be forwarded. **Send [caregiver] their week** on the Care team page turns that person's 7-day agenda into a message, as an honest substitute for real sync. |
| **Reminders when closed** | Calendar export (.ics) includes alerts 1 day and 2 hours before each appointment, so the phone's own calendar reminds people even when WarmPath isn't open. |
| **Simple view** | A big-text Today screen with only the essentials: next appointment, who is driving, large **Call** buttons, what's still to do, and Read aloud. |
| **Backup reminder** | Settings shows when the last backup was made, and Today gives a heads-up once it's a week old. Downloading a backup also asks the browser to keep WarmPath's storage from being cleared automatically. |
| **Demo walkthrough** | A floating guide with 7 steps. Each checkmark is based on real app data (for example, step 4 ticks only when a backup ride actually exists). |

## Run it locally

You need [Node.js](https://nodejs.org) 20 or newer.

```bash
cd warmpath
```

```bash
npm install
```

```bash
npm run dev
```

Then open the address it prints (usually http://localhost:5173).

Other commands:

```bash
npm test
```

```bash
npm run build
```

`npm test` runs the unit tests. `npm run build` type-checks the code and creates a production build in `dist/`, which can go on any static host because the app uses hash-based URLs (`/#/winter`).

## Three-minute demo walkthrough

The app opens with fictional data and the demo guide in the bottom-right corner.

1. **Dashboard (0:00–0:30).** Point out today's weather, the **Heads up** panel (it already warns that heavy snow is forecast for the infusion day), and the next-appointment card.
2. **Review the appointment (0:30–0:55).** Click **Open appointment**. Show the date, address, Jordan's confirmed ride and the "Weather that day" card: heavy snow, 7 inches.
3. **Check the weather (0:55–1:20).** Open **Winter planning**. Show the 7-day forecast with the appointment day highlighted, the snowfall chart, and the **Live weather / Demo weather** switch. Explain that demo data is always labeled.
4. **Create a backup ride (1:20–1:50).** Back on the appointment, click **Create backup plan**. Try saving it empty to show validation, then enter "Northside Volunteer Drivers" and save. The dashboard warning now says the backup ride is in place.
5. **Assign a caregiver task (1:50–2:15).** Switch **Viewing as** to Jordan. On **Care team**, click **I'll do it** on the open meal request. The task list, the chart and the activity timeline update.
6. **Complete the checklist (2:15–2:35).** On the appointment page, tick the remaining checklist items. The progress bar fills and the dashboard updates.
7. **Generate the prep sheet (2:35–3:00).** Click **Prep sheet**. Show the grouped questions, the ride and weather summary, then **Print** or **Copy text**.

**Bonus, if there's time:** turn off Wi-Fi and reload. WarmPath still opens, shows the offline banner, and the **Storm plan** still prints. That's the point: storms knock out internet.

To start over, use **Reset demo data** in the guide or in Settings.

## How the code is organized

```
src/
  types.ts              Typed data models (Appointment, Task, Transport, Person…)
  data/demo.ts          The fictional scenario, with dates relative to today
  services/
    storage.ts          The ONLY file that touches localStorage
    weather.ts          Open-Meteo calls, demo forecast, unit conversion, travel notes
    prepDoc.ts          Rule-based prep-sheet logic (+ tests)
    alerts.ts           Builds the dashboard "Heads up" items (+ tests)
    ics.ts              Calendar (.ics) export (+ tests)
    readiness.ts        Is everything arranged for an appointment? (+ tests)
  store/AppStore.tsx    App-wide state, activity log, toasts and undo
  store/records.ts      Pure create/update/delete rules, incl. cleanup (+ tests)
  hooks/useWeather.ts   Fetches and caches the forecast; loading/error states
  components/           Layout, demo guide, forms, dialogs, shared widgets
  pages/                One file per screen
  utils/date.ts         Date formatting that respects the user's settings
  utils/availability.ts Is a caregiver free at a given time? (+ tests)
```

### Key decisions, in plain English

- **React + TypeScript + Vite + Tailwind.** React builds the screens from reusable pieces. TypeScript catches mistakes before the app runs (for example, misspelling `appointmentId`). Vite starts the dev server instantly. Tailwind keeps styling consistent through shared design tokens.
- **One store, one storage file.** All data lives in a single React context (`AppStore`). Pages never touch the browser's storage directly. They call `upsert` (create or update) and `remove`. Only `services/storage.ts` knows about `localStorage`, so moving to a real database later means changing one file instead of every page.
- **Deletes keep data consistent, and can be undone.** The rules live in `store/records.ts` as plain functions with tests. Before a delete, the store keeps a copy of the data so Undo can restore it. Deleting an appointment also removes its rides and reminders and unlinks its tasks and checklists. Removing a caregiver unassigns their tasks. Nothing is left pointing at something that no longer exists.
- **The activity log is automatic.** Every change can pass a short description, and the store records it with whoever the current perspective is. That's what fills the timeline.
- **Weather is logistics, not health.** `travelNote()` only says things like "Some snow forecast: allow extra travel time." There are no risk scores and no medical judgments.
- **Live vs demo weather is explicit.** A setting chooses the source. Every weather display shows a "Live" or "Demo data" label. If Open-Meteo fails, you see the error, a retry button and a demo option. The app never quietly substitutes fake data.
- **The prep sheet is rule-based, not AI.** Questions are sorted by matching keywords (for example "insurance" goes to *Insurance & paperwork*). Notes are split into sentences. Nothing is invented, and the page says so.
- **Accessible by default.** Real `<button>`, `<label>` and `<dialog>` elements, so keyboard and screen-reader support come built in. There is a skip link, visible focus rings, `role="switch"` toggles and progress bars with labels. Text size changes the root font size, so the whole layout scales. All text colors were checked against WCAG AA contrast (at least 4.5:1). When you change pages, the tab title updates and focus moves to the new page's heading, so screen-reader users hear where they are.
- **Call and text use the phone's own apps.** The links are standard `tel:` and `sms:` links. WarmPath writes the reminder text, but the phone's messaging app sends it, and only when the user presses Send. WarmPath itself sends nothing.
- **Readiness is logistics, not health.** It only checks arrangements (rides, checklist, questions), and asks for a backup ride only when the forecast shows winter weather.
- **Backups are checked before use.** A restored file comes from outside the app, so `parseBackup()` checks its structure and refuses damaged files with a clear message instead of loading broken data.
- **Hash routing and code splitting.** URLs look like `/#/care-team`, which works on any static host. The two pages with charts load on demand, which cut the first download from about 820 KB to about 370 KB.

## Testing

- **Automated:** `npm test` runs 40 unit tests covering whole-trip availability and overlapping rides, requested vs confirmed rides (readiness, alerts and coverage), moving rides when an appointment is rescheduled, task acceptance, share redaction, calendar alarms, forecast timestamps, the weekly agenda (ordering and caregiver filtering), repeating tasks, care-coverage counts, readiness rules, repeating-appointment dates (including across daylight saving), blank workspaces, question categorization, note splitting, heads-up alert rules, delete cleanup rules, caregiver availability, calendar export (escaping and line folding) and backup validation. GitHub runs them before every deploy. One of these tests caught a real bug: the demo data shared one settings object between resets.
- **Type checking:** `npm run build` runs the TypeScript compiler with strict settings. It passes with no errors.
- **Manual, in a browser:** the full 7-step demo, form validation, create/edit/delete, search, calendar views, persistence after reload, live weather, the weather error state (forced with an invalid location), city search, text size, high contrast, delete with Undo, the driver-availability warning, adding a repeating appointment by clicking a calendar day, the readiness list, call/text link contents, editing the patient profile, blank workspace and reset back to the demo, calendar export content, rejection of a damaged backup file, page titles, offline use (the built site with its server stopped: every page, including the on-demand chart pages, still opened), the storm plan, the care coverage card, and a 375 px phone layout with no horizontal scrolling on any page.

There are no automated end-to-end or screen-reader tests yet.

## Known limitations

- **Single device only.** Data lives in this browser's localStorage. The patient/caregiver switch is a simulation on one device. There is no real multi-user sync, login or sharing. Sending people their week as a message is the workaround.
- **Offline needs one visit online first.** The app saves itself on the first visit. Live weather offline is the last forecast downloaded and may be out of date.
- **No push notifications.** In-app reminders appear only while WarmPath is open. For reminders when it's closed, export to calendar; the alerts then come from the phone's calendar. A calendar copy doesn't update itself when plans change, so export again after changes.
- **One forecast location.** Weather is for the preferred location only. A clinic in another town may have different conditions, and the page says so.
- **Trip length is estimated.** A ride home is assumed to take 45 minutes when checking driver availability.
- **The forecast reaches 14 days ahead.** Later appointments show no weather.
- **Keyword-based question sorting** can put an unusual question in the wrong group. It never changes the question's wording.
- **Not for real health data.** The prototype has no encryption, accounts or compliance work. Use fictional information only.
- Clearing browser data erases everything unless you downloaded a backup (Settings → Backup and restore).
- Undo covers only the most recent delete, until the next change.

## Privacy

WarmPath sends only two kinds of requests outside the browser, both to Open-Meteo: the location's coordinates (for the forecast) and the city name you type (for location search). Nothing else leaves the device.

## AI assistance disclosure

This project was built with substantial help from Claude (Anthropic's AI assistant, used through Claude Code). The AI wrote most of the initial code, the demo data and this README from my written specification. I directed the product requirements, the scenario and the priorities, and I am responsible for reviewing and understanding the code. See [DEVLOG.md](DEVLOG.md) for details and for what I still need to review.

The app itself uses **no AI**. The prep-sheet "assistant" is deterministic code in `src/services/prepDoc.ts`.

All people, clinics, addresses and phone numbers in the demo are fictional. No research claims or patient validation are made.
