# Changelog

Notable changes to `dsh-swarm-orchestrator`. Versions follow the npm package.

## 0.6.41 — English and Simplified Chinese guides

- Updated both guides with a single-provider setup, quota recovery steps, storage recovery precautions and the defaults shipped in the web bundle.
- Included `docs/zh-CN.md` in the npm package. Routing and retry behavior is unchanged from 0.6.40.

## 0.6.40 — Roster enforcement and retry recovery

- Manual retries and cancelled siblings start with the current primary model and initial effort. Only automatic retries advance the model chain. Retry limits and provider deadlines still apply.
- The roster lock now enforces pinned model chains for existing and new tasks. Swarm checks tracked builder and reviewer requests before forwarding them. Remove unwanted fallbacks before locking a role. Unpinned roles can still inherit a model.
- The board shows the previous builder and next model separately. Quota holds identify the provider and model. The roster warns when a fallback can spend another provider's quota. After a dependency recovers, downstream work returns to the queue and waits for acceptance.
- On local Windows storage, `windowsDeleteOwnerOnClose` can release a newly created ownership marker on forced host exit. This option defaults to off and never takes over an existing marker.
- The npm peer ranges now include DSH 0.3.0 release candidates. Restart the DSH host after upgrading and reload the dashboard to use the new controls.

## 0.6.36 — saved-chat workspace lookup

- Read the first complete Zstandard frame when resolving an idle chat's workspace. Node 24.23 can decode multiple frames in one call, so later conversation data could previously exhaust the header read limit and the board would show all workspaces.
- Keep the 64 KiB bounds on both input and decoded output. A truncated or invalid header leaves the chat unresolved. A torn event after a complete header still permits workspace lookup.

## 0.6.35 — current DSH, local models and orchestration recovery

- Support carrier-admitted and Connection-admitted HTTP requests, browser mount prefixes and stored V3, V4 and earlier session headers. An authenticated owner receives a diagnostic when startup cannot open the journal.
- Use DSH managed activations for builders and reviewers. Reserve each child identity before the first model call, preserve the selected model tag and cancel the exact activation. Keep the older spawn API for earlier hosts.
- Support DSH presets per role and refuse legacy tool restrictions that the active API cannot enforce. Read-only runs pass the architect plan and task summaries through prerequisite handoffs. Writable runs give downstream tasks the exact per-run plan path. The dependency-board exporter honors workspace permissions.
- Tie HTTP, command and tool registrations to Cordis service lifetimes. Roll back partial tool registration, close streams when their peer disconnects, and reject a pending mutation if its owner or plugin has been disposed.
- Read the current `models.catalog` and the earlier session catalog used by the DSH composer. Document a local Ollama provider and extend runtime peer ranges to include the tested release-candidate and alpha lines.

## 0.6.34 — roster localization and runtime alignment

- Built-in Roster role names follow the interface language. The `architect` / `builder` / `reviewer` / `integrator` card headers render 架构设计 / 干活出工 / 测试复查 / 整合收拢 in Chinese; a label customized under 人设与描述 always wins, custom roles keep their own name, and the stored duty table is never rewritten by a translation (the role id and the editable display-label field stay untouched).
- The 运行时调优 section now shares the role-card grid's 16px inline padding, so its title, labels and inputs line up with the left border of the Architect card in both the Swarm tab and the Settings page.
- Regressions: translated role names ship in both locales (lockstep-checked), a customized label is never overwritten, a zh render cannot rewrite the stored label, and roster/runtime padding parity. Full suite: 1,009 tests across 39 files.

## 0.6.33 — reviewed hardening plan

- Keep physical task ownership through child/Shell drain at every replacement, dependent, review and recovery path. Restore persisted reviews idempotently; commit builder completion with acceptance-pending before releasing ownership. Terminal run notices wait for drain.
- Persist policy v1 for new runs, with monotone run-policy floors and separate execution/artifact/acceptance/provenance states. Required artifacts hold; warn/strict/off review are explicit. Strict failures park for human intervention rather than silently approve or fail the entire run. Old policy-absent histories retain their original meaning.
- Validate bounded structural artifacts and retain byte identity even for readable invalid content. Bind review and destructive task decisions to displayed observations, reject stale decisions, consume review episodes once, and journal decision identity/actor/reason. Required/strict external completion cannot bypass acceptance.
- Prefer typed failure information over timing/diagnostics, select a single task retry owner ahead of native retry middleware, persist bounded Retry-After plus jitter, and hold permanent/quota errors. Add a persisted, heartbeat-independent `maxAttemptSeconds` model-work ceiling shared with review (default 3600, 0 disables), not a certified spend cap or semantic-progress validator.
- Add meaningful cursor waits, immediate final/abort handling, terminal/drained/any-final modes and bounded output. Heartbeat-only activity no longer wakes default supervision.
- Acquire non-expiring cooperating-writer ownership before event loading/repair; retain it across durability rollback and async service drain; add explicit write-free replay snapshots. New protocol-3 writes prevent unsafe downgrade, preserving legacy/v2 bytes. Crash markers require proven manual recovery; no expiry/PID-based takeover or raw-writer/distributed fencing is claimed.
- Journal observed provider-attempt reservations/sends/settlements via native `llm/stream`, retain unknown usage/cost, and gate advisory observed-request counts before adapter I/O. Expose capability/accounting metadata. Refuse all hard budgets and uncertified strict isolation rather than fabricate request coverage or read confinement.
- Export deterministic-first per-item coordination and an existing-event-store CAS checkpoint adapter: immutable manifests, independent extraction/source-read branches, per-item joins, bounded corrections, explicit qualified holds and synthetic resume. No new scheduler, actual research rerun, qualified admission or filesystem isolation is implied.
- Default tests isolate `DSH_HOME` and exclude deployment suites unless explicit exported fixtures are supplied. Add restored-mtime-resistant SHA-256 host/client build receipts. Source tests include fail-before lifecycle regressions, composed-hook proofs, storage process contention and golden legacy/new-policy replay.
- First release of the hardening implementation. Deploying it to a running host still requires an intentional reload/restart plus an exclusive-storage upgrade check; tests and builds never touch a live host, the frozen research pilot, or S8 work.

## 0.6.32 — notices reach a busy dispatch turn

- Deliver swarm notices on the channel the dispatching session's live status calls for: an idle owner gets one ordinary turn (`followup`), a busy one is `steer`ed so the notice is consumed at its **next step**. A mid-turn `followup` is claimed only once the running turn fully ends, and a turn that ends by abort/error replays only a *latched* wake — production left a completed-run notice sitting in the queue dock behind the dispatching turn until a human clicked Steer. `inject` is the no-wake fallback for a host without `steer`; an unknown status keeps `followup`, the always-delivered option on an older host.
- Attribute every notice as a plugin **notice** instead of a user message. A `source.kind: 'user'` is read as human authorization by goal, skill-scan and wake-budget policy and rendered as the operator's own chat bubble; notices now render as a collapsed `dsh-swarm-orchestrator` transcript row with a bounded one-line summary.
- Use the producer-owned `plugin:dsh-swarm-orchestrator` source kind for both notices, matching the V3→V4 migration. The retired generic `plugin` wrapper caused native V4 persistence to reject the turn with `format v4 message requires a producer-owned source kind`; regressions now reject that wrapper and require the producer-owned kind.
- Route the B2 human-attention ping the same way. A stranded attention ping is worse than a stranded completion notice: the human decision it carries never reaches the chat.
- Regressions: a busy dispatcher is steered (never left queued), an idle one gets a follow-up turn, a busy host without `steer` falls back to `inject`, an unknown status keeps `followup`, a throwing channel stays contained, and the attention ping carries the plugin-notice provenance. Full suite passes 605 tests across 32 files.

## 0.6.31 — lifecycle hardening and readable Flow

- Apply admission to reads and mutations before parsing; bound bodies, SSE streams, buffering and drain time. Authenticate completion and interruption.
- Capture delegated sandbox authority before publication, execute command evidence through DSH Shell, and use one fenced finalizer for normal and recovered completion.
- Retain concurrency holders through actual child/evidence cleanup, including cancellation, stagger reservations and cleanup failures. Repair retry wakeups, pause/resume and per-owner notification delivery.
- Fence protocol-2 events and reports by exact run/task/attempt/phase; stale events cannot change task or run timestamps. Record actual provider-qualified fallback/effort and separate builder/reviewer identities.
- Preserve append snapshots durably, repair torn tails without losing future appends, surface corruption, isolate listeners, and validate immutable bounded settings and DAG inputs.
- Harden the single shared SSE transport and snapshot/action ownership. Preserve dirty settings drafts with observed conflicts, prevent stale drawer actions, and label unavailable/exhausted reviews honestly.
- Left-align Flow waves, scheduler and report, default to readable native-size nodes, and add zoom/100%/Fit controls. Fit measures both axes; the scaled canvas no longer leaves phantom overflow. Resize, zoom and drawer changes return to the left edge, while ordinary progress preserves zoom and pan.
- Add deterministic isolated transport, state, lifecycle, authority, persistence, routing, admission and Flow geometry regressions. Type checking and the host/client build pass; the full suite passes 601 tests across 32 files. The boot audit uses a copied production log in isolated storage; deployment-dependent assertions may skip when their prerequisites are absent.
- Ten isolated headless Chrome checks passed for the earlier centered Flow revision, covering sizing, Fit, zoom, resizing, task clicks and progress. The subsequent left-alignment change adds geometry and rendering regressions. No verification against the operator's authenticated GUI or production mutation is claimed.

## 0.6.30

**The Flow layout fix that actually works - and a correction to 0.6.29's diagnosis.**

### Corrected

- **0.6.29 diagnosed the Flow collapse as a missing `flex-grow` and fixed it with a
  flex rule. That was wrong, and the fix was inert.** `.dsh-swarm-body` is not a flex
  row: it is a 3-column **grid** (`grid-template-columns: 230px 1fr auto`) sized for
  the board's three children - runs list, main, drawer. The Flow arm supplies only TWO
  children, so its `<main>` landed in the **230px track** (the squeezed canvas, whose
  fit-to-pane observer then clamped the scale to its 0.3 floor) and the drawer landed
  in the **1fr track**, stretching across the rest of the window. Grid ignores the
  `flex` property, so 0.6.29 changed nothing.

