# Changelog

All notable changes to dsh-lowtide are documented in this file.

## [0.3.3] - 2026-12-15

### Fixed

- **The first DSH 0.3.x-compatible release on npm.** 0.3.2 carried the widened
  `engines.dsh` and peer ranges, but it was only ever published as a GitHub
  Release: npm's `dist-tags.latest` stayed at 0.3.1, whose
  `>=0.1.0-rc.7 <0.2.3-0` peers DSH 0.3.x rejects. DSH's own plugin manager
  resolves updates and installs through the registry (`pnpm view`), so "update"
  and "uninstall, then reinstall" could only ever fetch the rejected 0.3.1, and
  the installed copy stayed flagged `incompatible-version`. 0.3.3 is published
  to npm with the same artifact as its GitHub Release, so the plugin manager,
  the plugin market and the `plugin_manager` tool all see a compatible latest
  version.

### Changed

- **Rebuilt against DSH 0.3.0-rc.2.** Every `@deepseek-ai/dsh-*` development
  dependency — including `@deepseek-ai/dsh-client-store`, which the release line
  publishes again at 0.3.0-rc.2 — and the `dev` script move from 0.3.0-rc.1 to
  0.3.0-rc.2; lockfile, build, typecheck and test suite were re-run against the
  rc.2 packages. The rc.1 → rc.2 upgrade guides cover Computer Use only, and the
  host surfaces this plugin uses (agents, permission presets, sessions,
  host-webserver, slots, locale) are unchanged between the two. The runtime
  range `>=0.2.2-rc.3 <0.2.3-0 || >=0.3.0-rc.1 <0.4.0` already admits rc.2 and
  stays as it is.

### Notes

- No functional change since 0.3.2 and no configuration or state migration:
  `lowtide.json` is unchanged, and the permission-preset table in
  `cordis.patch.yml` still restates the current `dsh-base` rows verbatim.
- Users on DSH 0.3.x should move to 0.3.3; the 0.2.2 line can stay on 0.3.2 or
  upgrade to 0.3.3, which still supports it.
- Verified on DSH 0.3.0-rc.2 in an isolated profile and re-checked against
  0.2.2-rc.3; see the release notes for the exact runs.

## [0.3.2] - 2026-12-13

### Added

- **DSH 0.3.x support next to the 0.2.2 line.** The five host peer ranges stay
  as they were, but the bundle now also declares
  `engines.dsh: ">=0.2.2-rc.3 <0.2.3-0 || >=0.3.0-rc.1 <0.4.0"` and widens the
  peer ranges to the same string. Both gates carry it deliberately: the loader
  reads `engines.dsh`, while the plugin market's compatibility filter reads peer
  dependencies. 0.3.1 declared `>=0.1.0-rc.7 <0.2.3-0`, which excludes
  0.3.0-rc.1, so the loader skipped the whole bundle there.

### Fixed

- **Permission-preset validation on hosts without `names`.**
  `ctx.permissionPresets.names` was removed in 0.3.x. The continuation guard now
  reads configured names from `catalog().options` (dropping the derived
  `custom` / `auto` ids) when the accessor is absent and from `names` when it is
  present, so a borrowed conversation's preset is still validated before it can
  be restored.
- **Model selection, agent presets, cancellation and workspace attach across
  generations.** `installModelSelection` lost its second argument in 0.3.x — the
  route now comes from `agentOptions`, which every call site already passed, and
  the ref is still handed over so 0.2.x keeps routing there. Agent-preset
  mounting no longer depends on the removed `@deepseek-ai/dsh-agent-presets`
  package and no longer discards a finished task when composition cannot be
  replayed. `Agent.cancel` is called with the structured cause 0.3.x expects and
  re-tried with the legacy bare reason. `Workspace.attachSession` is probed and
  skipped when the host no longer offers it; the session then groups by its
  recorded working directory. All five probes live in one `src/compat.ts` and are
  structural, not version-string checks.

### Changed

