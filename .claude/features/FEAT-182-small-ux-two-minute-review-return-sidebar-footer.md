# FEAT-182 (web): Small UX — two-minute order, review return control, sidebar footer

Parent: FEAT-182 (`../wna_orchestration/features/FEAT-182-small-ux-two-minute-review-return-sidebar-footer.md`) — read its § Problem, § Screens, § Design (Boundaries, Contracts, Flows, Data contract) and § Work breakdown (web 1–6). This slice is the local checklist only; nothing of the parent is restated here.

## User flows (this project's part)
- Free / Pro / Team user, Team member (identical): Clarify two-minute step shows Create action first, Do it now second; while a review is in progress every dashboard page shows the return control, one click back to `/review` with ticks kept, gone after Complete; sidebar footer = user row only → Settings → Log out → confirmation → signed out.
- Admin: n/a — main-app only. Unauthenticated: n/a — public pages keep their avatar menu "Logout" unchanged (D3).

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
Order: 1–5 in any order, 6 last. Each screen box is built per the parent's § Screens (every state, exact copy). Verified on the local stack only (Chrome desktop + 500 px; the admin-app is untouched).

- [~] 1. **Two-minute step (W1, D1)** — parent Work breakdown web 1: `src/main-app/components/clarify/ClarifyStepTwoMinute.vue` — heading, hint, card 1 **Create action** (`clarify-two-minute-create`, key C → `select(false)`), card 2 **Do it now** (`clarify-two-minute-now`, key D → `select(true)`); keydown acts only without Ctrl/Meta/Alt; `y` / `n` removed. Data: none new. — Code done: `ClarifyStepTwoMinute.vue:3-29` (heading, hint, cards in order, testids, keys), `:42-52` (C/D, modifiers ignored, y/n gone). **Chrome check (desktop + 500 px) DEFERRED TO OWNER:** the `:5173` dev server (`fe.main.main`) answers 504 for `node_modules/.vite/deps/vue-draggable-plus.js` (stale Vite dep cache) and the app stays on the splash; a reload does not help and I may not restart it — needs `wnapm restart fe.main.main` (or a `--force` re-optimize). `:4173` serves an older build. Code + `npm run build:main` green.
- [~] 2. **Review page re-reads settings (Design § Technical choices)** — web 2: `src/main-app/views/dashboard/ReviewPage.vue` calls `settings.load()` on mount even when loaded; step checkboxes, Start Review and Complete Review disabled while `settings.state.loading`. Data: `review.in_progress` from `GET /v1/user/settings` (existing; no backend box). — Code done: `ReviewPage.vue:238-240` (`settings.load()` on mount), `:12`, `:19`, `:81` (Start / Complete / checkboxes disabled while loading). **Chrome check (desktop + 500 px) DEFERRED TO OWNER:** the `:5173` dev server (`fe.main.main`) answers 504 for `node_modules/.vite/deps/vue-draggable-plus.js` (stale Vite dep cache) and the app stays on the splash; a reload does not help and I may not restart it — needs `wnapm restart fe.main.main` (or a `--force` re-optimize). `:4173` serves an older build. Code + `npm run build:main` green.
- [~] 3. **TopNav review control (W2, D2)** — web 3: `src/main-app/components/TopNav.vue` — `review-return` control per § Screens W2 (visibility computed, N/M from `reviewModel` `steps`, widths > 1024 / 769–1024 / ≤ 768, wordmark hidden below 480 px while it shows, click → `/review`). Data: `review.enabled`, `review.in_progress` (`steps`, `horizon_levels`), `horizons.enabled` — source `GET /v1/user/settings`, already loaded by the dashboard layout (`settingsModel.js:130/133/137`); no new field, no backend box. — Code done: `TopNav.vue:47-61` (control), `:436-448` (visibility computed, N/M, label), `:822-828` (wordmark hidden < 480 px while shown), width rules below. **Chrome check (desktop + 500 px) DEFERRED TO OWNER:** the `:5173` dev server (`fe.main.main`) answers 504 for `node_modules/.vite/deps/vue-draggable-plus.js` (stale Vite dep cache) and the app stays on the splash; a reload does not help and I may not restart it — needs `wnapm restart fe.main.main` (or a `--force` re-optimize). `:4173` serves an older build. Code + `npm run build:main` green.
- [~] 4. **Sidebar footer (W3, D3)** — web 4: `src/main-app/components/Sidebar.vue` — user row only (`sidebar-user` → `/settings`, gear, active style on `/settings`); Settings and Logout rows, `logout()` and their unused imports removed. Data: `currentUser` (`GET /v1/user/get`), as today. — Code done: `Sidebar.vue:161-177` (one row, `/settings`, title, gear, active class); Settings/Logout rows, `logout()` and `LogoutIcon` removed (the now-orphaned `assets/LogoutIcon.vue` deleted; 0 refs in `src/`); footer padding 8 px. **Chrome check (desktop + 500 px) DEFERRED TO OWNER:** the `:5173` dev server (`fe.main.main`) answers 504 for `node_modules/.vite/deps/vue-draggable-plus.js` (stale Vite dep cache) and the app stays on the splash; a reload does not help and I may not restart it — needs `wnapm restart fe.main.main` (or a `--force` re-optimize). `:4173` serves an older build. Code + `npm run build:main` green.
- [~] 5. **Settings Log out (W4, D3)** — web 5: `src/main-app/views/dashboard/SettingsPage.vue` — `settings-logout` (desktop last menu item; ≤ 1024 px last index card, absent on a section screen) → `auth.logoutWithConfirm()` → landing; search rule; `settings-no-match` rule. Data: existing logout call (§2.8). — Code done: `SettingsPage.vue:55-70` (item in menu / last index card, inside the index only), `:1075-1082` (search rule, `logoutWithConfirm` → landing), no-match rule `:70`; `onSearchEnter` unchanged. **Chrome check (desktop + 500 px) DEFERRED TO OWNER:** the `:5173` dev server (`fe.main.main`) answers 504 for `node_modules/.vite/deps/vue-draggable-plus.js` (stale Vite dep cache) and the app stays on the splash; a reload does not help and I may not restart it — needs `wnapm restart fe.main.main` (or a `--force` re-optimize). `:4173` serves an older build. Code + `npm run build:main` green.
- [x] 6. **Help copy** — web 6: the four edits of the parent's § Help impact, to the letter, in `src/main-app/content/help/` (`faq.js` "How do I log out?", `bestPractices.js` two-minute rule and "Do a Weekly Review", `gettingStarted.js` Settings entry). — `faq.js:42`, `bestPractices.js:10` and `:25`, `gettingStarted.js:121` (plain text — help content renders no markdown, so the designer's `**` are left out).
- [x] 7. **Update `specs/features/wna-features.md`** — §2.8, §3.1, §3.2, §5.4, §16.1, §21.1 as listed in the parent's § Contracts touched. — `wna_orchestration/specs/features/wna-features.md` §2.8 :209, §3.1 :243/:251/:269, §3.2 :285, §5.4 :490, §16.1 :1313, §21.1 :1543.

## Execute in order
Backend: none (no server change). Web 1–6 → then ui-tests.