### Fixed

- The Flow body overrides the columns for itself only:
  `.dsh-swarm-body.dsh-swarm-flow-body { grid-template-columns: 1fr auto; }` - the
  canvas takes the flexible column, the drawer its own `auto` track (still
  `width: 320px`), and the board's layout is untouched.
- The drawer's definition list could blow past its 320px box: its `1fr` column has a
  min-content floor, and long unbreakable values (write-scope paths) forced the panel
  wider than its `width`. It is now `auto minmax(0, 1fr)` with `overflow-wrap: anywhere`
  on the values, so long paths wrap instead of stretching the panel.

### Tests

- The stylesheet test now pins what the fix actually depends on - the grid override
  for the flow body (the old assertion pinned a `flex` rule that grid ignores) - plus
  the drawer's fixed `width: 320px` as a second guard.
- Suite: **252 tests, 252 pass** - this release adds no tests, it corrects what an
  existing one pinned.

### Known residual

- unchanged: J10's turn-bounded pump can exhaust its 2000 turns under load; the only
  red in recent verification batches.

## 0.6.29

**Two Flow-view defects fixed: the drawer no longer crushes the canvas, and a run with no tasks can no longer render a blank tab.**

### Fixed

- **The 0.6.28 drawer collapse.** `.dsh-swarm-main` carries `min-width: 0;
  overflow: hidden` but **no `flex: 1`** - correct for the Board arm, whose content
  supplies the width, but the Flow arm that 0.6.28 wrapped in that same class has no
  definite width, so the column collapsed to roughly the legend's width. FlowChart's
  fit-to-pane observer then measured that sliver and clamped the scale to its 0.3
  floor - the reported tiny, overlapping node cluster at the far left, with the X
  sitting left of the panel edge. The Flow arm now carries a flow-specific
  `.dsh-swarm-flow-main { flex: 1 1 auto; min-width: 0 }`, and `.dsh-swarm-main` is
  deliberately untouched because the Board view depends on its current form. The scale
  clamp is unchanged: given a definite width the canvas scales normally and scrolls,
  since `.dsh-swarm-flow` already has `overflow: auto`.
- **A run with no tasks rendered a blank Flow tab** - just the legend, which reads as a
  broken canvas, because there was no empty state at all. The Flow arm now
  distinguishes the two empty cases explicitly: no run in scope (the existing
  placeholder) and a run with no tasks (new `flow.noTasks`, English and Chinese),
  reusing the existing placeholder styling rather than inventing any.

### Tests

- 4 new tests, rendering `SwarmTab` itself rather than the chart in isolation: the Flow
  arm's `main` carries both classes (catching exactly the 0.6.28 collapse);
  `client/swarm.css` still contains a flex rule for `.dsh-swarm-flow-main` (catching
  silent CSS removal, which the class assertion alone would pass); a run with no tasks
  renders the placeholder and NOT a bare legend; and a run with tasks renders the
  canvas and legend with no placeholder (catching an over-eager empty state that would
  hide a real run).
- Layout geometry itself stays unprovable without a DOM/jsdom harness: these tests pin
  the class, the rule and the empty state, not the rendered result. Confirming the
  canvas fills its column is the operator's refresh.

### Known residual

- J10's turn-bounded pump can still exhaust its 2000 turns under load: it failed once
  at 30.9 s during this work and was the only red in the suite. Pre-existing, first
  documented in 0.6.26, unrelated to these changes - and the next thing worth fixing.

## 0.6.28

**Fix: the Flow tab's new click selected a task but could not show a sidebar.**

### Fixed

- **0.6.27 wired the Flow boxes to a selection the Flow view had no way to display.**
  The task drawer was rendered inside the *board* arm of the tab ternary
  (`client/SwarmTab.tsx`, the drawer opening at ~509 within the board branch), while
  the flow arm returned a bare `<FlowChart>` with neither the `.dsh-swarm-body` flex
  row nor any drawer. So clicking a box set the shared selection - the blue ring
  appeared, exactly as the operator reported - and nothing else could happen, because
  the drawer had no render site in that view. The drawer is now built once as a shared
  value and consumed by both arms, and the Flow canvas is wrapped in the same
  `.dsh-swarm-body` / `main.dsh-swarm-main` structure so it shrinks and scrolls beside
  the drawer instead of being clipped. The board's own layout is untouched: its
  wrapper and its drawer slot are unchanged, which is why this was the smaller, safer
  change than hoisting the drawer to the component root.
- Roster deliberately does not share the drawer - it is a full-width settings form
  with no task context and would need its own semantics.

### Tests

- **The test that would have caught it**: `tests/flow-drawer.test.ts` renders
  `SwarmTab` itself (mocked board store, stubbed localStorage, `renderToStaticMarkup`)
  instead of `FlowChart` in isolation - which is precisely why the 0.6.27 tests missed
  this. It asserts the drawer is present in the Flow view with a selected task, that it
  sits after the canvas as a sibling column rather than nested inside it, that it is
  absent with no selection, and that it is still present in the Board view (guarding
  the extraction). **Fail-before proof**: removing the flow arm's drawer render fails
  the first of those in 11 ms.
- Suite: **248 tests, 248 pass, 22/22 files**.

### Known residual

- J10's turn-bounded pump can still exhaust its 2000 turns in the heaviest loaded run:
  it failed once (59.3 s total) in run 1 of three during this work, with runs 2 and 3
  green. The assertion is load-sensitive; the behaviour under test is not.

## 0.6.27

**Flow-chart boxes now open the task detail sidebar, exactly like board cards do.**

### Added

- **Click a task box in the Flow tab to open the same right-hand task sidebar.** The
  two views share one selection, so opening from Flow and switching to Board shows the
  same task selected, and closing with the X clears both. A node resolves to its own
  task AND run, so the sidebar can never show a task under another run's context, and
  non-task nodes - scheduler, run report, wave labels - stay deliberately inert.
- **Real interaction affordances**, not just a click handler: pointer cursor; hover
  feedback (brightness plus a subtle ring, because the box border is set inline from
  status and should not be fought); a 2px blue ring on the open task; `role="button"`,
  `tabIndex`, `aria-pressed`; and Enter/Space activation, with Space preventing the
  page from scrolling. No new dependencies and no new locale strings were needed.

### Tests

- 14 pure tests for the new `client/flow-select.ts` - selection resolution and the
  attribute rules, including refusing decoration (`{}`, `null`, `undefined`,
  `taskId: 42`, blank strings), refusing a task that is absent from the run or that
  belongs to a different run, degrading to no-selection on a malformed board, and
  never letting a non-task node select anything.
- 5 structural tests over `renderToStaticMarkup`: task boxes carry the button
  semantics and the clickable class, scheduler and report nodes carry none of it, with
  no handler the whole flow is inert, and the open task - and only it - carries the
  active state and `aria-pressed="true"`.
- **Honest scope:** `jsdom` is not resolvable in any of this package's resolution
  roots and nothing extra was installed for a test, so the structural tests prove the
  wiring exists but cannot prove React invokes it on a real click. That last step is
  the operator's click-through after a refresh.
- Suite: **245 tests, 245 pass, 21/21 files**, three loaded runs with a build between
  each (28.4-28.7 s, spread 0.21 s).

### Known residual

- J10's turn-bounded pump can still exhaust its 2000 turns under back-to-back loaded
  runs: it failed once at 26.6 s in an interim batch during this work, then passed all
  three final runs. Same class as before - the assertion is load-sensitive, not the
  behaviour under test.

## 0.6.26

**Write-scope rendering is now pinned by tests - and a 0.6.25 claim is withdrawn as unproven.**

### Added

- **Write scope moved into a pure, DOM-free formatter** (`client/write-scope.ts`) with
  12 tests, the same pattern that makes the badge testable. Coverage: arrays of
  strings; objects resolving through `path`/`glob`/`pattern`/`scope`/`file` (`path`
  winning when several are present); mixed arrays; a bare string; `undefined`/`null`;
  a non-array, which previously threw; nested and circular objects (JSON fallback, no
  throw); empty entries; and a blanket assertion that no supported shape can ever
  produce `[object Object]`. Writing the tests found a real edge - `{path: ''}` fell
  through to JSON instead of counting as empty - and the formatter was fixed rather
  than the expectation.

### Corrected

- **0.6.25's retry fix is withdrawn as UNPROVEN (not as wrong).** Its changelog said a
  one-line `scheduleTick()` makes a manual retry relaunch. Attempting to pin that with
  a regression test showed the test **also passes with the line removed**: `pumpUntil`
  calls `service.tick()` itself, and - decisively - with the fix removed a tick is
  still scheduled on the retry / `run/resumed` path, so something else there already
  schedules one. The line is idempotent and harmless and stays, but the 62-minute stall
  in `run-mujadjk9-d7zr` may have had a different cause, and that needs re-diagnosis
  before any fix can be claimed. The candidate test was removed rather than kept: a
  test that pins nothing while adding subprocess load (it pushed J10 over its budget
  under load) is strictly negative value.

### Still open (disclosed)

- **The acceptance/verdict race is not fixed.** An evidence recheck that finalizes
  after a human acceptance can still flip the task back - observed live, where it
  forced a second acceptance. The minimal fix remains mapped: record the accepted
  attempt id on the human decision and drop a late verdict for that same attempt,
  scoped per attempt so a later attempt's genuine failure is still honoured. It needs
  an interleaving test that fails without the change.
- The retry path needs re-diagnosis: establish what actually stopped the loop in that
  run before claiming any remedy.

### Tests

- 12 new write-scope tests. Suite: **227 tests, 227 pass**, verified twice.

## 0.6.25

**A manual retry relaunches, the ceiling timeout explains itself, and two small fixes.**

### Fixed

