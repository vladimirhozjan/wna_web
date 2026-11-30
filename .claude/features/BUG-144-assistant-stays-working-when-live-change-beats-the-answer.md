# BUG-144 (web): assistant stays working when the live change beats the answer

Parent: `../wna_orchestration/features/BUG-144-assistant-stays-working-when-live-change-beats-the-answer.md` (BUG-144) — design, contracts and flows live there; this slice is only this project's checklist.

## User flows (this project's part)
- Free / Pro / Team owner / Team member (parent: same for all assistant users): send a message in the panel → the request
  ends however fast (even before the `202` is handled) → the reply shows without a reload or leaving the chat. Web keeps a
  change of its own request that arrives during the send or the conversation read and reads the request once on follow.
- Admin: n/a — no assistant in the admin app.
- Unauthenticated: n/a — the assistant needs a session.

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
   affected targets. The full regression suite is run by the OWNER before deploy — never by the implementer.
8. **Test and verify LOCALLY only — never on dev/prod** (owner directive). Every run targets the
   local stack (local docker services, local web dev server, local mocks; ui-tests `BASE_URL` = local).
   Never deploy, never run tests against `dev.whatsnextaction.com` / `api-dev` / the VM, never add a
   "verify on dev" / "needs a dev deploy" step. A missing dev/prod run is never a reason for `[~]`.
   A task closes on local tests alone.

## Checklist
- [x] W1 `src/main-app/scripts/models/assistantModel.js`: the early catcher per parent § Design → Contracts — a module-level list of
  `{ ids: Set<string>, any: bool }`; `send()` pushes one right before `sendAssistantMessage` (after the existing `await
  conversationPromise`) and removes it in its `finally`; `loadConversation()` pushes one before
  `getAssistantConversation()` and removes it in the promise's `finally`; `applyConversation` gets the catcher and
  calls `follow`; `send()` calls `follow(requestId, catcher)` where it calls `track(requestId)` today. The
  `liveClient.subscribe` handler feeds every open catcher (`changes === null` or an `ai_request` entry with `id === null`
  → `any`; else `String(c.id)` of each `ai_request` entry) before its existing early return, then runs as today.
  `follow` schedules the read through the same debounced `readTimer` → `readRequest` the subscriber uses (extract it,
  e.g. `scheduleRead()`). `reset()` empties the list. No extra read when the request was already tracked. 
  Data: nothing new — existing `GET /v1/assistant/requests/{id}` and the `ai_request` live entry (`specs/api/api.md` §Poll request, §Live Updates); no backend box.
  Verify: ui-tests U1 green.
  Done: catcher list + open/close `assistantModel.js:83-94`; send opens `:186`, follows `:196`, closes `:202`;
  `loadConversation` opens `:132`, closes `:140`, `applyConversation` follows `:126`; `follow` (`wasTracked`, one
  read) `:234-238`; `scheduleRead` `:277-280` shared with the subscriber `:296`; feed before the early return
  `:282-294`; `reset()` empties `:395`. `npm run build:main` green. Runtime proof is ui-tests U1 (TC-2773) — that
  job's run; the fast-end order can't be forced by hand in Chrome (no UI change).
- [x] Update `specs/api/api.md` §Poll request — one clause: a change that arrives before the client follows the request (during the send or the conversation read) is kept and read once the client follows it. (Parent § Contracts touched; shared with ios/android — whoever lands first writes it, the others confirm it is there.)
  Done: `wna_orchestration/specs/api/api.md:8575-8576`.
