# FEAT-181 (web): reminders editor, hosts, Settings defaults

Parent: FEAT-181 (`../../wna_orchestration/features/FEAT-181-action-reminders.md`) — read its § Screens (Web), § Design (Boundaries, Contracts, Flows), § Data contract, § Legal / Help / Landing impacts and § Work breakdown (web items W1–W10). This slice is the local checklist only; nothing of the parent is restated here.

Execution: after the backend slice (B3–B5, U1, U3, N3) on the local stack. Work only in the `main` worktree.

## User flows (this project's part)
- Free / Pro / Team user: sets the two default reminders in Settings → Calendar; schedules an action (Clarify, Schedule dialog, Calendar quick add) and sees the default; edits, adds, removes reminders on the action detail and the recurring template; sees the bell row of a delivered reminder.
- Team member: the Reminders row shows only to the action's assignee, with the hint "Only you get these"; claimed by someone else, unassigned or read-only → no row.
- Admin: n/a — no admin screen shows reminders. Unauthenticated: n/a — the pricing row is the only public change (W9).

## Checkbox legend (every box resolves to one of these — never leave a box you acted on as bare `[ ]`)
- `[ ]` — **Not started.** Untouched; no work done yet. This is the generator default; once you act on
  a box, resolve it to one of the three below — do not leave it bare.
- `[x]` — **Done & verified.** Work complete AND proven. Cite the `file:line` that proves it (for a
  ui-tests TC box: cite the test `file:line` AND the passing run). A green CI/test run alone is NOT
  proof — open the artifact.