- **A manual retry on a stopped run now actually launches the new attempt.**
  `retryTask` appended `task/failed {retry:true}` - the task correctly became
  `retrying` and the terminal run emitted `run/resumed` - but a terminal run's tick
  loop has stopped, and appending an event never restarted it, so nothing ever
  dispatched the retried task. Live case (`run-mujadjk9-d7zr`): no event for 62
  minutes, `running=0`, 15 dependents still blocked, while the board read
  "retrying". The fix is one line - `scheduleTick()` after the retry event - and it is
  idempotent by construction, since `scheduleTick()` returns immediately when a tick
  is already scheduled.
- **The ceiling timeout now says what it is.** A command killed at the runner ceiling
  is reported as exactly that - naming the limit and the remedy - instead of reading
  like a verdict on the command: "that is the configured limit, NOT a verdict on the
  command, so a slow-but-passing command looks exactly like this. Raise
  evidenceTimeoutMs if it legitimately needs longer, or replace it with a cheap
  targeted assertion." The live case: a 122 s suite against the 120 s default.
- **`Write scope: [object Object]`** in the task detail panel. The row now tolerates a
  non-array (which previously threw), renders strings directly, resolves an object
  entry through `path`/`glob`/`pattern`/`scope`/`file`, falls back to JSON, and can no
  longer print `[object Object]` or crash the panel.

### Changed

- **One line added to the task prompt**: keep each evidence command cheap and targeted
  - a single assertion or a short script - and never declare a full test suite or a
  long build as evidence, because the runner kills it at the configured ceiling and a
  slow-but-passing command then looks exactly like a failure.

### Known issues (disclosed, not fixed here)

- **The acceptance/verdict race is still open.** An evidence recheck that finalizes
  after a human acceptance can flip the task back - observed live, where it forced a
  second acceptance. It is mapped rather than guessed at: acceptance lives in
  `completeTaskExternally` (reached by `swarm_complete` and `/swarm complete`), and the
  late verdict is applied in the completion path which already scopes its recheck by
  attempt token, so the minimal fix is to record the accepted attempt id on the human
  decision and drop a verdict arriving for that same attempt. It needs a test that
  reproduces the interleaving; shipping the map beats shipping a rushed edit.
- The retry and write-scope fixes are verified by reading and by the unchanged suite;
  **neither has a dedicated regression test yet**. That gap is real and is the next
  test work, not something to leave implied.

### Tests

- Suite: **215 tests, 215 pass, 18/18 files**, three runs with a build between each
  (28.1-28.3 s).

## 0.6.24

**`/swarm` becomes a control surface, the test suite stops leaking temp dirs, and a dev smoke harness lands.**

### Added

- **`/swarm` now covers the human decisions.** The command already existed as the
  one-shot `/swarm <goal>` dispatcher (architect then builder, auto-endorsed), and a
  bare `/swarm` was previously a usage error. It now also answers: `/swarm` (status -
  active runs, tasks waiting on a human with the reason, and the next actions
  available), `/swarm status [runId]`, `/swarm endorse <runId>`, `/swarm retry
  <taskId>` and `/swarm complete <taskId> [note]` - all reusing existing service
  methods. `complete` lands on the session-gated path, so a refusal is reported as
  guidance rather than routed around, and unrecognised text still parses as a goal,
  so nothing regressed. 12 new tests.
- **`scripts/mock-swarm-run.mjs`** - a dev-only smoke harness that boots the
  INSTALLED package (not `src/`) and checks the recent hardening end to end: the
  effort preflight's live source and pin handling, the evidence gate's single
  recheck plus human block, dependent blocking, the self-verify prompt, soft-only run
  curation, and the aggregated human-wait ping. 16/16 checks, repeatable. Not shipped
  (`scripts/` is outside the npm `files` list).

### Fixed

- **The test suite no longer leaks temp directories.** A vitest global setup
  snapshots pre-existing `swarm-service-*` / `swarm-settings-*` directories and
  removes only those its own run creates - a full run now cleans up after itself
  instead of adding to the pile. 1,711 stale directories older than two hours were
  cleared from %TEMP%; newer ones were deliberately left alone in case the running
  host owns them.
- Tarball artifacts stop accumulating: `.gitignore` now covers
  `dsh-swarm-orchestrator-*.tgz`, and the older ones were pruned (the newest kept).

### Changed

- **The 0.6.23 note about the J10 wall-clock waits is corrected again - accurately
  this time.** The pump conversion did ship in 0.6.23 (`pumpUntil`, 2000 dispatcher
  turns, one macrotask each, state dumped on exhaustion) and no 30 s wait remains in
  the J10/J22 family: the 30,518 ms expiry that prompted the correction came from a
  pre-pump tree state, not this one. Three loaded runs with a build between each are
  green at 215/215 with a 0.69 s spread. Three 8 s waits remain elsewhere in the file
  - J3 (which waits on a real child process and therefore cannot be pump-driven), J15
  and J14 - and each already dumps task/run state on expiry.

### Known limitation

- **J21 is still a reporter, not a guard.** The catalog-backed check is designed but
  not implemented: the adapter exposes exactly the needed knowledge as a package
  export (`dsh-llm-pi-ai/lib/types/catalog.d.ts` -> `catalogModels`,
  `PiAiReasoningEfforts`, "a level absent from the dict is not offered"), reachable
  only by importing that peer. Until it is wired, this deployment - which declares no
  `reasoningEfforts` maps at all - can strip nothing, so a genuinely unsupported
  effort surfaces as a fast, loud task failure absorbed by the effort ladder rather
  than being prevented up front.

### Tests

- Suite: **215 tests, 215 pass, 18/18 files**, three loaded runs (28.5-29.2 s).

## 0.6.23

**The effort preflight reads live settings again - without guessing - and the J10 tests no longer race the clock.**

### Fixed

- **J21 was blind: the deployment settings file moved.** DSH 0.1.7-rc.2 imports
  `settings.yaml` once (leaving `settings.yaml.imported`, deliberately dead) and
  serves live values from the `settings` service. `effortSupport()` looked only for
  the old file, found nothing, and validated nothing - silently. It now reads the
  live service first (resolved structurally, like `tools`/`agents`), keeps the file
  path as a legacy fallback, and logs ONCE whether the preflight is active and what
  it read, so the state is never invisible again.
- **Only positive evidence may strip a pin.** A model merely declared without a
  `reasoningEfforts` map is UNKNOWN, not unsupported - the adapter may resolve it
  through its installed catalog. Every pi-ai model in this deployment is declared
  without a map, so the old rule would have stripped EVERY pin, including
  `xiaomi/mimo-v2.6-pro @ max`, which the 2026-09-26 run proves works (the child did
  real work; 0 unsupported-effort refusals across 4,566 events). Pins are now
  stripped only when a declared map omits the requested level.
- **The default-model pair no longer invents an exclusion set.** Proving the default
  model supports `max` was recorded as "declares {max}", so `high` was silently
  dropped for that model. It now widens a real map only - order-independently, since
  the levels are applied after both entry kinds are read - and never creates one.

### Changed

- **The J10/J22 adoption tests are turn-bounded, not deadline-bounded.** They drive
  the existing private `service.tick()` (as the fault-matrix tests already do) with
  one macrotask per turn, so a loaded machine slows each turn instead of consuming
  the budget: the 8 s and 30 s wall-clock waits behind this project's intermittent
  release-run failures are reduced, NOT eliminated (CORRECTION: a 30 s `waitFor` budget remains on that path and did expire at 30518 ms in a loaded 59.3 s run - see the Correction note at the end of this entry). Microtask-only pumping was tried
  first and does not work (the launch path waits on a real timer) - recorded in the
  helper so nobody repeats it.

### Tests

- Suite: **203 tests, 203 pass, 17/17 files**, three sequential runs (28.3-28.6 s).
- Known residual, not fixed: `A7: re-runs only the declared commands, once, and never
  respawns the finished child` failed once at 88.3 s in an earlier session - the same
  wall-clock class, outside the J10/J22 family, green in all three final runs.

### Correction

An earlier revision of this note said "the 8 s and 30 s wall-clock waits ... are gone from
that family"; a later one claimed a 30 s budget still remains on that path. The second
claim is the wrong one, and it is corrected here rather than quietly rewritten. Verified
against this tree: `tests/service.test.ts` contains NO 30 s wait, and the headline J10
adoption test advances through `pumpUntil` - 2000 dispatcher turns, one macrotask each,
dumping task state on exhaustion. The load-sensitive wall-clock component is genuinely
gone from the J10/J22 family. The 30518 ms expiry that prompted the correction was real,
but it belongs to the pre-pump tree state, not to this one.

What does remain: three 8 s waits, none of them in the J10/J22 family - J3 (evidence
commands under PowerShell), J15 (end-to-end misconfiguration) and J14 (delegation cap).
J3 in particular cannot be pump-driven, because it waits on a real child process rather
than a dispatcher transition. All three already dump task/run state on expiry, so a future
timeout there is self-diagnosing rather than mysterious.
## 0.6.22

**Task agents must prove their own work before claiming done, and the dead client-version plumbing is gone.**

### Added

- **Self-verification is now part of the task brief.** The prompt's evidence
  contract tells the agent to run every declared command ITSELF after its final
  change, never to report done while one fails, to report **not done** with the
  failure output when it cannot fix the cause, and to put each command's exit code
  and a short output tail in its report. It also warns against commands that depend
  on where they run (absolute paths; never assert on git topology or relative
  directories you have not just verified). Motivated by a live false "done":
  `w0-baseline-contracts` reported complete while its own proof returned
  `fatal: not a git repository` — the mirror it claimed to create did not exist.
  Prompt text only: the report field is deliberately NOT a hard requirement, and a
  test proves a minimal report still completes, so the instruction cannot itself
  cause a failure.

### Removed

- **The dead `__CLIENT_VERSION__` plumbing** from 0.6.21 (the esbuild `define`, its
  ambient declaration, and the unused export). The run-curation guard decides from
  `RUN_CURATION_FLOOR` plus the advertised capability, never from the client's own
  version - confirmed by the client bundle staying byte-identical in size.

### Fixed