- Build and typecheck against `@deepseek-ai/dsh-*@0.3.0-rc.1` (the packages pin
  exact peers of one another) and `@deepseek-ai/cordis@~4.2.0`; the client half
  now compiles against React 19 types while remaining runtime-agnostic (it
  already ran on the React 19 shells).
- `@deepseek-ai/dsh-client-store` was removed from DSH in 0.3.0. It stays a
  build-time dependency on its last published `0.1.x` line and is inlined by the
  client bundle, so the shipped artifact has no runtime dependency on a package
  the host no longer ships.
- `ctx.webServer.register` states `auth: 'required'` explicitly instead of
  relying on the default.

### Verified

- CI matrix (ubuntu-latest / windows-latest × Node 22 / 24): build, typecheck and
  the full test suite pass.
- Local Windows: plugin **251** cases (including **14** new cross-generation
  compatibility cases) and core **60** pass; build and strict typecheck are
  clean.
- A first-pass spike loaded the unmodified 0.3.1 artifact on an isolated DSH
  **0.3.0-rc.1** web profile with only the version gate widened: the host half
  served `/ds-lowtide/health` and `/ds-lowtide/state`, and the client half
  rendered the full settings page under React 19 — which is what turned this
  release from a rewrite into five compatibility probes.
- The shipped 0.3.2 artifact was then installed into an isolated 0.3.0-rc.1
  profile and an isolated 0.2.2-rc.3 profile; both load without a
  `skipping profile bundle` line.

### Notes

- No configuration or state migration: `lowtide.json` is unchanged, and the
  permission-preset table in `cordis.patch.yml` still restates the current
  `dsh-base` rows verbatim (0.3.0-rc.1's base presets are byte-identical to the
  three already copied there).
- `$DSH_HOME/storages` reads used by the session picker were re-checked against
  real 0.3.0-rc.1 data: `workspace.json` still carries
  `tables.workspaces.<id>.{path,title,sessionIds}` plus
  `global.archivedSessionIds`, and the projection cache still uses the
  `session_projcache/sessions/<id>.json` per-record layout.

## [0.3.1] - 2026-11-17

### Fixed

