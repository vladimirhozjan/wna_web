# BUG-152 (web): Complete on a Someday project

Parent: BUG-152 — `../wna_orchestration/features/BUG-152-someday-project-complete-refused.md` (Design, Contracts, Flows, Data contract and Work breakdown live there; not restated here). Item IDs below are the parent's.

## User flows (this project's part)
- Free / Pro / Team owner: opens a Someday project → Activate (primary), Move ⌄, Share, Trash; no Complete in the button row, ⋯ or Cmd/Ctrl+K "This item". Dragging a Someday project onto sidebar Completed is refused (parent Flows 1, 2).
- Shared owner (legacy SOMEDAY): Activate · Trash.
- Team member / Admin / Unauthenticated: n/a — a shared project cannot be in Someday; no admin surface.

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

## Checklist
- [x] **W1** — `src/main-app/views/dashboard/ProjectDetailPage.vue:938` (row/⋯), `:966` (Cmd+K). Verified in Chrome :5173 on a Someday project: row Activate·Move·Share·Trash, ⋯ only Save as template (520px), Cmd+K This item has no Complete. `ProjectDetailPage.vue`: `actionKeys` (`:938`) pushes `'complete'` only when `canComplete && !isSomeday.value`; `itemCommands` (`:966`) adds Complete only when `!isSomeday.value`. Data: `state` from `GET /v1/project/{id}`, `/v1/project/pos/{n}`, `/v1/someday/pos/{n}`, `/v1/completed/pos/{n}` — all already emitted (parent Data contract rows 1–4); no backend box needed.
- [x] `wna_orchestration/specs/features/wna-features.md:820-822` — Update `specs/features/wna-features.md` §9.2 Project Detail Page action buttons (`:815-820`).
- [x] **W2** — `SidebarMenuItem.vue:51,64-66`, `Sidebar.vue:142`, `onDropToCompleted` PROJECT branch removed (`Sidebar.vue:869-873`). Verified in Chrome :5173: dragging the Someday project over Completed → no highlight, dragover not accepted; Trash still accepts (control). `SidebarMenuItem.vue`: optional prop `refuseDrop: { type: Function, default: null }`, `(item, sourceType) => boolean`, checked in `canAcceptDrop` (`:61`) — `true` for `drag.state.draggedItem` / `drag.state.sourceType` → `canAcceptDrop` false (no highlight, no `drop` emit). `Sidebar.vue` Completed item (`:138-142`) passes `(item, src) => src === 'someday' && item?.type === 'PROJECT'`; `onDropToCompleted` (`:856`) drops the `PROJECT` branch of the `someday` case (`:871-872`, falls to `return`). Data: `type` of `/v1/someday` rows (parent Data contract row 5, already emitted); no backend box needed.
- [x] `wna_orchestration/specs/features/wna-features.md:292` — Update `specs/features/wna-features.md` §2 sidebar drag-drop targets (`:289`) — Completed refuses a Someday project.
- [x] **W3** — `src/main-app/content/help/faq.js:150`. Help `src/main-app/content/help/faq.js` "What is Someday/Maybe?" (`:148-150`): append ` A project in Someday/Maybe can't be completed — activate it first.`
- [NA] Existing tests directly affected: none (layout/behaviour change only for Someday projects; no existing web unit test asserts Complete there).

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
   The **deploy** slice always prepares BOTH environments — dev AND prod compose overrides, config.json, crontabs, scripts —
   applies the change to the LOCAL stack itself (local migrations, local config), and writes the exact dev and prod
   command lines as a section in `wna_deploy/backend/gce/PENDING-develop.md` / `PENDING-production.md`. Operator-only
   steps (GCP/VM provisioning, applying migrations or config to dev/prod) are authored + locally/dry-run verified,
   then marked `[NA] OPERATOR STEP — in PENDING-develop.md / PENDING-production.md §<ID>`. A task closes on
   local tests alone — never wait for a dev or prod confirmation.