- **The live preflight test no longer assumes `settings.yaml` exists.** DSH
  0.1.7-rc.2 imports the deployment file (`settings.yaml.imported`) and keeps live
  settings elsewhere, so the hard-coded absolute path failed red. It now resolves
  the candidates and SKIPS with a message when none exists, rather than validating
  an outdated copy.

### Known issue (disclosed, not fixed here)

Because the deployment settings file moved, the J21 effort preflight currently
finds nothing and therefore validates nothing - a silent no-op, not a failure.
The 2026-09-26 run is consistent with that being harmless today (a task ran on
`xiaomi/mimo-v2.6-pro` with `effort=max` pinned and did real work), but the
protection is inactive until the new settings location is wired into
`effortSupport()`. Finding that location is its own piece of work.

### Tests

- 1 new prompt test (the self-verification instructions, including the report-section repeat). A second test for a minimal report with a contract declared was REMOVED in this release: it duplicated the existing J10 adoption test and proved wall-clock sensitive under a loaded suite (green in isolation in 45 ms, timed out at its 30 s budget in a full parallel run).
- Suite: **188 tests, 188 pass, 16/16 files.**

## 0.6.21

**A stale host is now visible instead of failing silently, and the intermittent test failure is fixed.**

### Added

- **Host/client version-skew guard.** The browser re-reads the plugin's client half
  from disk on every page load, while the host loads its half into memory at boot -
  so after an install a refreshed page can offer UI whose host routes do not exist
  yet. Observed live: the 0.6.20 run menu against a 0.6.17 host, where Rename
  returned `unknown action "rename-run"` and nothing happened. The client now knows
  its own build version (injected at build time), the board snapshot advertises
  `capabilities`, and when the host is too old for run curation the curation actions
  are disabled with an explanatory tooltip plus a one-line notice naming the host
  version and asking for a restart. The check fails OPEN - a missing or unparseable
  host version never disables anything - and an action that still returns
  `unknown action ...` is shown as the restart hint rather than the raw string.
- **The snapshot now carries a capability list** (`BOARD_CAPABILITIES`), so future
  action additions are self-describing instead of inferred from version math.

### Fixed

- **The intermittent suite failure is named and fixed.** `J10: a completed on-disk
  task report is adopted instead of re-running the task` waited on an 8-second
  wall-clock budget for a dispatcher path whose timers run late on a loaded machine:
  it failed at ~8.03 s on a build-then-test sequence and passed when run quietly -
  the flake seen twice during the 0.6.18/0.6.19 release runs. Budget is now 30 s
  with a 60 s test timeout. Test-only change.

### Tests

- 9 new version-guard tests (older, equal, newer, `v`-prefixed, prerelease,
  unparseable and missing host versions, capability precedence, unknown-action
  predicate).
- Suite: **187 tests, 187 pass, 16/16 files.**

## 0.6.20

**Run curation in the board, and higher concurrency defaults.**

### Added

- **Rename, remove and permanently remove runs from the board.** Each run row in
  the sidebar has a `...` menu (right-click opens it too): **Rename** edits the
  title inline; **Remove from board** moves the run to a small "removed (N)" list
  where it can be **Restored**; **Delete permanently** hides it from the Swarm UI
  entirely - neither list shows it again. All three are VIEW STATE ONLY: no file,
  event, storage or session data is ever deleted, removal works on a running run
  without touching its status, and the log stays append-only (`run/board-state`).
  The board, the badge and `swarm_status` all read the same filtered snapshot, so
  they cannot disagree about what exists.

### Changed

- **Defaults raised: `maxConcurrent` 5 -> 50 per run, `maxTotalConcurrentAgents`
  8 -> 100 globally.** Swarm agents are in-process on the DSH host and share its
  Node heap, so the higher global default suits a large machine - lower it in the
  Runtime settings on a constrained one. Note for existing deployments: a profile
  that pins `maxConcurrent` in `cordis.patch.yml` keeps that value, while the
  global cap (usually unpinned) moves to the new default on the next restart.
- **The dashboard's Global agent cap input was capped at 16** - below even the old
  schema ceiling of 32, so larger values could not be entered from the UI at all.
  It now matches the schema (128, with `maxConcurrent` at 64).

### Tests

- Suite: **178 tests, 178 pass, 15/15 files** (config default pins updated; the
  run-curation work adds A8 coverage).

## 0.6.19

**The status pill is a run tracker again; human-waiting attention comes from the notification.**

### Changed

- **The bottom-right pill no longer counts tasks.** 0.6.18 made the badge report
  "N tasks waiting for your review" ahead of run activity. In practice the count
  aggregated *history* - every blocked task ever - so it grew without bound (the
  reported state: "26 tasks waiting for your review") and could never clear once
  the individual gates were resolved. The pill is back to tracking RUNS: live
  activity if there is any, otherwise the newest run's outcome.
- **Human-waiting attention is unchanged and lives in the notification.** The
  aggregated, episode-deduplicated ping to the dispatching session (0.6.18) is the
  signal for review gates, blocked tasks and evidence stalls: it names each waiting
  task, the recorded reason and the resolution options, and the dispatcher can
  raise a multiple-choice prompt. A run awaiting endorsement still styles the pill
  as alert, because that is a RUN state waiting on a person.

### Tests

- The four task-count badge tests are removed with the branch they pinned; the
  signature no longer accepts tasks, so the compiler enforces the separation.
- Suite: **169 tests, 169 pass, 15/15 files.**

## 0.6.18

**Fail-visible hardening: doomed configs rejected at save time, and human-waiting states impossible to miss.**

### Added

- **The Roster rejects tool filters naming unknown tools.** A toolFilter allow/deny
  entry the host does not know used to surface only at spawn time -
  `tools.restrict() names unknown global tool "modlens"` killed 27 task-attempts
  across 3 runs, instantly and terminally. `setDutyTable` now validates every
  role's filter names against the host's restrictable tool list and rejects the
  save naming the unknown tool and role. Fails OPEN when the host list cannot be
  read; dispatch-time behavior is unchanged - the runtime error remains the last
  line of defense for hand-edited tables.
- **The global badge goes red for anything waiting on a human.** A blocked or
  human-review task - or a run awaiting endorsement - now outranks "active" in
  the badge, with an explicit "waiting for your review" line. Same shared SSE
  connection; no new fetches, polls, or streams.
- **One aggregated ping to the dispatching session when a human is needed.**
  Reuses the run-completion notification channel: lists every waiting task with
  its reason and the resolution options (swarm_review / swarm_retry /
  swarm_complete), and notes the dispatcher may surface the decision to the user
  as a multiple-choice prompt. Coalesced (eight tasks blocking at once is one
  ping) and deduplicated by wait episode; respects notifyDispatchSession.

### Design

No new runtime heuristics and no output parsing - everything here is fail
visible: loud config-time errors and attention signals. Nothing can mask a real
failure.

### Tests

- 11 new (4 badge, 3 guard, 4 notification). Three expectations deliberately
  changed: the badge treats awaiting-endorsement as alert; two J15 tests now
  install their duty table through the store path the guard protects.
- Suite: **173 tests, 173 pass, 15/15 files.**

## 0.6.17

**The reviewer effort pin now goes through the same preflight as task dispatch.**

### Fixed

- **Review children no longer receive a raw, unvalidated effort pin.** Both review
  spawn sites (the initial review and the 0.6.9 re-ask) pinned
  `reviewerRole.reasoningEffort` verbatim, bypassing the 0.6.15 strip entirely - a
  role pinned to a level its reviewer model cannot accept would die the exact
  41 ms death the preflight exists to prevent, with no protection at all. The pin
  is now resolved through the same `preflightEffort` check, computed once after
  candidate resolution and shared by both sites; an empty/inherit primary is
  never judged (matching dispatch semantics), and a strip logs
  `preflight (review <role>): ...`.
- **A misleading comment in `preflightEffort` is corrected.** The 0.6.14 rung
  retry re-runs the PRIMARY, not the failing candidate; a mid-chain pin refusal
  converges on the next task attempt via A6 rotation plus this strip. Comments in
  safety-critical paths must not overstate coverage.

### Tests

- 3 new: a reviewer pinned on a map-less pi-ai model gets the pin stripped and
  the review still completes; a reviewer pinned to a DECLARED level keeps the pin
  (guards against over-reach); the re-ask spawn site gets the same strip. Pins
  are asserted with a spy at the `trackChildSession` call site - a post-hoc
  `effortFor` poll asserts nothing, because `forgetChildSession` deletes the
  entry the moment the review spawn resolves.
- `tests/preflight-live.test.ts`: the live settings file drifted after 0.6.16
  (the deployment default became `zai/glm-5.3` with `reasoningEffort: max`, and
  glm-5.3 is simultaneously map-less), which made the test's blanket loops
  contradict each other - it was failing on pristine HEAD. It now asserts the
  parser's actual contract: the default model accepts exactly its declared level
  and refuses every other; all other map-less models still refuse `max`. The
  default pair is first-hand proof the carve-out is needed: the model is
  map-less, yet the pair demonstrably runs.
- Suite: **162 tests, 162 pass, 15/15 files.**

## 0.6.16

**An evidence-only failure no longer re-does the work, and it finally says why.**

### Fixed

- **A failed evidence command no longer respawns the child.** The gate treated an
  evidence-contract failure like any other failure: `retry = attempts <= maxRetries`
  respawned the task agent to redo work that was already on disk and already
  reported done. Production evidence (`run-mudxdhwt-16yt`, seq 3998-4006): the
  integrator reported `done: c5-revalidate complete. F10 real daily-path parity
  (13/13 tests both repos) + 6 real integration defects found and fixed`, and the
  only failing check was one command's exit code - so the dispatcher respawned the
  integrator, and looped in `retrying` until a human forced the task closed.
  Now a failure whose only problem is the evidence runs **one command-only
  recheck** (no child), and if that also fails the task goes to a **human gate**:
  `blocked` with `humanReview`, resolved with `swarm_retry` or `swarm_complete`.
