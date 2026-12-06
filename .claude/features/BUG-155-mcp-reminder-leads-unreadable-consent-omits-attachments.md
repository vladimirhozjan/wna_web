# BUG-155 (web slice): access page names attachments

Parent: `wna_orchestration/features/BUG-155-mcp-reminder-leads-unreadable-consent-omits-attachments.md` (BUG-155) — C2 and § Screens live there; not restated here.

## User flows (this project's part)
- Free / Pro / Team (incl. Team member) connecting an AI app: the access page's third ✓ row lists attachments among the permanent deletes (C2).
- Admin: n/a — no admin surface. Unauthenticated: n/a — sign-in first, unchanged.

> ## Checkbox legend (every box resolves to one of these — never leave a box you acted on as bare `[ ]`)
> - `[ ]` — **Not started.** Untouched; no work done yet. This is the generator default; once you act on
>   a box, resolve it to one of the three below — do not leave it bare.
> - `[x]` — **Done & verified.** Work complete AND proven. Cite the `file:line` that proves it (for a
>   ui-tests TC box: cite the test `file:line` AND the passing run). A green CI/test run alone is NOT
>   proof — open the artifact.
> - `[~]` — **Partial / blocked / deferred.** Started or attempted but NOT closed. Write exactly what
>   remains and what it is blocked on / who owns it (e.g. "DEFERRED TO USER: needs a local
>   user_service rebuild + restart I cannot run"). Does NOT count as done — it **blocks closure**.
> - `[NA]` — **Not applicable / intentionally not done.** A precondition/gate was not met, or the item
>   does not apply to this project/role. State the reason (e.g. "GATE NOT MET — no live error reproduced,
>   so the hygiene edit is intentionally skipped"; "n/a — no admin surface"). Does NOT block closure.

## Hard rules for the implementer
1. **Do not tick a checkbox you haven't verified by re-reading the actual source.** Each `[x]` must cite the `file:line` that proves it. A green test run is NOT proof a feature exists — open the file.
2. **Definition of done = observable end-user behavior**, not "code compiles" or "tests pass". State the concrete artifact to inspect (the rendered access-page row) and confirm it.
3. **Leave zero references to anything you renamed/removed** — grep the source and confirm `0` matches before claiming done.
4. **Honor the parent's User flows for every role**; don't silently implement only the happy path.
5. **No false "complete".** Partial or blocked → `[~]` (never `[x]`) with exactly what is left; intentionally not done / not applicable → `[NA]` with the reason. Never leave a box you acted on as bare `[ ]`.
6. **Read freely from orchestration; sync the shared specs you change there — never defer it.** Update the spec home your work changes (Fact Index in `wna_orchestration/CLAUDE.md`) and cite the `file:line`. Specs describe what the code IS, never per-env rollout state.
7. **Run only the NEW and directly-relevant tests — never the repo's full suite** (owner, 2026-08-19). The full regression is the owner's own run.
8. **Test and verify LOCALLY only — never on dev/prod.** Never deploy; a missing dev/prod run is never a reason for `[~]`.

## Checklist
- [x] W1 (done: `AuthorizePage.vue:80` carries the exact C2 text; `npm run build:main` clean; the live row check is ui-tests U1, since the row only renders for a signed-in user with a real OAuth request handle) Screen: Allow Access page (`/authorize`) built per the parent's § Screens — `src/main-app/views/public/AuthorizePage.vue:80`, the third `CAN` entry becomes the C2 text; no other change, every other state and row unchanged. Data: none new — static copy; the page still reads only `GET /v1/user/oauth/requests/{handle}`. Verify: `npm run build` clean; the page shows the row (ui-tests U1).
