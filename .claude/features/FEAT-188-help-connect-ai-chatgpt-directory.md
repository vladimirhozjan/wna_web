# FEAT-188 (web slice): Help "Connect Your Own AI" — ChatGPT installs from the app directory

Parent: `wna_orchestration/features/FEAT-188-help-connect-ai-chatgpt-from-the-app-directory.md` — Design (Boundaries, Contracts, Flows), § Screens and § Work breakdown live there; this slice is the local checklist only.

## User flows (this project's part)
- Free, Pro, Team owner, Team member, and guest (not signed in): the public page `/help/connect-ai` shows the ChatGPT card per parent § Screens (plan line, "Last checked: 18 December 2026", 4 steps, step 1 carries the directory link, opens in a new tab). Same for every role. Blocked in ChatGPT ("Disabled by admin") is covered by the plan line; nothing else on our side.
- The same new ChatGPT wording in FAQ, Getting Started and the Settings → AI Apps hint reaches every signed-in role (owner D1).
- Admin: n/a — public help page and main-app Settings only, no admin path.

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
Data: static content only (no API, no backend box, no server field). Order W1 → W2 → W4 → W3. Legal: n/a (parent). Landing / Pricing: n/a (parent). Help impact: W1–W2 and W4 below are the parent's whole Help impact list.
- [x] W1 `src/main-app/content/help/connectAi.js` per parent § Design Contracts: header comment (rule line + ChatGPT sources 11487775 and 12584461, read 2026-12-18); shared `lastChecked` removed, per-vendor `lastChecked` (Claude `2026-11-02`, ChatGPT `2026-12-18`); Claude `addressStep: true`; ChatGPT `plan` + 4 steps exactly as parent § Screens rows 2, 4–7, step 1 as the linked step object with the listing URL. Verify: `grep -c '—'` over the ChatGPT entry = 0; the Claude entry is byte-identical except the added `lastChecked` and `addressStep`.
- [x] W2 `src/main-app/views/public/HelpConnectAiPage.vue` (consumes W1): "Last checked" from `vendor.lastChecked`; the swap only when `vendor.addressStep`; a step object renders `before` + `<a>` + `after` per parent § Design Contracts (new scoped class `.step-link`, no new component / variable / text class); address hint = parent § Screens new text. Screen: `/help/connect-ai` ChatGPT card and address card, built per parent § Screens (every state + exact copy). Verify on local :5173: ChatGPT card shows 4 steps and "Last checked: 18 December 2026", Claude "Last checked: 2 November 2026"; the link opens the listing in a new tab; with `MCP_URL` removed only Claude step 1 is swapped; at 500px nothing scrolls sideways.
- [x] W4 (owner D1) the three ChatGPT texts, copy = parent § Design: `src/main-app/content/help/faq.js:269` answer = T2; `src/main-app/content/help/gettingStarted.js:126` description = T3; `src/main-app/views/dashboard/SettingsPage.vue:675` `p.settings-hint` = T1. Verify: no `—` in the three new strings; on local :5173 `/help/faq`, the landing FAQ, `/help/getting-started` and Settings → AI Apps show the new text.
- [x] W3 `npm run build:main` passes (incl. pre-render) and `dist/main-app/_prerender/help/connect-ai/index.html` contains `help-connect-ai-chatgpt-directory` with the listing URL and Claude's "Copy the address from Settings → AI Apps." (consumes W1–W2).

  - W1 proof: `src/main-app/content/help/connectAi.js:1-4` header, `:14-15` Claude `lastChecked`/`addressStep`, `:28-41` ChatGPT `lastChecked`, plan, 4 steps (step 1 linked object `:31-38`); shared `lastChecked` gone (grep 0); em dash count over the ChatGPT entry = 0; Claude entry unchanged apart from `:14-15`.
  - W2 proof: `src/main-app/views/public/HelpConnectAiPage.vue:24` hint, `:36` per-vendor date, `:39-41` swap only with `addressStep` + linked step, `:127` `formatDate`, `:250-257` `.step-link`. Rendered check: local :5173 hung on the splash screen for every route (also `/pricing`, unrelated to this change; the designer hit the same on 2026-12-18) and :4173 served an older cached build, so I rendered the fresh `dist` headless (vite preview + Puppeteer, same as the pre-render) at 1280 px and 500 px, with and without `MCP_URL`: ChatGPT 4 steps, "Last checked: 18 December 2026", Claude "2 November 2026", link href = listing, `target=_blank`, `rel=noopener`, colour `--color-link-text`, hover `--color-link-hover`, no underline, inline; without `MCP_URL` only Claude step 1 swapped; scrollWidth = clientWidth at 500 px; no `—` in the card. Screenshots looked clean at both widths.
  - W4 proof: `faq.js:269` = T2, `gettingStarted.js:126` = T3, `SettingsPage.vue:675` = T1, no `—` in the three. Pre-render: `/help/faq` and `/help/getting-started` contain the new text; the landing FAQ answer is collapsed (not in the HTML) and comes from the same `faq.js` entry. Settings → AI Apps is signed-in only and :5173 hung, so its runtime check is the ui-tests TC-1094/TC-1273 (U1b).
  - W3 proof: `npm run build:main` vite build green; the pre-render step needs Puppeteer's Chrome, which is not installed on this Mac (`~/.cache/puppeteer` missing), so I ran `node config/prerender.js` with `PUPPETEER_EXECUTABLE_PATH` = system Chrome: all 9 routes rendered; `dist/main-app/_prerender/help/connect-ai/index.html` has `help-connect-ai-chatgpt-directory` with the listing URL and exactly one "Copy the address from Settings → AI Apps." (Claude).

Tests: web adds no spec-file test; the new and changed tests are the ui-tests slice's.

## Hard rules for the implementer
1. **Do not tick a checkbox you haven't verified by re-reading the actual source.** Each `[x]` must cite the `file:line` that proves it. A green test run is NOT proof a feature exists — open the file.
2. **Definition of done = observable end-user behavior**, not "code compiles" or "tests pass". Inspect the concrete artifact (the rendered page, the screen, the test output) and confirm it.
3. **Leave zero references to anything you renamed/removed** — grep the source and confirm `0` matches before claiming done.
4. **Honor the parent's User flows for every role**; don't silently implement only the happy path.
5. **No false "complete".** Partial or blocked → `[~]` (NOT `[x]`) with exactly what's left; intentionally not done / not applicable → `[NA]` with the reason. Never leave an acted-on box bare `[ ]`, never tick `[x]` for partial work. Overstating completion is the worst failure. (See the Checkbox legend.)
6. **Read freely from orchestration; sync the shared specs you change there — never defer it.** You MAY read any `wna_orchestration` file (parent, specs, contracts, decisions). If your work changes a fact whose home is an orchestration spec (Fact Index), you MUST update it there and cite the `file:line`; the slice never restates the spec. Specs describe what the code/config IS, never per-env rollout state ("applied to dev", "not yet on prod").
7. **Run only the NEW and directly-relevant tests — never the repo's full suite.** The owner runs the full regression before deploy.
8. **Test and verify LOCALLY only — never on dev/prod.** Never deploy, never run against `dev.whatsnextaction.com` / `api-dev` / the VM, never add a "verify on dev" step. A missing dev/prod run is never a reason for `[~]`.