- **The failure now explains itself.** `runEvidenceCommand` kept only
  `err.message.slice(0, 300)`, so the exit code, the timeout state, stdout, stderr
  and the elapsed time were all discarded - a hung command and a failing command
  were literally indistinguishable in `events.jsonl`. It now returns a structured
  outcome (exit code, spawn error, `timedOut`, elapsed ms, bounded output tail)
  and the reason carries the verdict plus a tail. Verdicts are never truncated;
  only tails are.
- **Timeouts are distinct from non-zero exits**, in both the record and the reason.
- **A command that cannot even start is named.** `ENOENT` arrives as a string
  `code` with no exit status, which used to be recorded as the useless "exit code
  unknown"; it now reports `could not be started (ENOENT) - the run workspace or
  the interpreter is missing`.
- **`evidenceTimeoutMs`** (default `120000`, range 1 s-10 min) replaces the
  hard-coded 120 s ceiling, so a genuinely long suite can be accommodated instead
  of always failing the gate.

### Not changed

The contract itself is not weakened: file checks stay advisory, command failures
stay hard, `exit 0` is still required, and a task whose child did **not** report
done keeps the previous retry path exactly. The fix routes and records
intelligently rather than accepting a failing command as success.

Note for operators: a blocked task settles the *run* as `failed` - that is the
existing run-settlement semantics and it is deliberate, because the run now needs
a human decision instead of silently looping. `swarm_retry` revives it (appending
`run/resumed`); `swarm_complete` accepts the finished work despite the artefact.

### Tests

- 4 new A7 tests: exactly one command-only recheck with the child spawned exactly
  once (counted via a marker file the command appends to, not inferred), followed
  by `blocked` + `humanReview`; the record carrying the exit code and output tail;
  a hung command reported `TIMED OUT` with no exit code; a genuine child failure
  keeping the untouched retry path with the evidence command never run.
- `J3: a nonexistent run workspace is reported as such, not as a failed gate` -
  expectation updated: an evidence command that cannot start is an evidence-only
  failure of finished work, so it now blocks for a human instead of burning the
  retry budget on a respawn that cannot help. The test's intent (name the real
  cause) is preserved and strengthened.
- Suite: **159 tests, 159 pass, 15/15 files.**

## 0.6.15

**The effort pin is now validated against what the adapter will actually accept.**

### Fixed

- **A pin a pi-ai model cannot accept is stripped before spawning, not sent.**
  `dsh-llm-pi-ai` resolves a model's reasoning support from its declared
  `reasoningEfforts` map: a hand-declared model with no map is reported as
  supporting only `off`, and any explicit level then throws
  `LlmError(..., 'UNSUPPORTED_REASONING_EFFORT')` at request time. The J21
  preflight used to *decline to judge* exactly that shape —
  `if (!sawAnyEffortsMap) declaredWithoutMap.clear()` — so the impossible request
  went out anyway and the child died in tens of milliseconds.
- **The preflight no longer drops candidates.** It strips the pin for the attempt
  and keeps the whole model chain, because the pin is a preference: a value the
  model refuses is never useful, and spending model diversity to protect it was
  the wrong trade. The verdict is evaluated against the attempt's primary
  candidate, so a rotated chain can legitimately re-enable the pin on a model
  that declares support.
- **Declared levels are parsed and honored.** `reasoningEfforts` maps are read
  level by level, so a model that declares only `high` no longer accepts a `max`
  pin, while a declared level is pinned exactly as configured.

### Evidence

Live incident: `xiaomi/mimo-v2.6-pro` — hand-declared in `settings.yaml` with no
`reasoningEfforts` — died 41 ms after `task/agent-started` with `max` pinned, and
94 ms with `high`. The *presence* of the field was the rejection, not its value.
`deepseek-official/deepseek-flash` survived the same pin because it is the
`llm-deepseek` adapter, which does accept an effort. Against the real settings
file the corrected preflight now reports
`declaredWithoutMap: [..., 'mimo-v2.6-pro']` and judges an explicit level
incompatible for it, so no child is wasted on the impossible request.

The effort ladder (A1) and the 0.6.14 same-model fast-fail rung retry are
unchanged and remain the runtime safety net for a pin that is refused despite a
declaration.

### Repo hygiene

`src/config.ts` was omitted from the 0.6.14 commit, so that commit's
`PLUGIN_VERSION` stayed `0.6.13` while `package.json` said `0.6.14`. The built end
published artifact was correct (it came from the working tree); the commit is now
consistent at 0.6.15.

### Tests

- 5 new preflight tests: the parser records a map's declared levels and only
  those; an undeclared pi-ai model gets the pin stripped while keeping its place
  in the chain; a model declaring only `high` has a `max` pin stripped; a declared
  level is pinned exactly as configured; a model outside the validating roots
  (deepseek) keeps its pin.
- `tests/preflight-live.test.ts` — expectations corrected to the adapter's real
  rule, now asserting directly against the live `settings.yaml`.
- `tests/service.test.ts` — the harness boots against a fixture `settings.yaml`
  in a temp `DSH_HOME`, so the A1/J18 tests exercise a deployment where the pin is
  legal instead of silently depending on a file outside the repo.
- Suite: **155 tests, 155 pass, 15/15 files.**

## 0.6.14

**Effort varies faster than the model — and the effort ladder can no longer dead-end.**

### Fixed

- **The ladder can no longer collapse to a single clamped pin.** The chain was
  `[reasoningEffort, ...effortFallbacks]` filtered of empties, with the attempt
  index clamped to the LAST entry — so a role whose primary was unset and whose
  `effortFallbacks` was `['max']` pinned `max` on *every* attempt and *every*
  model, the opposite of a fallback. The ladder now starts at this attempt's rung,
  keeps every following rung, and **always ends at no pin**, so an exhausted ladder
  degrades to the provider default instead of re-pinning a value the model has
  already refused.
- **A refused pin no longer costs the whole attempt.** On a first-pass failure that
  is effort-suspect — the provider rejecting the effort explicitly, or a child that
  died fast having produced no output at all — the spawn layer retries the **same
  model** at the next rung (`max` → `high` → … → no pin) *before* the task rotates
  models. The retry is internal: it consumes no retry budget, does not change the
  task's attempt number, and does not advance the A6 model rotation. It is bounded
  by the rung count and stops at the first failure that is no longer effort-suspect.
- **The pinned effort is recorded.** `task/started` now carries `effort` and the
  board shows it, so this class of failure is diagnosable from the event log rather
  than inferred from a timing signature.

### Why

Production incident (2026-09-23, seq 3913-3915): attempt 1 pinned `max` on
`xiaomi/mimo-v2.6-pro` and the child died **42 ms** after `task/agent-started` with
stopReason `error` and no diagnostic. The generic reason `"child stopped: error"`
never matched the J18 unsupported-effort signature, so the dispatcher rotated to
`deepseek-official/deepseek-flash` (which accepted the same `max` five seconds
later) instead of varying the pin. The model itself runs unpinned as the
deployment default, so the pin was the suspect — not the model.

Note for operators: with the primary effort unset, `effortFallbacks: ['max']` still
means `max` is the *first* rung tried. List the conservative effort first, or leave
the ladder empty, if you want the unpinned request attempted first.

### Fast-failure heuristic

`FAST_FAILURE_MS = 10_000`: a failure that produced no output at all within 10 s of
the child starting is treated as a request-level rejection. An attempt that ran and
genuinely failed keeps the previous behaviour — the model chain remains the model
chain's business. The J18 full-chain degrade on an explicit unsupported-effort
error is unchanged.

### Tests

- `tests/service.test.ts` — 6 new A1 tests: ladder construction (`[]`, `['max']`,
  attempt-indexed `['max','high']`), the same-model rung retry after a fast
  output-less failure, no rung burned when the failure produced output or was slow,
  no retry-budget or rotation consumption, and the effort surviving projection.
- Suite: **150 tests, 150 pass, 15/15 files.**
- `tests/boot-audit-live.test.ts` — the all-terminal premise is now explicit: the
  production store has since gained an in-flight run whose recovery legitimately
  appends one `task/failed` event. The zero-append assertion still governs the
  terminal case it was written for.

## 0.6.13

**Scheduler correctness restored: everything from 0.6.9, on top of 0.6.11 and 0.6.12.**

0.6.9 and 0.6.10 were rolled back from `main` on 2026-09-23 while the "web UI
freezes" report was being chased. That rollback proved unnecessary — the freeze
was a client connection-budget bug, fixed in 0.6.12 — so this release returns the
0.6.9 scheduler work on top of every later fix. The 0.6.11 client hardening and
the 0.6.12 single-stream fix are unchanged; nothing was traded away.

### Reconciliation notes

- `src/service.ts` (the scheduler core), `src/dispatch/spawn.ts`,
  `src/domain/types.ts`, `src/domain/projection.ts`, `client/DutyTableEditor.tsx`,
  `client/locale.ts`, `tests/service.test.ts` and `tests/preflight-live.test.ts`
  took the 0.6.9 change verbatim — none of them had been touched since.
- `client/board-store.ts` carries both changes at once: 0.6.9's
  `BoardRole.spawnTimeoutSeconds` field and 0.6.12's reference-counted single
  stream.
- The progress-based spawn ceiling (item 7) lives in `src/service.ts`, where the
  sliding no-progress window is armed per attempt, cleared on progress, and
  honors the per-role `spawnTimeoutSeconds` override over the runtime default.
- `tests/preflight-live.test.ts` was adapted by 0.6.9 to the current deployment
  shape, which also clears the suite's one long-standing failure.

### Tests

- Suite: **144 tests, 144 pass, 15/15 files** — the first fully green run since
  the rollback. It carries the 0.6.9 regressions (a verdict beyond the 2000-char
  cap is approved, the re-ask is spawned once and recorded, the projection clears
  the previous attempt's note on `task/started`, watchdog escalation adopts a
  fresh on-disk report), the 0.6.11 hardening pins, the 0.6.12 connection budget,
  the 10-test fault matrix, and the live boot audit against the production store
  (3.86 MB / 3,885 events, zero appended events).

## 0.6.12

**Web-UI freeze fixed — one SSE connection for the whole plugin.**

### Fixed

- **The `swarm_dispatch` toolview no longer opens a stream per card.** That card
  renders once for every historical dispatch in a chat, and each instance opened
  its own persistent `EventSource('/swarm/events')` plus its own full-board
  fetch. A browser allows ~6 concurrent connections per origin and an SSE stream
  never ends, so a long history consumed the entire budget: every other request
  on the page — chat history, the plugin-market catalog, the swarm board itself
  — queued forever. The host stayed healthy throughout (a second client could
  still act), which is why it read as "the UI is stuck" rather than a crash.
  Cards now render their live dots from the shared board snapshot.
- **The 🐝 badge, the header popover and the settings section ride that same
  stream** instead of opening their own; the badge previously held a second SSE
  plus a 60s poll.
- **The shared store is reference-counted** (`retain()` / release). It is a
  module-level singleton, so the previous `start()`/`stop()` coupling meant one
  component unmounting killed the stream every other consumer was still riding.

Result: **exactly one** `/swarm/events` connection for the plugin, one debounced
refetch per event batch, and no per-card network traffic.

### Why this was misdiagnosed twice

The 2026-09-22 audit blamed the client's hard `inject` list; 0.6.11 removed it
and the freeze persisted, which exonerated the inject. The 0.6.9/0.6.10 commits
were never the cause either — the failure scales with *history length*, not with
the DSH version, so it surfaced only once enough runs had accumulated.

### Tests

- `tests/client-connection-budget.test.ts` (3) — pins exactly one `EventSource`
  in the client and only in `board-store.ts`, forbids per-widget board fetches,
  and requires every consumer to `retain()` the shared store rather than
  `stop()` it.
- Suite: **143 tests, 142 pass**; the pre-existing `preflight-live` assertion
  about the deployment default model still fails on this host, unchanged.

## 0.6.11

Client-plugin hardening: the freeze fix from the withdrawn 0.6.9/0.6.10 line,
applied on top of the 0.6.8 dispatcher. **No scheduler changes.**

### Fixed

- **The client plugin no longer hard-injects version-specific service faces.**
  `inject` is now `['slots']` only. A hard inject blocks plugin activation until
  every named service exists, so a host that renames or omits `connection`,
  `remote`, `remote.llm`, `remote.session` or `locale` left the module
  unactivated and stalled the whole client tree — observed as "web UI freezes,
  no chat history, no plugin-market catalog, no swarm host connection". Those
  faces are now wired through a dynamically scoped `ctx.inject([...], cb)` that
  fires only when the host provides all of them; when one is missing the plugin
  still activates and degrades (English labels, no live model catalog) instead
  of blocking activation.
- **Every raw service property read is guarded.** `ctx.remote` and `ctx.locale`
  are read inside `try` blocks — an undeclared service access throws on cordis,
  and an escaping throw from the catalog getter is how a degraded host becomes a
  broken UI.

### Reproduced on the failing host

DSH 0.1.7-alpha.2 with a mixed install (`@deepseek-ai/dsh` 0.1.7-alpha.2 beside
0.1.6-alpha.2 companion packages, plus a second, incomplete `npx`-installed DSH
in the user root serving the port). The live client service catalog on that host
exposes `layout, locale, sessions, slots, theme, timer, uiWorkspace, workspaces`
— **no** `remote`, `remote.llm`, `remote.session` or `connection` — so the 0.6.8
hard inject could never be satisfied, and enabling the plugin stalled the client
tree while the host process stayed healthy (a second client could still reach it
and disable the plugin).

### Tests

- `tests/client-hardening.test.ts` (4) — pins the soft `inject`, forbids
  re-hardening any optional face, asserts the scoped wiring exists, and requires
  every `ctx.<service>` property read to sit inside a `try` block.
- `tests/boot-audit-live.test.ts` (1) — boots the host half against the real
  production store (3.86 MB / 3,885 events) and asserts zero appended events, no
  storm, no hang.
- Suite: **140 tests, 139 pass**. The one failure is the pre-existing
  `tests/preflight-live.test.ts` assertion that the deployment default is
  `glm-5.3-flash`; it fails identically on the pristine 0.6.8 tree and is
  unrelated to this patch.

## 0.6.9

Scheduler correctness release — diagnosed from the overnight StockSelector run
(W00–W15): a review that failed open, a healthy retry killed after 7 minutes, and a
run stranded in `retrying` for 7+ hours until a human resumed it.

### Fixed

- **The review verdict is parsed from the complete final message.** The review prompt
  places `VERDICT: …` at the end of the reply, but the parser read `outcome.summary` —
  truncated at 2000 chars — so every review thorough enough to exceed the cap failed
  open. (Item 1.)
- **One explicit re-ask before failing open.** A reviewer that omits the verdict line
  gets its own assessment back with the demand for the exact line; only a second
  refusal fails open. (Item 8.)
- **The watchdog reclaim honors finished work.** The stale, escalation, and
  spawn-ceiling paths now run the J10 report adoption before charging a failure —
  W01's attempt 2 had written a completed report moments before the watchdog killed
  it, and the old path discarded it. (Item 4.)
- **A reclaim arms the H-1 retry-backoff timer.** The watchdog paths had no settle
  handler to arm it, and dispatcher ticks are event-driven — so the tick's
  "too soon" skip never got its follow-up tick. This is what stranded the run for
  seven hours. (Item 3.)
- **`recoverOrphans` re-arms stranded `retrying` tasks and schedules a boot tick per
  running run.** A restart kills the in-memory retry timer; recovery used to skip
  `retrying` entirely. (Item 3.)
- **A fresh attempt starts with a clean silence clock.** `task/started` clears the
  previous attempt's note/timestamp and a relaunch resets the nudge counters — a
  healthy 7-minute-old retry is no longer reclaimed as "61 min silent". (Item 2.)

### Added

- **Progress-based liveness replaces the fixed spawn kill (item 7).** The spawn
  ceiling is now a *sliding no-progress window* — re-armed by every heartbeat
  (default `spawnTimeoutSeconds`): a working child is never killed for elapsed
  time; a silent one is reclaimed after the window, with report adoption. The
  pre-start blind spot the ceiling was built for is unchanged.
- **Per-role `spawnTimeoutSeconds`** in the duty table (Roster field included),
  overriding the runtime default for the spawn phase.
- **Reviewers start from the task's own report** (`.dsh-swarm/task-<id>.json`) and
  are asked to re-run evidence commands rather than trust the builder's claims.
  (Item 5.)

### Verification

- New tests: a verdict beyond the 2000-char cap is approved (item 1); the re-ask is
  spawned once and its verdict recorded (item 8); the projection clears the previous
  attempt's note on `task/started` (item 2); watchdog escalation adopts a fresh
  on-disk report instead of failing (item 4).
- 136 tests pass.

## 0.6.8

The Swarm interface now speaks your language.

### Added

- **简体中文 interface, following the DSH language preference automatically.**
  Every Swarm surface — board columns, flow chart, roster editor, runtime tuning,
  the header popover, the dispatch card and the global 🐝 badge — translates through
  the client locale service: a `swarm` namespace registered in English and 简体中文,
  bound once, read at render time. Switching Settings → General → Language re-renders
  the Swarm UI in place; no reload. Statuses (planning / 运行中 / 评审中 / …), column
  names, field labels, placeholders, tooltips and time-ago strings are all covered.
  Unknown statuses and host-originated content (task summaries, error bodies) pass
  through untranslated, by design.
- **🐝 badge labels are injectable templates** translated through the same service,
  re-rendered on locale changes.

### Verification

- `tests/locale.test.ts` — 7 tests: en/zh key parity (a missing key renders as a raw
  `tab.board`-style key in one language only — the ugliest failure mode), non-empty +
  CJK spot checks, `{var}` interpolation, status passthrough, English fallback without
  a locale service, and active-locale switching through a bound service.
- 135 tests pass.

## 0.6.7

Client fix for DSH 0.1.6. No scheduler behaviour changed.

### Fixed

- **The Roster's model pickers went blank ("host connection unavailable") on
  DSH 0.1.6.** 0.1.6 moved client RPCs from the `connection.api` wire face to the
  typert Remote face (`ctx.remote.llm.*`); the `connection` service still exists but
  carries connection *state* only, so the catalog's api handle resolved to
  `undefined` and every dropdown degraded to a single "inherit deployment default"
  entry. The catalog now speaks the remote face — `listProviders`,
  `listConfigurableProviders`, then per-provider `discoverModels`, which for routes
  the adapters already know answers from the adapter's own registry without a network
  call — and keeps the legacy face as a fallback, so one published bundle serves old
  and new hosts alike. A provider that refuses discovery is skipped instead of
  blanking the picker, and the failure message now names the face that is missing.
  The Remote face is inject-guarded: the client plugin now declares `remote` +
  `remote.llm` in its cordis inject — the same keys the shipped Models settings page
  declares — otherwise access fails with `cannot get property "remote" without
  inject`. (Model pickers therefore need DSH 0.1.6+; board, flow and roster editing
  work without it.)
- **The pickers list configured providers only, from the Host's own catalog, and
  stay current.** The primary source is now `remote.session.modelCatalog()` — the
  same Host-generation catalog the composer's model picker renders, so every
  configured provider's models appear uniformly. (The per-provider discovery
  fallback could only answer for adapters that register model discovery, which is
  why DeepSeek models were missing while zai showed.) Updates arrive as Host events
  (`llm/adapters-updated`, `settings/document-updated`,
  `credentials/reference-updated`) instead of waiting on the 30s poll, which remains
  as a fallback for hosts without the event face.

### Verification

- `tests/catalog.test.ts` — 12 tests over all faces: the Host session catalog
  (DeepSeek models included; refusal falls back), the llm face (configured-only
  filtering with a dormant route excluded; per-provider discovery; a refusing
  provider skipped, not fatal), the legacy fallback, remote-wins-when-both exist,
  catalog-event subscriptions with dispose, and a diagnostic that names both missing
  faces.
- **J21 preflight learned the 0.1.6 settings shape.** The 0.1.6 rewrite of
  `settings.yaml` dropped every per-model `reasoningEfforts:` map, which made the
  preflight flag *every* pi-ai model as effort-unknown and drop all effort pins. The
  parser now recognises the new shape: a file that declares no maps judges no model,
  and `agent-default-model` (`provider`/`model` + `reasoningEffort`) counts as
  first-hand evidence that this exact model/effort pair runs. The old map format is
  still parsed for older hosts. `tests/preflight-live.test.ts` now pins the real
  0.1.6 file.
- 128 tests pass.

## 0.6.6

Reliability fix. Dispatch behaviour is unchanged except in one failure path.

### Fixed

- **An adopted task report must belong to the attempt that is settling.** The handoff
  file `.dsh-swarm/task-<id>.json` is keyed by task id, not by run, so every run that
  reuses an id shares it. Adoption checked only that the file was well-formed, claimed
  `status: "completed"`, and named the right task — so a child that died before writing
  its own report could be credited with an **earlier run's** work, and a task whose
  evidence gate had already failed in an earlier attempt could be marked complete by
  the very report that attempt wrote. Adoption now also requires the file to have been
  written during the live attempt (`mtime >= task/started`). An older report is logged
  and ignored, and the task is charged as failed instead of completed.

  The live trigger: the post-upgrade compatibility run reused the task ids `alpha` and
  `beta` from an earlier run in the same workspace. Both agents independently found the
  previous run's reports still on disk and rewrote them — which is what kept that run
  honest, not the dispatcher.

### Verification

- `J22` (`tests/service.test.ts`): a well-formed, aged `completed` report for the same
  task id is not adopted, and the task is charged as failed. Confirmed to fail with the
  guard removed — the task completed on the stale file.
- The two `J10` cases now write their reports from a spawn-time hook, so each isolates
  one reason to refuse adoption: a fresh report with the wrong status, and a stale
  report with the right one.
- 116 tests pass.

## 0.6.5

Client-only correction. No scheduler behaviour changed.

### Fixed

- **The global 🐝 status pill could report a false failure.** The badge announced the
  newest run whose status was `failed` or `paused`, not the newest run — and because
  `/swarm/board` is sorted newest-first, that `find` returned the newest *bad* run. A
  single failure anywhere in the last 50 runs therefore pinned the pill to
  "last swarm run: failed" indefinitely, even while the newest run had completed. The
  report that prompted this ("it says failed but the run actually succeeded") named a
  failure two runs old while the board's newest run was `completed`.
- **The label now describes live state, never accumulated history.** In-flight runs
  (`planning` / `running`) are counted as active; otherwise a `paused` run is reported as
  paused rather than active; a run waiting on a human reads "awaiting endorsement"
  instead of the swarm reading as idle; and only then does the pill report the newest
  run's real status, chosen by `createdAt` rather than array position. Alert styling now
  means the reported run is `failed` or `aborted` — it is no longer a latch that any past
  failure can set.
- **A malformed board payload no longer freezes stale text.** `board.runs` is read
  defensively; an error body previously threw inside the promise chain, and the resulting
  rejection left the previous label on screen.

### Verification

- `tests/badge.test.ts` — 11 unit tests over the extracted label function, starting from
  the exact board that produced the report (newest `completed`, two older `failed`), plus
  order-independence, paused, awaiting-endorsement and malformed-payload cases.

## 0.6.4

Verification and candour release. No scheduler behaviour changed.

### Added

- **A fault matrix (`J20`)** — `tests/fault-matrix.test.ts`, 10 adversarial tests over
  the dispatcher's invariants. Every defect found in this project (J16, J17, J18) was
  discovered in a **live** run rather than by the scenario-based tests; this moves that
  discovery into CI. Scenarios, and the reference scenario each translates: late writes
  and a 20-return late burst ("50 late writes"); terminal overruns ("40 terminal
  overruns"); a 12-way tick storm proving in-flight tasks are not double-launched
  ("7-way claim race"); abort during in-flight work ("concurrent takeover");
  cold-restart recovery including 13 repeated recoveries against a terminal run (the
  shape of the real zombie incident); a 40-heartbeat burst ("42-message burst"); a
  12-task / 3-level DAG; and a bounded-retry check.

  Invariants asserted: terminal tasks never move again; a superseded attempt's result
  never overwrites newer work; one live attempt per task with monotonic attempts;
  `attempts` equals the `task/started` count; a run always reaches a terminal state;
  retries stay within `maxRetries`.

  The matrix immediately earned its keep: three of its tests fail on the
  attempt-**identity** assertions, because the dispatcher has no attempt identity at
  all — the exact gap the parked `wip/attempt-fencing` branch addresses. Those
  assertions tighten **automatically** once fencing lands, so the same file verifies
  the fence without a test edit.

- **A "Known limits" section in the README (EN + ZH).** Stated plainly, because a limit
  discovered in production costs far more than one read up front. It records, among
  others: the board reports disk truth and the disk can lag the model; evidence
  contracts are advisory for files and hard only for commands, so scope control is a
  completion-time audit and not write interception; state is serialised within one DSH
  process only; **attempt identity is not yet enforced, so a retry launched while the
  previous child is still running can still have the older child's result recorded**;
  member messaging is one-directional; one role may hold several concurrent tasks;
  recovery is bounded per boot rather than globally; the board's version string is the
  version loaded at boot; and `lib/` is built, not committed.

## 0.6.3

Flow-chart and surface legibility.

### Fixed

- **Arrows no longer show through the flow-chart boxes.** Two causes, both fixed:
  `.dsh-swarm-flow-node` is absolutely positioned with no `z-index`, while the edge
  layer is at `z-index: 0` — so the SVG arrows painted *over* the boxes — and the node
  fill was only 6–8% opaque, so anything behind it was visible regardless of stacking.
  Nodes now sit at `z-index: 1` and their fill is genuinely **opaque**.
- **Opaque without losing theme adaptation.** A translucent tint cannot hide what is
  behind it, so the fills are now
  `color-mix(in srgb, canvas 94%, rgb(128 128 128))` — a neutral 6% grey blended into
  the page background. The result is fully opaque *and* still derived from the
  background, so light / dark / system all work with no per-theme rules. Cards, flow
  nodes, wave pills, the header popover and the floating badge all use it; a plain
  `rgba(...)` declaration precedes each `color-mix` as a fallback for engines without
  `color-mix` (those degrade to translucent, as before).
- **Near-white text that vanished on light themes.** The floating badge pinned
  `color: #e8e8e8`, so on a light background it was close to invisible. It now inherits
  the page colour.