- **"Continue an existing session" now continues the live conversation in place (#8).**
  The desktop and web runtimes keep opened conversations live, and
  `persistence.prepare` rejects live sessions, so the old first tier
  (`agents.resume`) always threw and every continuation silently fell through to
  a fork — with no note and no run flags. A live source is now driven through its
  own agent after a bounded idle wait (`min(task timeout, 30s)`): the run lands in
  the original conversation under the same session id, and only a source that
  never becomes idle degrades to a branch, with the real reason recorded in
  `resumeNote` instead of a silent green "new session" line.
- **Borrowed conversations are handed back untouched.**
  The task permission preset is captured once and restored in `finally` before
  the session flush on every exit path (done / failed / aborted / timeout /
  throw), including the cold `agents.resume` tier; `custom`, empty, unreadable or
  out-of-catalog presets refuse the original-session path and fall back safely.
  A borrowed conversation is no longer attached to the task workspace and no
  longer renamed, on both the entry and the post-run path.
- **Continuation consistency guards.**
  A live conversation is reused only when the canonical cwd, provider, model, an
  explicitly requested reasoning effort and an empty inbox match the task. Any
  mismatch degrades through the existing resume → fork → fresh tiers with a
  truthful, specific `resumeNote`.
- **Review independence and run flags.**
  The review strategy's critique call no longer receives `resumeSessionId`, so
  the second opinion always runs in an independent fresh session. The single
  strategy and the first review call now report `resumed` / `forked` in the run
  record, so the UI can show which continuation path was actually taken.

### Verified

- CI matrix (ubuntu-latest / windows-latest × Node 22 / 24): build, typecheck and
  the full test suite pass.
- Local Windows / Node 24: plugin **237** and core **60** unit cases pass; the
  **32** new continuation cases pass three consecutive runs; build and strict
  typecheck are clean.
- An isolated DSH **0.2.2-rc.3** web profile (own home, port and model route)
  verified the live, cold, busy, review and plain-task paths end to end: the
  continuation turn lands in the original session with the permission preset
  restored before flush, a busy source degrades after the 30 s cap with an honest
  note, and a borrowed session is neither attached nor retitled.
- A `main` control run reproduced the old behaviour — a silent fork with no
  `resumed`/`forked`/`resumeNote`, and a cold resume that left the task preset on
  the user's conversation — confirming the fix.

### Notes

- No configuration or state migration: `lowtide.json` is unchanged and the five
  host peer ranges stay `>=0.1.0-rc.7 <0.2.3-0`.

## [0.3.0] - 2026-11-10

### Fixed

- **Peak-hour typing no longer loses focus or cancels IME composition (#10).**
  The old `conversation.composer` chain elected `InterceptCard` on the first
  non-empty draft. DSH then hid the native Lexical fallback with `display:none`,
  cancelling an active composition; the card's second textarea also wrote every
  key back into the host draft. The peak card now lives in
  `conversation.input.dock`, the native composer stays resident as the only text
  editor, and dismissals no longer mutate the draft to force a re-render.
- **The continuation picker reads the current session cache layout (#11).**
  DSH 0.2.1 moved from `session_projcache.json` to
  `session_projcache/sessions/<id>.json`. The picker now prefers the per-record
  document, falls back to the legacy table when it is absent or malformed, and
  restores titles, `lastPromptAt` and activity ordering. Untitled sessions use a
  bounded first-prompt label instead of immediately degrading to a bare id.
  Blank/archive filtering and per-workspace limits are unchanged.

### Changed

- Peak-hour interception is now a non-destructive prompt. Run-now, queueing,
  workspace selection, price estimates and dismiss-today remain explicit user
  actions; ordinary typing and native send never replace the composer.
- All five host peer ranges now accept the verified 0.2.2 prerelease line:
  `>=0.1.0-rc.7 <0.2.3-0`.

### Verified

- Core 60 and plugin 191 unit cases pass; build and strict typecheck are clean.
- The new peak-prompt Playwright spec verifies composer DOM identity, focus,
  composition events, failed-queue draft preservation and successful queueing.
  Existing `dock-new`, `g2-modal` and `smoke` specs also pass.
- An isolated DSH 0.2.2-rc.1 web profile with its own home, port and synthetic
  data verified both issues, including current-only and mixed cache layouts.
  No real model turn or batch ran. The original macOS system-Pinyin environment
  was not available for a direct retest.

## [0.2.8] - 2026-10-17

### Fixed

- **The plugin stopped loading entirely on DSH 0.2.1.** 0.2.6 and 0.2.7 declared
  the host range as `>=0.1.0-rc.7 <0.2.1-0`. The DeepSeek Harness release that
  bundles `@deepseek-ai/dsh-desktop-runtime@0.2.1-rc.2` runs the 0.2.1 runtime,
  which sits outside that range, so the compatibility gate refused the plugin
  and the loader dropped the whole bundle rather than one surface:

  ```
  dsh: skipping profile bundle "dsh-lowtide":
    Plugin dsh-lowtide@0.2.7 is incompatible with dsh 0.2.1-rc.2:
    requirements {"@deepseek-ai/dsh-agent":">=0.1.0-rc.7 <0.2.1-0", ...}
  ```

  The upper bound is now `<0.2.2-0` on all five host peers. Nothing else
  changed: the version gate was the only incompatibility.

### Compatibility

Checked against the 0.2.1-rc.2 runtime itself, not inferred:

- every icon the client bundle resolves at runtime — `IconChecklistOutlineRegular`,
  `IconPlusOutlineMedium`, `IconQueueOutlineRegular`, and the rest — is still
  exported by the shell's seeded `@deepseek-ai/dsh-client-ui-primitives`
  (17 of 17); `Button`, `Modal`, `Pill`, `StateDot`, `Toast`, `Tooltip` and
  `writeClipboard` are unchanged, and `Modal` still takes `closeLabel`;
- the `conversation.input.dock` slot contract is present with the same
  `InputZone` owner props and the same standard `useInput` selector, so the dock
  renders without changes;
- `dsh.bundle.patch` and `dsh.client.inject` are validated the same way, so the
  package manifest needs no other edit;
- the widened range is accepted by the host's own `semver` for `0.1.0-rc.7`,
  `0.1.1-rc.2`, `0.1.5-rc.1`, `0.2.0-rc.2` and `0.2.1-rc.2`, and still rejects
  `0.2.2-rc.1` — untested hosts stay refused loudly rather than silently
  accepted.

### Notes

- No client or host code changed in this release; `lib/index.js` is byte-identical
  to 0.2.7.
- If a profile's `dsh.profile.bundles` lost the `dsh-lowtide` entry during a host
  upgrade, add it back — a version fix alone will not load the plugin.

## [0.2.7] - 2026-10-11

### Fixed

- **The queue dock (and every other icon-bearing surface) crashed on the DSH
  0.2.0 line.** DSH 0.2.0 renamed the whole `@deepseek-ai/dsh-client-ui-primitives`
  icon set from size suffixes to weight suffixes — `IconChecklistOutline14`
  became `IconChecklistOutlineRegular`, `IconPlusOutline16` became
  `IconPlusOutlineMedium`, and the old spellings are no longer exported. A
  missing named export arrives as `undefined`, and React renders an undefined
  element type as error #130 ("Element type is invalid"); the shell boundary
  reports it as `slot entry crashed in 'conversation.input.dock'` and drops the
  **entire slot region**. The dock's row is built from five icons
  (checklist / chevron-up / chevron-down / plus), so it was the first surface to
  disappear — the price pill, intercept card, task rows, task form, confirm
  gate, dropped rows and candidate list were affected by the same cause and
  would have followed.

### Changed

- **Icons now resolve at runtime instead of importing fixed names.** The new
  `client/lib/icons.tsx` probes the primitives module and prefers the 0.2.0
  weight-suffixed spelling, falling back to the size-suffixed one older shells
  ship, and renders nothing when a shell offers neither — so a partial shell
  degrades to a missing glyph instead of taking down the slot. All 15 icon
  names used by the plugin resolve on `0.2.0-rc.2`
  (`IconX…14` → `…Regular`, `IconX…16` → `…Medium`). This is the same
  probe-don't-assume shape the 0.2.3 session-API shim uses.

### Verified

- Reproduced the crash against a real DSH 0.2.0-rc.2 host in a browser over the
  DevTools protocol: `slot entry crashed in 'conversation.input.dock'` with
  React error #130, and the plugin's CSS-module classes absent from the DOM.
- After the fix, the same host in a clean browser profile renders the dock —
  `闲时队列 0 项 / 新建 / 展开` plus the onboarding banner — with **zero**
  React errors.
- Plugin 185 cases (23 files) and core 60 cases (2 files) pass; typecheck clean.

## [0.2.6] - 2026-10-11

### Fixed

- **Install and startup refused on the DSH 0.2.0 line.** Every release from
  0.2.3 through 0.2.5 declared its host requirement as a caret —
  `^0.1.5-rc.1` in 0.2.3/0.2.4, then `^0.1.0-rc.7` in 0.2.5 — and a caret on a
  `0.x` version is bounded above by the next minor. `^0.1.0-rc.7` therefore
  means `>=0.1.0-rc.7 <0.2.0`, so it can never match a `0.2.0-*` host. On DSH
  Desktop 2.0.19 (DSH `0.2.0-rc.2`) the compatibility gate in
  `@deepseek-ai/dsh-app-boot` — `semver.satisfies(runtimeVersion, range,
  { includePrerelease: true })` — rejected the plugin outright:
  `Plugin dsh-lowtide@0.2.5 is incompatible with dsh 0.2.0-rc.2 ... Running it
  may cause crashes or data loss.` The install was denied and the profile
  startup denied the row, so the plugin could not be installed or started at
  all. The declaration is now an explicit interval,
  `>=0.1.0-rc.7 <0.2.1-0`, on all five host peers.
- **The 0.2.5 attempt to restore marketplace visibility only moved the
  problem.** Lowering the floor back to `^0.1.0-rc.7` restored the
  `0.1.1`-generation desktop host, but that same range is what excludes the
  `0.2.0` line. The two generations need one range that spans both, which a
  single caret cannot express.

### Compatibility

- Verified by running both compatibility evaluators the ecosystem actually
  uses — `@deepseek-ai/dsh-app-boot`'s `evaluatePluginCompatibility()` (the
  install/startup gate) and dshmarket's `satisfiesRange()` + `classifyPeer()`
  (discovery and profile preflight) — against four hosts:
  `0.1.0-rc.7`, `0.1.1-rc.2`, `0.1.5-rc.1`, `0.2.0-rc.2`. All four pass both
  evaluators; the new range introduces no risk verdict and no warning.
- The upper bound is written out rather than left open, so an untested future
  host (for example a later `0.2.1` prerelease) is refused loudly instead of
  passing silently.
- No code change. 0.2.3 already feature-detects the session API generation at
  runtime, and the host half touches only five host symbols, all present in
  `0.2.0-rc.2`: `dsh-agent.installModelSelection`,
  `dsh-llm.{createUserMessage,ReasoningEffortId}`,
  `dsh-session.{SessionId,SessionLogOffset}`. End-to-end verified by installing
  the packed tarball into a clean DSH `0.2.0-rc.2` home and booting it.

## [0.2.5] - 2026-09-17

### Fixed

- **Marketplace visibility on DSH Desktop restored.** The peerDependencies
  floor moved to `^0.1.5-rc.1` in 0.2.3, and the marketplace's
  compatibility filter reads exactly that field — on the desktop's
  0.1.1-generation host the entry stopped matching and was hidden from
  Discover/search, even though the code runs on both engine generations
  (0.2.3 added runtime feature-detection for exactly that). The floor is
  back at `^0.1.0-rc.7`. No functional change.

## [0.2.4] - 2026-09-15

### Added

- **Multiple off-peak run windows (issue #5).** The batch schedule is no
  longer limited to a single daily window: the settings section now edits a
  list (e.g. a noon slot *and* an evening slot), with add/remove rows
  (1–6 windows), inline duplicate merging, and a non-blocking overlap hint.
  Each window runs at most one batch per occurrence — the once-per-window
  latch keys on the window's range, so noon and evening batches both fire on
  the same day. The confirm gate and the countdown point at the nearest
  upcoming window, and the morning report records which window actually ran.
  (The peak/off-peak *price* windows below it already supported any number of
  entries — the "two windows" seen there are just the official defaults.)

### Fixed

- **Run-window editor layout in Settings.** The editor sat inside one
  `minmax(200px, 1fr)` grid cell while a row needs ~316px and grid items do
  not clip, so on narrow panes the row (and its delete button) spilled over
  the neighbouring field. The editor now owns a full grid row
  (`grid-column: 1 / -1`), rows wrap like the price-window rows, and the
  inputs are shrinkable 36px controls. The row's delete button moved from the
  28px `sm` size to the full `md` target, and the last remaining row's
  disabled button now carries a tooltip ("at least one run window").

### Changed

- **Config shape: `batch.windows: string[]` joins the legacy `batch.window`.**
  The list is authoritative on write; `window` is kept as a mirror of its
  first entry, so downgrading to 0.2.3 keeps running window #1 and pre-0.2.4
  state files load untouched (absent list = the single legacy window).
  `PUT /ds-lowtide/config` validates each range (`HH:MM-HH:MM`, 1–6 entries)
  and rejects exact duplicates. Overlapping windows are allowed: the first
  covering range owns the latch and tasks already run inside the overlap are
  not re-run.
- **Semantics unchanged otherwise:** `maxTasksPerNight` stays a *per-batch*
  cap (two windows may run up to 2× that many tasks in a day), while
  `budgetDailyYuan` stays a *daily* cap shared across windows; `paused`,
  `tz`, and the gate lead time remain global.

## [0.2.3] - 2026-09-15

### Fixed

- **Web boot failure on dsh 0.1.5 (issue #4).** The 0.2.2 client bundle
  externalised `@deepseek-ai/dsh-client-runtime/client`, a package the 0.1.5
  plugin tree no longer ships (its snapshot-store engine was promoted to
  `@deepseek-ai/dsh-client-store`). With no manifest row and no seed word for
  it, the client module loader threw
  `require("@deepseek-ai/dsh-client-runtime/client") missed the module table`
  and the whole plugin failed to load. The store engine is now imported from
  `@deepseek-ai/dsh-client-store` and **bundled into** `lib/client.js`
  (a plugin-private store needs no shared identity), so the bundle's externals
  shrink to the three words every shell generation seeds statically:
  `react`, `react/jsx-runtime`, `@deepseek-ai/dsh-client-ui-primitives`.
  Verified against a clean dsh 0.1.5-rc.1 install: every external resolves to
  a shell static module, and the served bundle contains no `dsh-client-runtime`
  reference.
- **Continuation fork path reconciled with the dsh 0.1.5 session API.**
  `Session.events` is gone in favour of `snapshotEvents()`, and the fork's
  inherited prefix length moved from `meta.seedLength` to the top-level
  `inheritedEventCount` (gated on `meta.isSeeded`). The host half now
  feature-detects the generation at runtime, so lossless fork continuation
  works on both dsh ≥ 0.1.5-rc.1 and the 0.1.1-era host inside DSH Desktop
  2.0.3.
- **`Modal` calls updated for ui-primitives 0.1.5**, which made the
  accessibility prop `closeLabel` required (it defaulted to `"Close"` before).
  All seven call sites now pass a localized label (new `modal.close` key;
  existing `detail.close` / `report.close` reused). Safe on the desktop's
  0.1.1-era Modal too — the prop already existed there with a default.
- **Two time-bomb tests pinned.** `ledger-cost` / `store-intake` asserted
  V4 Pro peak pricing with the live clock; since the dated billing route took
  effect (Beijing 2026-09-14 12:00, pro bills as flash) they failed on any run
  after the switch. Both now pin the clock before the route.

### Changed

- Build hardening: the client bundler's platform-external list is now the
  **7-word intersection seeded by every known shell generation** (react,
  react/jsx-runtime, react-dom, react-dom/client, cordis, ui-slots,
  ui-primitives); everything else `@deepseek-ai/*` must be explicitly inlined
  or the build fails. The per-package exemption for the runtime client is
  deleted — exemptions are exactly what produced #4.
- `dsh.client.inject` pruned to the services the client actually waits on
  (`locale`, `ui-conversation`, `ui-settings`, `connection`).
- Dev/peer dependencies moved to the 0.1.5 line (`^0.1.5-rc.1`);
  `dsh-client-runtime` and the unused `dsh-host-apiproxy` dropped,
  `dsh-client-store` + `dsh-client-ui-renderer` (types-only: the 0.1.5 home of
  the `ctx.slots` augmentation) added.

### Compatibility

- dsh CLI **≥ 0.1.5-rc.1** (verified on a clean isolated install: manifest
  row, loader replay, host endpoints) and **DSH Desktop 2.0.3** (0.1.1-era
  shell — its seed table covers the three externals, and the session fork
  shim targets its API generation). Older 0.1.1-era CLI shells share the
  desktop's seed table and should behave the same, but only the two targets
  above are tested.

## [0.2.2] - 2026-09-11

### Fixed

- **Price pill no longer freezes (the reported bug).** The session-header
  闲时/忙时 indicator was a pure mirror of the host's pushed snapshot, and the
  client disabled its 4s polling the moment the EventSource reported `open` —
  with no freshness check. One silently stalled stream (host restart leaving a
  half-open socket, a hidden/frozen Electron window, system sleep, a swapped or
  capped SSE client) froze the indicator indefinitely while the clock moved on,
  and `connected === false` was invisible while a snapshot existed.
  - The displayed tier is now derived **locally** from the host's windows and
    this machine's clock (`client/lib/tierClock.ts`, using the very same
    `levelAt` from `lowtide-core`), recomputed on every frame, on a 30s
    heartbeat, and exactly at the next window boundary.
  - A **watchdog** demotes a silent-but-open stream after 45s, re-enables the
    polling fallback, and reconnects with 5s→60s backoff; the host now also
    sends an SSE `retry: 5000` hint.
  - Staleness is **visible**: the pill's dot switches to the warning state and
    the tooltip reports how old the pushed data is.
  - The same clock now drives the intercept card's busy/idle decision, and the
    24h price band's "now" marker ticks on its own (it used to be computed once
    per render).
  - Host side: a throwing `statePayload()` can no longer reject the
    fire-and-forget broadcast (which silently killed the heartbeat); SSE
    clients are also dropped on socket `error`, not just `close`.
- **Broken theme token fixed** (found by the `css-vars` e2e check): the task
  detail's resume warning used `--dsw-alias-state-warning-primary`, a token the
  host theme does not define (the real one is `--dsw-alias-state-warn-primary`),
  so the warning silently rendered with an inherited colour.
- **e2e specs made self-sufficient** (they assumed a restored conversation):
  an empty "new session" hides the session header, so `g4-window-editor`
  (which clicked a workspace node) and `g1-screens` (which waited for the
  removed `"/M"` price text) could never reach the pill. Both now use the new
  shared `test/e2e/pill.ts` helper (`pillOf()` + `openConversation()`, which
  opens conversations until the pill actually mounts); `g6-pill-clock` uses it
  too.

### Changed

- **DeepSeek official table refreshed to the 2026-09-10 V4.1-Flash release**
  (sourced from api-docs.deepseek.com): the flash row is now 2 / 0.04 / 8 (peak)
  and 1 / 0.02 / 4 (off-peak) ¥ per 1M tokens; V4 Pro keeps 9 / 0.3 / 27 and
  4.5 / 0.15 / 13.5. Peak hours are unchanged (Beijing weekdays 09:00–12:00 and
  14:00–18:00; weekends entirely off-peak).
- **Model naming**: `deepseek-flash` (DeepSeek-V4.1-Flash) is the canonical
  flash id. The retired ids `deepseek-v4-flash` and
  `deepseek-v4-flash-vision-exp` are kept as **aliases** (DeepSeek routes their
  requests to V4.1-Flash and bills Flash prices), so existing tasks and Harness
  catalogs stay priced instead of falling back to "价格未知".
- **Dated billing route**: from Beijing 2026-09-14 12:00 (04:00Z) every
  `deepseek-v4-pro` request is billed as Flash — the ledger follows the official
  routing, and `/ds-lowtide/models` exposes the notice in the UI.
- Hard-coded model ids are gone from the client: the new-task modal follows the
  live selection, the intercept card follows the live model, and the price-table
  editor lists the union of the official table, the live Harness catalog and any
  user override — a future DeepSeek rename needs no code change.
- `settings.officialBody` (zh/en) rewritten for the 2026-09-10 scheme; a new
  drift notice appears when the saved windows no longer match the official
  hours, next to the existing one-click "adopt official hours" action.
- Task reasoning efforts are fenced for `deepseek-official`: anything outside
  the adapter's wire set (off/low/high/max) is dropped instead of being sent —
  `dsh-llm-deepseek` throws `UNSUPPORTED_REASONING_EFFORT` for it.
- The `permission.presets` row patch now documents its binding to the
  `dsh-base` version (a row patch replaces the whole config).
- Versions aligned at 0.2.2 across the root, `lowtide-core` and the plugin;
  release tarballs (`packages/*/*.tgz`) are gitignored.
- `dev` script moved to `@deepseek-ai/dsh@0.1.5-rc.1`; devDependencies stay on
  the verified `^0.1.0-rc.7` line (satisfied by both the 0.1.1-rc.2 and the
  0.1.5-rc.1 runtimes).

### Tests

- Core: 54 cases (new: legacy-id aliases, the V4 Pro routing boundary at
  2026-09-14 03:59:59Z / 04:00:00Z, `nextLevelChangeAt` boundaries, weekends and
  midnight-crossing windows).
- Plugin: 178 cases (new `test/tier-clock.test.ts` pins the fix — a 17:59:30
  clock flips to 闲时 just after 18:00 with **zero** server frames, the 30s
  heartbeat catches a late boundary, config edits re-derive immediately, and
  `stop()` cancels both timers).

## [0.2.1] - 2026-09-01

### Fixed

- Marketplace installation failure reported after the v0.2.0 release:
  installers fetching the plugin through the `releases/latest` download URL
  could receive a stale cached tarball (0.1.3), which broke pnpm's install
  and left the profile inconsistent. Install/update via the versioned URL
  `releases/download/v0.2.1/dsh-lowtide.tgz` (or the marketplace once
  catalogued). No functional changes versus 0.2.0.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.2.0] - 2026-09-01

### Added

- In-place task editing: queued tasks can be revised after submission
  (prompt, strategy, model, workspace, locked files) while keeping their id,
  status and triage history. Editing re-runs the intake pipeline — fresh
  sha256 snapshots, fresh git ref, new estimate — and the five pre-run
  preflight checks still gate the batch at run time. Edit audit counters
  track how often a task was edited.
- Penetration test suite (`test/pentest/`, 30 cases) covering the trust
  fence, path confinement, config bounds, body/SSE/file-size limits and
  git-hook abuse.

### Changed

- Monorepo package directory renamed `packages/dsh` → `packages/dsh-lowtide`
  to match the package identity. Plugin id, routes, state file and npm name
  are unchanged — zero migration for existing installs.
- Reasoning-effort picker shows each model's own adapter-declared labels
  verbatim (e.g. the model's native "Low"/"High") instead of generic
  translations.

### Security

- git calls now disable `core.fsmonitor`: a malicious workspace could point
  the hook at an executable and achieve RCE during read-only git commands.
- Locked files are confined to the workspace via realpath resolution —
  `../../` traversal and in-workspace symlinks pointing outside are rejected.
- Config updates enforce bounds: non-negative prices/budget, positive
  multiplier, sane batch limits, ISO weekday 1–7, IANA timezone validation.
- Request body capped at 1MB (413), SSE connections capped at 16 (429),
  locked-file snapshots capped at 64MB with streamed hashing.
- 500 responses no longer echo internal error text; state file is
  owner-only (0600) on posix.
- Threat model documented in SECURITY.md (loopback trust boundary).

## [0.1.1] - 2026-08-23

### Added

- Weekend all-day off-peak pricing support (DeepSeek pricing update of
  2026-08-23): weekends are off-peak all day, peak windows apply to weekdays
  only.
- Peak-cost baseline (`peakCostOf`) for the savings figure: only models with
  a real price entry (official table or user override) report savings;
  unknown models report 0 instead of fabricated numbers.
- Per-task batch model picker: any model connected to the local Harness
  (including custom providers), grouped by provider.
- Bilingual README (English + 简体中文) with interface screenshots.

### Fixed

- English UI copy: removed a stray Chinese fragment in the iterative-strategy
  placeholder text.
- `types` field of `dsh-lowtide` now points at the actual declaration output
  (`lib/types/src/index.d.ts`).

## [0.1.0] - 2026-08

### Added

- Initial release candidate: human-adjudicated off-peak batch pipeline for
  DeepSeek Harness (dsh), desktop and web.
- Six UI surfaces: price pill, peak-hours intercept card, queue dock, batch
  confirm gate, execution report, settings section, plus the new-task modal.
- Four execution strategies: single / iterative / sampling / review.
- Three autonomy levels (L1 per-task / L2 batch / L3 full-auto) with
  per-task override.
- Custom busy/idle windows with local-timezone semantics and a live 24h
  price band; one-click adoption of official peak hours.
- Preflight gates (workspace, git HEAD snapshot, locked-file sha256, window
  fit, daily budget); atomic, self-healing state persistence.
- 168 unit tests + 10 Playwright e2e specs.