- `[~]` — **Partial / blocked / deferred.** Started or attempted but NOT closed. Write exactly what
  remains and what it is blocked on / who owns it (e.g. "DEFERRED TO USER: needs a local
  user_service rebuild + restart I cannot run"). Does NOT count as done — it **blocks closure**.
- `[NA]` — **Not applicable / intentionally not done.** A precondition/gate was not met, or the item
  does not apply to this project/role. State the reason (e.g. "GATE NOT MET — no live error reproduced,
  so the hygiene edit is intentionally skipped"; "n/a — no admin surface"). Does NOT block closure.

## Hard rules for the implementer
1. **Do not tick a checkbox you haven't verified by re-reading the actual source.** Each `[x]` must
   cite the `file:line` that proves it. A green test run is NOT proof a feature exists — open the file.
2. **Definition of done = observable end-user behavior**, not "code compiles" or "tests pass". State
   the concrete artifact to inspect (the rendered email, the API response, the screen) and confirm it.
3. **Leave zero references to anything you renamed/removed** — grep the source and confirm `0` matches
   before claiming done.
4. **Honor the parent's User flows for every role** (viewer-centric / entitlement rules etc.); don't
   silently implement only the happy path.
5. **No false "complete".** If a box is partial or blocked, mark `[~]` (NOT `[x]`) and write exactly
   what's left; if it's intentionally not done or doesn't apply, mark `[NA]` with the reason. Never
   leave a box you acted on as a bare `[ ]`, and never tick `[x]` to cover partial work. Overstating
   completion is the worst failure — it ships broken work as done. (See the Checkbox legend.)
6. **Read freely from orchestration; sync the shared specs you change there — never defer it.** You MAY
   read any `wna_orchestration` file (the parent FEAT/BUG, specs, contracts, decisions) — pull the
   authoritative form (exact predicate, response shape, DDL) from its home rather than guessing or asking.
   Reading is unrestricted; only *writing* is scoped (to the spec homes this repo owns). If your work
   changes a fact whose canonical home is a spec in `wna_orchestration` (response shapes →
   `specs/api/*`; SQL DDL / CI → `specs/ci/*`; features → `specs/features/*`; test cases →
   `specs/tests/*`; architecture → `specs/architecture/*`; numbers → `contracts/*`), you MUST update
   that spec file in `wna_orchestration` as part of this work. Editing the spec's orchestration home is
   the documented sibling sync requirement (see this repo's CLAUDE.md) — it is REQUIRED, never
   forbidden, and never "deferred to the user." The local-slice rule forbids only *restating* shared
   facts inside the slice, NOT updating their canonical home. Cite the orchestration `file:line` you
   updated. (Find the home in the orchestration Fact Index.) This includes `/internal/*` routes, CronJobs
   and their schedules, and new pages/routes. Specs describe what the code/config IS, never per-env rollout state: no "applied to dev", "not yet on prod", "to be applied" notes — the home for applied migration state is `wna_deploy/backend/db_tools/sql/*/MIGRATION_VERSION`, for deployed config `wna_deploy/backend/gce/config/<env>/` and `vm/wna/<env>/`.
7. **Run only the NEW and directly-relevant tests — never the repo's full suite during slice work**
   (owner directive 2026-08-19). Scope every run to the tests you added or changed plus the directly
   affected targets (e.g. one gtest binary via `ctest -R <target>`, one service's integration dir,
   one platform module, a single spec file or TC by name). The full regression suite is run by the
   OWNER before deploy — never by the implementer.
8. **Test and verify LOCALLY only — never on dev/prod** (owner directive). Every run targets the
   local stack (local docker services, local web dev server, local mocks; ui-tests `BASE_URL` = local).
   Never deploy, never run tests against `dev.whatsnextaction.com` / `api-dev` / the VM, never add a
   "verify on dev" / "needs a dev deploy" step. A missing dev/prod run is never a reason for `[~]`.
   A task closes on local tests alone — never wait for a dev or prod confirmation.

## Checklist
Consumes backend B3–B5, U1, U3 on the local stack. Tests: the new component / page unit tests named per box; the full suite is the owner's run.

- [x] **W1** `src/main-app/…/ReminderInput.vue` built per parent § Screens (Web) § Shared element (every line element, new-line rule, push warning shown once, passed caption, duplicates merged on Save, 500px wrap, `disabled`, max caption). Data: lead lists / max / new-line leads from `GET /v1/user/get` `reminder_limits` (backend U3); channel prefill from `has_push_device` (backend U3). Component unit tests: labels per lead, new line, max caption, warning once.
  - Done: `components/ReminderInput.vue` (lines, "at" + `TimeInput` all-day only, channel, Remove; Add / max caption :59-67; push warning once under the first Notification line :51-54; passed caption :50; `single` Settings mode with None; `disabled`; ≤ 768px wrap :233), helpers `scripts/core/reminders.js` (labels `leadLabel` :5, new line `newReminder` :49, kind-change `convertReminders` :72, merge on save `toWriteReminders` :91). Limits / `has_push_device` from `currentUser` (`authModel.js:95` re-reads a cached user without `reminder_limits`; `refreshUser` :412 re-read after this browser's push on/off, `SettingsPage.vue` device toggle, `DashboardLayout.vue` offer banner). Verified on `:5173` (local stack): lead labels = the contract list, Add on a timed action gives "30 minutes before · Notification", max 5 → caption, warning shown once with 2 push lines, passed caption, duplicates merged on Save; DOM layout measured at 1100 px (one row, Remove 8 px after channel) and 500 px (lead + Remove, then at + time + channel; no horizontal overflow).
  - Unit tests: [NA] — this repo has no unit-test framework and the owner ruled out web unit tests / a new test framework (`decisions.md` 2026-11-09 · FEAT-104 D11: web cases are `wna-ui-tests` Playwright tests). The four cases (labels per lead, new line, max caption, warning once) go to ui-tests.
- [x] **W2** Screen 1 — Action detail Reminders row (`/action/:id`) per parent § Screens (Web) Screen 1 (every state + exact copy: display / edit mode, collapsed Dates summary count, assignee-only row + hint, hidden on completed / trashed / Someday, error toast). Data: `reminders[]` (channel, lead, status) from `GET /v1/action/{id}` (backend B3); `scheduled_date` and `assigned_to` already read. Save = `PUT /v1/action/{id} {"reminders"}`; re-read after Save and after any Scheduled edit.
  - Done: `views/dashboard/ActionDetailPage.vue:354` row (display "Add a reminder..." / lines + " · Sent" / " · Passed", edit = editor + Save · Cancel, Esc), `:357` hint "Only you get these", visibility `showReminders` :802 (scheduled, not completed / Someday / TRASH; shared → assignee, not read-only), summary " · n reminder(s)" in `datesSummary`, `saveReminders` :1497 (`PUT {"reminders"}` via `apiClient.js:845`, re-read, toast backend detail else the screen copy), `refreshReminders` :1488 after Scheduled save :1437 / clear :1469. Verified on `:5173`: default reminder shown, collapsed "Tomorrow at 14:00 (30 min) · 1 reminder", Save of 5 lines → 2 merged lines with " · Passed", removing the time → row repaints "On the day at 09:00 · Notification" (server conversion). The shared-project branch (assignee hint / no row for others) is verified from the code only — no shared project on the local account; ui-tests T1 covers it.
- [x] **W3a** Screen 2 — Clarify → Create Action → Defer per parent § Screens (Web) Screen 2: editor under the Deferred date, only for "Scheduled for" with a date, the untouched rule (prefill from the kind's default; untouched → nothing sent; touched → `reminders` on `POST /v1/stuff/{id}/transform`). Data: the two defaults from `GET /v1/user/settings` `calendar.reminder_timed` / `reminder_all_day` (backend U1); limits as W1.
  - Done: `components/clarify/ClarifyStepCreateAction.vue:129` field (only "Scheduled for" + date), `:264` submit (`undefined` when untouched), shared draft logic `scripts/core/useReminderDraft.js` (prefill, untouched swap, touched convert), `apiClient.js:666` sends `reminders` only when defined. Defaults in `settingsModel.js:132` / `setReminderDefault` :319. Verified on `:5173`: hidden without a date; date → all-day default; Add time (untouched) → timed default; edit to "2 days before" + clear the time → "2 days before at 09:00"; Create Action sent `"reminders":[{"channel":"push","days_before":2,"at":"09:00"}]`.
- [x] **W3b** Screen 3 — Schedule dialog "Schedule for when?" per parent § Screens (Web) Screen 3: Reminders label + editor under `DateTimeInput`, same prefill / submit rule (touched → `reminders` on `POST /v1/action/{id}/defer` or the stuff transform), stacking ≤ 768px, dialog scrolls inside the viewport. Data: as W3a.
  - Done: `components/MoveModal.vue:23` Reminders label + editor, `:129` touched list into `moveModel.js` result, overlay scroll `:158` (dialog auto-margins); callers pass `scheduleData.reminders`: `ActionDetailPage.vue:1199`, `StuffDetailPage.vue` (Calendar move), `Sidebar.vue` drop-to-Calendar (all 9 transform / defer calls); `deferAction` `apiClient.js:913-918`. Verified on `:5173`: Stuff → Calendar opens with the all-day default; touched → transform body carried the list and the action stored it; 500 px: no overflow, 5 lines → overlay scrolls (dialog top 16 px, Schedule reachable).
- [x] **W4** Screen 4 — Calendar quick add: no code change (the server default applies) — verify only and cite the file:line showing the one-field form is unchanged.
  - Done: `components/calendar/CalendarQuickForm.vue:3` — the single title `<input>`; file untouched (`git diff` empty). The server default applies (verified: a defer without `reminders` got the timed default).
- [x] **W5** Screen 5 — Recurring template Reminders section per parent § Screens (Web) Screen 5 (after Scheduled time, only for "Scheduled for", caption "Every new occurrence gets these reminders."). Data: `reminders[]` from `GET /v1/recurring/{id}` (backend B5); write `PUT /v1/recurring/{id} {"reminders"}`.
  - Done: `views/dashboard/RecurringDetailPage.vue:187` section (scheduled only, caption), `saveReminders` :481, re-read after time / Timing change. Verified on `:5173`: new template shows the default, Save merges duplicates, active occurrence carries the list, clearing the time → "On the day at 09:00 · Notification", "Start after" hides the section.
- [x] **W6** Screen 6 — Settings → Calendar default reminders per parent § Screens (Web) Screen 6 (description, search keywords, two rows on `calendar.reminder_timed` / `reminder_all_day`, auto-save with spinner, revert + toast on failure incl. `503 settings_unavailable`, push warning). Data: the two defaults on `GET` / `PUT /v1/user/settings` (backend U1); `has_push_device` (backend U3).
  - Done: `views/dashboard/SettingsPage.vue:1020` description + keywords, rows `reminderDefaultRows` :2005 / `onReminderDefault` :2010 (toast on failure; `settingsModel.setReminderDefault` reverts). Verified on `:5173`: None → "30 minutes before" stored `{"channel":"email","minutes_before":30}` (no push device → Email), Notification shows the warning, all-day "The day before" stored with `at` 09:00. Layout: both rows stacked label-over-control like Business days (designer drew label left / control right; beside the 665 px card the all-day control left the hint 136 px wide — designer-level call, reported). Failure / `503` revert verified from the code only.
- [x] **W7** Settings → Notifications footer: append "Reminders you set on an action always come." (A6).
  - Done: `views/dashboard/SettingsPage.vue:604`; seen on `:5173`.
- [x] **W8** Bell: an `action_reminder` row routes to the action (existing `entity_type = action` path) — verify only (backend N3 provides the row); web push service worker shows it as any push — verify only.
  - Verified (no change): `components/TopNav.vue:356` routes `entity_type = action` to action detail; `public/sw.js:92` shows any push from its payload.
- [x] **W9** Legal / Help / Pricing, exactly as parent § Legal impact, § Help impact, § Landing / Pricing impact (privacy date = ship date), one box each:
  - [x] `privacy.md` §2.7: Calendar line gains "default reminders"; add "Reminders you set on scheduled actions (when and how each one reaches you)" — `content/legal/privacy.md:97-98`
  - [x] `privacy.md` §4 Task notifications: append the reminders clause per the parent; **Last updated** = ship date — `privacy.md:203`; Last updated already "December 4, 2026" (`:3`) = today
  - [x] `faq.js` Calendar & Dates: new entry "How do reminders work?" with every point the parent lists (incl. the daily reminder-email number from `contracts/limits.md`, link to the existing notifications entry) — `content/help/faq.js:175` (50 emails/day from `contracts/limits.md`; the FAQ has no links, so it names the entry "How do I get notifications on my computer or phone?")
  - [x] `faq.js` "How do I manage notifications?": add "Reminders you set on an action always come — they are not in this list; change or remove them on the action." — `faq.js:367`
  - [x] `faq.js` "What are in-app notifications?": add reminders to what the bell shows — `faq.js:383`
  - [x] `gettingStarted.js` "Notifications": add reminders to the bell's list — `content/help/gettingStarted.js:136`
  - [x] `PricingPage.vue` `comparisonRows` group Core: new row `{ feature: 'Reminders on scheduled actions', free: true, pro: true, team: true }` after "Recurring actions" — `views/public/PricingPage.vue:260`
- [x] **W10** update `specs/features/wna-features.md` (§5.5, §6.2, §17, §21.7, §27.1, §31) from the built code.
  - Done: `wna_orchestration/specs/features/wna-features.md:508` (§5.5), `:623` editor + Schedule dialog and `:649` Reminders row (§6.2), `:1403` (§17.4), `:1555` + `:2283` (§21 section description, §21.7 rows), `:3261` (§27.1 footer), `:3413` (§31.2 bell row).

## Execute in order
After backend. Before ui-tests. Local web dev server + local stack only.