- **The model-picker dropdown no longer forces a dark popup.** It had a hardcoded
  `background: #14161a; color: #e8e8e8` to avoid white-on-white native popups — which
  is why the roster's dropdown looked wrong in light mode. The list now derives both
  its background and its text colour from the page theme
  (`color-mix(…canvas…)` + `canvastext`).

## 0.6.2

Packaging and theme release.

### Fixed

- **The client bundle is now rebuilt with the theme change.** `client/swarm.css` was
  updated in `24e4320`, but `lib/client.js` was still the previous evening's build, so
  the browser kept loading the **old hardcoded dark fills**
  (`rgba(20, 22, 26, 0.82–0.97)`) and the theme fix was invisible however often the page
  was refreshed. Every claim around it was individually true — committed, pushed,
  served — and the UI was still wrong, because the served artifact was stale. `lib/` is
  gitignored and built on demand, so "pushed" does not imply "rebuilt".
  `tests/bundle-freshness.test.ts` now fails when any file under `client/` is newer than
  `lib/client.js`, and when a hardcoded dark fill reappears in the built bundle.

### Added

- **Card and flow-node fills are neutral semi-transparent tints** that adapt to the DSH
  light/dark/system theme (`var(--dsh-swarm-card, rgba(128,128,128,0.07))` with
  `color: inherit`), replacing the opaque dark boxes that were unreadable on a light
  theme.

## 0.6.1

- Version bump only (no behaviour change).

## 0.6.0

- **Higher concurrency defaults**: `maxConcurrent` 5 → 10, `maxTotalConcurrentAgents`
  5 → 20. Both remain runtime-tunable from the dashboard.
- **Schema fix**: `maxTotalConcurrentAgents`'s own maximum was 16 while the new default
  was 20, so the config schema rejected its own default. The bound is now 64.
- Evidence `files` entries became **advisory warnings** rather than hard gate failures,
  and the board carries success-rate telemetry.

## 0.5.9

- Documented the Runtime tuning section (EN + ZH) — concurrency and hardening
  parameters are editable from the dashboard and applied live.

## 0.5.8

Reliability release. Every fix below came out of diagnosing 47 recorded swarm runs
and 184 task failures, and each one has a regression test.

### Added

- **`maxSubagentDepth` (default 1) — task agents can no longer spawn invisible
  descendants.** The swarm never passed `maxDepth` to the subagent provider, and the
  provider's recursion cap is opt-in, so a task agent could delegate freely. Those
  descendants were invisible to the dispatcher: not counted by the global agent cap,
  not tracked by the watchdog, not shown on the board, and each one resident on the
  same Node heap. This was not hypothetical — auditing 512 session transcripts found
  **16 sessions spawned by swarm task agents**, including one task
  (`vhp-cryo-embed`) that spawned **12 distinct subagents in 42 minutes** while the
  orchestrator saw exactly one task, and a chain that reached delegation depth 3
  (`swarm:v6b-integration → Verify 8 landed task claims → Verify content+identity+photofit data`).
  A task agent runs at depth 1, so `maxDepth: 1` permits the agent itself and rejects
  any further delegation with `SubagentDepthError`. Set `0` to disable the bound.

  Note on blast radius: growth is multiplicative, not runaway — 93 top-level chats →
  394 first-level children → 23 grandchildren → 2 great-grandchildren. Reaching those
  deeper levels needs an agent that explicitly delegates. The bound removes the
  possibility rather than relying on model restraint.

### Fixed

- **Evidence commands ran under `cmd.exe`, not a POSIX shell.** `checkEvidence`
  called `exec` with no `shell`, so a normal PowerShell gate such as
  `if (Test-Path app/build.gradle.kts) { exit 0 } else { exit 1 }` was rejected with
  `'…') was unexpected at this time.` and the task failed for a reason unrelated to
  its work. Evidence now runs through PowerShell on Windows (`pwsh`/`powershell` are
  probed by absolute path, then by name) and bash elsewhere, from the run workspace.
  This accounted for **59 of the 184 recorded failures (32%)**. The
  `evidence.commands` schema now states the shell, and points at `evidence.files` as
  the shell-free alternative.
- **A nonexistent run workspace is now reported as such** instead of surfacing the
  interpreter's `ENOENT` as a failed gate — a missing directory and a red test look
  nothing alike to the agent reading the failure.
- **Orphan recovery could re-fail the same task forever.** `recoverOrphans` did not
  check whether the *owning run* was still running, while `fold` refuses task
  transitions on terminal runs (J5). So each host restart appended a `task/failed`
  event that the projection ignored: the task stayed `running`, `attempts` never
  advanced, and the retry cap could never engage. One aborted run's task collected
  **13 "host restarted mid-flight" failures over 21.5 hours**. Recovery is now
  scoped to running runs, and the skip is logged.
- **`swarm_report` required the model to pass `taskId`.** The service already
  authenticates the caller by child session id and knows which task it owns, so the
  requirement produced 33 `missing required property "taskId"` tool errors for no
  benefit. `taskId` is now optional and resolved from the authenticated session; an
  explicit id is still validated, so an agent cannot report against another's task.
- **A brief `maxTotalConcurrentAgents` misread.** The runtime value from
  `runtime.json` was ignored in favour of the profile config, so the dashboard showed
  one effective cap while the scheduler enforced another. Both the scheduler and the
  board snapshot now read the runtime override.
- **A runtime settings draft was clobbered on every board update** (SSE refresh), and
  the file did not compile (`useRef` used but never imported). The draft now
  initialises once and re-syncs from the saved result.

### Added

- **A model that rejects the role's reasoning-effort pin no longer fails the run
  (`J18`).** The per-role effort is pinned through the host's `agent/request`
  waterfall, so it is applied to whichever model actually serves the request —
  including a FALLBACK whose model does not support that level. Observed live on the
  "Stock Selector Audit and Update" chat: a role pinned `reasoningEffort: "max"` with a
  `zai/glm-5.3` fallback (the deployment declares effort mappings only for
  `glm-5.3-flash`), so every task died about a second in with
  `UNSUPPORTED_REASONING_EFFORT` — **all 6 tasks failed within one second**, twice.

  Two things made this fatal rather than a hiccup: the error arrives as the child's
  *stopReason*, not as a `start()` throw, so the candidate fallback chain was never
  consulted; and the effort was re-pinned on every retry, so retrying could not help.

  The dispatcher now detects that specific error and retries the same candidate chain
  once with the effort pin removed — degrading beats failing, and preserving the chain
  means a real outage is still reported as one.
- **The task prompt now states the workspace root explicitly (`J16`).** The prompt
  referred to "the workspace" eight times without ever saying where it was, so each
  agent guessed. Caught by a live 4-task audit: one task wrote to the run root while
  its siblings wrote into a subdirectory named in the spec, their evidence contracts
  failed against the dispatcher's own resolution, and the integrator then refused to
  certify the result because the artifacts were split across two directories. Agents
  now receive the absolute workspace root, plus the rule that every relative path in
  the brief — evidence, write scope, task report — resolves against it.
- **Skipped reviews are now visible (`J17`).** When a reviewer produced no usable
  `VERDICT:` line the task completed fail-open (deliberate), but `reviewed` stayed
  unset and `reviewsPassed` was never incremented — so a run report could not
  distinguish a silently skipped review from a clean pass. The audit run reported
  `reviewsPassed: 0` for a task that had "passed review". Runs now carry
  `reviewsUnavailable` and the task is marked `reviewUnavailable`.

- **`spawnTimeoutSeconds` (default 3600).** A hard ceiling on one task-agent run. The
  heartbeat watchdog only reclaims tasks in `running`; a task whose child never
  publishes `agent-started` sits in `dispatching` holding its concurrency slot
  indefinitely (14 tasks across 9 runs). On expiry the child is aborted and the task
  is retried like any other failure. `0` disables.
- **`bootGraceSeconds` (default 3).** How long after plugin load to wait before
  running orphan recovery, using the wait to poll for the `subagents` spawn provider.
  A requeue that fires before the provider mounts fails with
  `subagents service unavailable`, burning a retry for a reason that was never the
  task's fault (18 recorded failures).
- **Durable task handoff.** Each task agent now writes
  `.dsh-swarm/task-<id>.json` (`{"taskId","status":"completed","summary"}`) as its
  final action. If the host restarts and kills the agent between finishing the work
  and being recorded, the dispatcher adopts that report and records the task as
  completed instead of discarding the finished work and re-running it. Production hit
  exactly this: four tasks reported "code landed on disk before the host restart", a
  reviewer report was "written before the crash", and all five were thrown away.
  Only an explicit `"status": "completed"` is ever adopted.
- **Nested write-scope detection.** Dispatch warnings previously required an *exact*
  shared path. A review or integration task declaring a whole directory (`src`,
  `scripts`, `docs`) nests every builder's files, and that was the production pattern:
  13 of 23 runs declaring scopes had unserialised overlap and produced 20
  "file changed since it was read" failures, while the 24 runs without overlap
  produced none. Broad directory scopes that contain a concurrent sibling's files are
  now named in the dispatch warnings.
- **`spawnTimeoutSeconds` is editable in the Runtime settings** section of the swarm
  settings, alongside the other hardening knobs.
- **A single bad tool name in a role's `toolFilter` failed the entire run.** The host's
  `tools.restrict()` **throws** on a name it does not expose, and that throw happens
  during child creation — so an unknown name is not a per-task failure, it is a
  run-wide outage. Observed in production: a filter naming `modlens` (the real tool is
  `modlens_read_image`) failed **all 10 tasks across 3 waves** in 2 minutes and killed
  the run. Unknown names are now dropped with a per-role warning, validated before the
  child is created. An `allow` list that loses every entry is refused outright rather
  than applied empty — an empty allow-list would permit everything, the opposite of the
  operator's intent.
- **Orphan recovery no longer kills a task this process is actively running.** This
  one was caught by the end-to-end smoke below, not by unit tests: recovery runs on a
  timer after boot, and in a one-shot/headless host the dispatching agent can have
  already launched a task by then. The live run showed
  `task/started → task/agent-started → task/failed "host restarted mid-flight" →
  task/heartbeat`, i.e. recovery failing a task it did not own. An in-memory flight is
  now treated as the authoritative ownership signal. The old fixed 3000 ms grace had
  the same race window for anyone who dispatched within it.

### Packaging

- **`typescript` is now a declared devDependency.** The build previously resolved
  `tsc` from a parent workspace only, so `prepare` failed under `cmd.exe` and
  `npm publish` / a git install could not build on a clean checkout.

### Verification

- **88 tests pass** (was 58): new coverage for the orphan-recovery gate (terminal-run,
  live-task, and genuine-restart-orphan cases), the spawn ceiling (positive and
  `0`-disables), the evidence shell, the missing-workspace guard, durable adoption
  (adopt and refuse-to-adopt cases), the `swarm_report` binding, write-scope nesting,
  the role `toolFilter` pass-through and its name sanitisation, and the
  delegation-depth bound (default, opt-out, and rejection-surfaces-as-failure).
- **End-to-end smoke on a real host, twice.** The plugin was installed from source
  into an isolated DSH profile and driven by a live headless agent. The final run is
  fully green:

  ```
  run/created → run/endorsed → task/started → task/agent-started
  → task/heartbeat → task/heartbeat → task/completed → run/completed
  artifact.txt = "OK"     .dsh-swarm/task-t1.json written
  ```

  Also confirmed in those runs: the evidence interpreter resolves to Windows
  PowerShell 5.1 and is invoked as
  `powershell.exe -NoProfile -NonInteractive -Command <cmd>` (an agent independently
  reported "`pwsh` is not installed on this host"), task agents write their
  `.dsh-swarm/task-<id>.json` report including in multi-node runs, and a probe against
  the packaged executor confirmed the quoted form
  `if (Test-Path "artifact.txt") { exit 0 } else { exit 1 }` exits 0 when the file
  exists and 1 when it does not.

### Known limitation

- If an evidence command is **syntactically broken** (for example a quoting mistake
  in the dispatching agent's tool arguments), the reported failure is the shell's
  parse error. It is distinguishable from a genuine gate failure by reading the
  message — a parse error names the interpreter and quotes the offender — but the
  task reason line does not yet label the two cases differently, so an agent may
  retry a malformed command rather than fixing it. Prefer `evidence.files` where a
  file check can express the gate.

## 0.5.7

- **Global agent cap (`maxTotalConcurrentAgents`, default 5).** Swarm agents run
  in-process on the DSH host and share its Node.js heap; concurrent runs now split one
  budget (3+2, not 5+5).

## 0.5.6

- Removed the endorsement gate from the workflow documentation (EN + ZH).
- Added the `runtime` field to the board action body type.

## 0.5.5

- Boot grace before orphan recovery, runtime settings UI.
- Hardening: retry backoff (base × 2^n, capped at 60s) and a circuit breaker
  (≥3 failures in 30s pauses retries for the cooldown) to stop synchronized retry
  cascades after a provider outage.

## 0.5.4

- `swarm_interrupt` to abort and requeue a stalled task in the same run.
- Escalating watchdog: three nudges then automatic reclaim.
- Fixed a memory leak in the nudge tracking maps.

## 0.5.3

- Deterministic Flow-chart layout and per-run `PLAN-<runId>.md` files so parallel runs
  in one workspace stop overwriting each other's plan.

## 0.5.0 – 0.5.2

- Orchestrator discipline: one run per goal, mandatory architect review producing
  `PLAN.md` before any builder starts, and a workspace run policy (`warn`/`block`/`off`).
- Fixed `dispatch.sessionId` and `task.writes` never being folded.
