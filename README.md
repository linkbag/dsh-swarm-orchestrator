# dsh-swarm-orchestrator

[English](README.md) · [简体中文](https://github.com/linkbag/dsh-swarm-orchestrator/blob/main/docs/zh-CN.md)

Role-based AI swarms for [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness). Give it a goal, get a team: an architect breaks the work into a task graph, parallel builders execute it, reviewers hold the line, and an integrator ships the result — while you watch the whole thing move on a live kanban board.

It runs **inside** your `dsh web` host. No daemon, no second process, no glue scripts. Task agents are ordinary DSH subagents with your tool access and your models; the orchestrator is just a well-behaved Cordis plugin.

It has already shipped real work: the first production run reverse-engineered a biotech research dashboard and rebuilt it as a **six-indication suite** (680 curated clinical trials across six cancers) in a single afternoon — five data-curation agents working in parallel, every deliverable machine-verified.

---

## At a glance

### Current DSH and local Ollama models

Version 0.6.40 includes DSH 0.3.0 release candidates in its peer ranges and retains support for the managed subagent API in DSH 0.2.2-rc.5 and 0.2.3-alpha.4. Swarm uses the host's authenticated owner connection and inherits the dispatching session's permissions. A role may select a named DSH agent preset in the Roster. On these hosts, put tool restrictions in that preset. A role with a legacy `toolFilter` will stop before dispatch until the operator migrates its restrictions. Its persona text is included in the child's task instructions.

To use Ollama on the same machine, add its route to the web profile's `llm-pi-ai` provider map. Keep all existing provider entries. Use a model ID returned by your own `ollama list` and match the context window to its deployment.

```yaml
- id: llm-pi-ai
  config:
    providers:
      ollama:
        displayName: Ollama (local)
        api: openai-completions
        baseURL: http://127.0.0.1:11434/v1
        headers:
          Authorization: Bearer ollama-local
        models:
          - id: qwen4:laptop
            name: Qwen4 Laptop
            contextWindow: 8192
            maxTokens: 2048
```

The loopback Ollama server accepts this placeholder header. In **Swarm → Roster**, choose **Qwen4 Laptop (Ollama (local))** for the desired role and save the duty table. To keep its model calls local, use local routes for every participating role and fallback, including reviewers.

If Swarm returns HTTP 503 with a storage-lock message, inspect the DSH startup log and follow the event-store recovery procedure below. The plugin keeps the journal intact while another writer may own it.

**dsh-swarm-orchestrator** turns one goal into a supervised agent team inside DeepSeek Harness: an architect reviews your plan into `PLAN.md`, parallel builders execute it as a task DAG, reviewers gate quality, an integrator ships. Every role runs a model you pin from your live catalog, every deliverable can be machine-verified, and the whole pipeline is visible on a live kanban + flow chart.

```text
        you ── "spawn a swarm: ⟨goal⟩"
         │
         ▼
   your chat agent            (free to plan/research on its own —
         │  swarm_dispatch     its plan becomes the proposal)
         ▼
  ┌─────────────────┐
  │ architect-review │  deep-reviews the proposal against the repo,
  │  → PLAN.md       │  consolidates parallel workstreams (evidence-checked)
  └────────┬────────┘
    ┌──────┼──────┐
    ▼      ▼      ▼
 builder builder builder    ▸ parallel wave — one model per role,
    │      │      │           fallback chains, advisory write scopes
    ▼      ▼      ▼
 reviewer reviewer (human)   ▸ rejections loop back with feedback;
    └──────┼──────┘            `reviewGate: "human"` parks it on you
           ▼
       integrator             ▸ merges, verifies, ships
           ▼
       📄 run report          ▸ per-task summaries · models used · stats
```

## Example Kanban View (real-time workflow)

<img width="1047" height="565" alt="image" src="https://github.com/user-attachments/assets/b95a5179-df02-4f07-afa7-c805913f5682" />

## Optional hybrid workteam

<img width="1141" height="455" alt="image" src="https://github.com/user-attachments/assets/6d98540d-d795-4bfd-a652-39058e69b6ed" />

## Why not just ask one agent?

Because one agent serializes. Long research tasks queue behind quick edits, context fills up, quality drifts, and nothing checks the output but the same model that wrote it.

This plugin takes the coordination seriously so you don't have to:

- **Parallel by construction.** Tasks declare dependencies (`blockedBy`); everything independent runs at once, bounded by a concurrency cap that adapts when the provider struggles.
- **Every role gets its own model.** Pin DeepSeek, GLM, Kimi, Claude — any model configured in DSH — to any role, with an ordered fallback chain and a per-role reasoning-effort ladder. The picker reads your live model catalog, so new providers show up automatically.
- **Review before "done" means done.** Tasks tagged `reviewBy` are judged by a reviewer agent against the task brief; a rejection loops back to the builder with the feedback attached. Want the last word yourself? Set `reviewGate: "human"` and approve from the dashboard.
- **Failure is a state, not a mystery.** Provider timeouts, quota exhaustion, bad evidence — each is detected, reported plainly, and handled: retries with resume hints, run pause/resume instead of burn-down, automatic model rotation after repeated failures.
- **Scoped to where you are.** Each chat's Swarm tab shows the runs for that chat's workspace; a persisted switch reveals everything on the machine when you want the full picture.
- **One run per goal, reviewed before built.** Dispatching into a workspace with an active run raises a warning (or a block, your choice); and unless you opt out, an architect agent reviews the dispatcher's plan into PLAN.md before any builder starts.
- **Shared concurrency budget.** Swarm agents run in-process on the DSH host, sharing its Node.js heap. A global cap (`maxTotalConcurrentAgents`, default 100) shares the budget across runs and counts cancelling holders until cleanup. Choose a much lower cap on memory-constrained hosts; no fixed cap guarantees memory safety.
- **Every agent stays on the board.** Task agents cannot spawn hidden sub-agents of their own (`maxSubagentDepth`, default 1). Without that bound an agent could delegate to helpers the dispatcher cannot see or account for — not counted by the global cap, not tracked by the watchdog, not shown on the board, yet all sharing the host heap. Measured on a real machine: one task spawned 12 such hidden helpers while the board showed a single task.
- **Work outlives its agent.** Every task agent writes a small completion report as its final action. If the host restarts and kills an agent between finishing the work and being recorded, the dispatcher adopts the on-disk report instead of throwing the finished work away and re-running the task. A task can also never sit `dispatching` forever: `spawnTimeoutSeconds` arms a sliding no-progress window — it runs from creation, then every heartbeat re-arms it, so a silent child is reclaimed (per-role override in the Roster). New-policy model work also has the independent `maxAttemptSeconds` ceiling described above.
- **The right effort for the right model.** Before a child is spawned, the pinned reasoning effort is validated against the deployment's declared model capabilities: a model whose **declared** levels exclude the pin has it stripped, and the candidate chain is never filtered. A model that declares no levels at all is left alone — absence is unknown, and the adapter may resolve such a model through its installed catalog — so since 2026-09-26 the trade-off is the visible way round: no silent downgrade. A typed unsupported-effort failure retries the *same* model at the next rung of the effort ladder (`max` → `high` → … → no pin) before any model rotation — without spending the task's retry budget. Reviewer pins are validated the same way, and the preflight's once-only log line reports how many models rest on that uncertainty.

> ⚠️ **Running multiple swarms from different workspaces in parallel**: this is supported and safe with the global cap. However, be mindful that each swarm agent is an in-process session on the host. We recommend **max 2 concurrent runs** unless your host has headroom for more - the global cap defaults to 100 in-process agents, which suits a large machine. If you experience `ERR_CONNECTION_REFUSED` (host crash), lower `maxTotalConcurrentAgents` in the Runtime settings.

### Reviewed hardening plan (0.6.33)

This release implements the reviewed S0–S7 hardening plan. A rebuilt bundle or build receipt is not proof that an already-running host loaded it: deployment needs an intentional reload/restart and an exclusive-storage upgrade check.

- **Physical ownership survives cancellation.** Same-task replacement, dependent readers, reviews and recovery wait for retained child/Shell holders to drain, even with spare capacity. Persisted reviews resume the same attempt once; builder success and acceptance-pending are committed together. A run cannot announce completion while its writers drain.
- **Execution is not acceptance.** New runs persist policy version 1 and separate execution, artifact, acceptance and provenance states. Legacy policy-absent histories keep their historical advisory/fail-open meaning. Task overrides can strengthen, never weaken, the run policy.
- **Evidence:** `advisory` (default) records file/structural warnings; `required` holds missing/invalid artifacts. Commands always require zero exit. Artifact contracts validate bounded regular files, JSON/JSONL/text/binary shape, own required keys, optional schema version, record count and SHA-256. Readable invalid bytes still have content identity. This is structural validation, not scientific/clinical approval or immutable publication.
- **Review:** `warn` (default) labels unavailable/exhausted reviews without claiming approval; `strict` holds unavailable/malformed/exhausted review for a human; `off` explicitly skips review. Strict review without an assigned reviewer defaults to a human gate. Required/strict acceptance cannot be bypassed by external completion.
- **Observed decisions:** review uses the displayed `attemptId`, `reviewEpisode` and `artifactDigest`; complete/interrupt/retry use the displayed `attemptId`, `status` and revocation flag. New-policy callers must send these observations. Stale decisions return HTTP 409 without mutation; durable decisions include an ID, authenticated actor label, reason and observed identity. Fetching a newer identity just before sending defeats stale-intent protection and is not supported UI behavior.
- **Bounded model work:** typed auth/config/quota failures hold for intervention instead of model roulette. Owned child/reviewer errors use the task retry owner, ahead of native retry middleware; direct native parent lineage covers startup before child publication. Transient retry deadlines persist bounded provider Retry-After plus jitter. `maxAttemptSeconds` (profile config, default 3600, 0 disables, max 86400) adds a heartbeat-independent model-work ceiling for new-policy attempts, shared with review. It is not a semantic-progress validator or spend/token cap. Evidence commands retain their own timeout.
- **Useful waits:** `swarm_wait` defaults to meaningful changes, not heartbeats. Supply `afterSeq` from the returned durable cursor to cover gaps; modes are `meaningful`, `any`, `terminal`, `drained`, and `any-final`. Already-final scopes and already-aborted waits return immediately. `maxChars` bounds text (default 8000, range 512–24000).
- **Honest accounting:** known child provider attempts produce durable reserved/sent/settled records through the native `llm/stream` hook, including review and attributed auxiliary calls. Missing usage and cost remain unknown, never zero. `budget: { mode: "advisory", maxRequests: N }` gates observed run reservations before adapter I/O; token/cost limits are advisory only. Startup, untracked/descendant/revoked calls and SDK wire retries are not fully certified. **All hard budgets are refused.** Context token estimates are not billed-request accounting.
- **Isolation:** `writes` remains advisory. Read confinement, OS-enforced scopes, descendant admission and scientific blinding are not certified. **`isolation: "strict"` is refused before dispatch or recovered launch** rather than silently falling back. Workflows, Agent Teams, CWD and a read-only tool mask do not supply that boundary.
- **Per-item coordination:** exported `WorkItemCoordinator` and `EventWorkItemCheckpoints` support immutable hashed synthetic manifests, durable whole-record CAS, deterministic-first stages, independent extraction/source-reading branches and per-item joins, bounded correction, held failures and unknown accounting. They reuse the existing event authority, not a second scheduler. Callers still own worker execution, actual quiescence, source acquisition and qualified admission. No frozen research sample was rerun or clinically admitted.

Example dispatch fields (not an instruction to execute):

```json
{
  "policy": { "version": 1, "evidence": "required", "review": "strict", "isolation": "advisory" },
  "tasks": [{
    "id": "item", "subject": "Produce a structured artifact", "description": "Synthetic example", "role": "builder",
    "reviewGate": "human",
    "evidence": { "artifacts": [{ "path": "output/item.json", "format": "json", "schemaVersion": 1, "requiredKeys": ["schemaVersion", "result"], "maxBytes": 1048576 }] }
  }]
}
```

#### Storage upgrade and operational recovery

A writable `EventStore` acquires a non-expiring exclusive-create `.owner` marker **before loading or torn-tail repair** and holds it through append/fsync/rollback and service drain. A second cooperating writer refuses to open; it never silently becomes a reader. `new EventStore(file, { readOnly: true })` is an explicit write-free replay snapshot, not a concurrent transaction or automatic tail repair.

New appends use **store protocol 3**. Older readers refuse to open the store. Existing legacy/v2 records and original stored cursors are preserved. Back up quiescent storage before a deliberate upgrade. **Do not downgrade a protocol-3 store to an older binary**.

By default, a crash leaves the marker in place. For a local Windows storage directory, set `windowsDeleteOwnerOnClose: true` to let Windows delete a newly created marker when its last handle closes, even after a forced host exit. This requires a Windows Node build with libuv's `UV_FS_O_TEMPORARY` flag. Other builds retain the default behavior. The option never clears an existing marker.

If a marker survives, verify **all** old writers have stopped before archiving it and restarting. A PID, elapsed time or a missed heartbeat cannot prove the writer stopped. This protocol requires cooperating local writers and atomic exclusive creation. It offers no protection against raw writes, marker deletion, directory replacement or distributed filesystems. Power loss can affect directory entries.

#### Safe validation and deployment gate

Default `npm test` uses an owned temporary `DSH_HOME` and excludes the two deployment suites. Opt-in suites require `DSH_SWARM_LIVE_TESTS=1` **and** explicit exported fixtures (`DSH_SWARM_LIVE_STORAGE`, `DSH_SWARM_LIVE_SETTINGS`); they do not fall back to operator storage. No active production session/log is a test fixture.

`npm run build` emits a full SHA-256 input/output receipt in `lib/build-receipt.json`; the freshness test checks source bytes, generated outputs and toolchain, including restored-mtime edits. `npm run verify:build` also verifies the full receipt, compiled public exports and native tool registration without applying a Host or invoking tools. A standalone client build is explicitly client-only and cannot certify the host build. The next release/deployment still requires its own authorization, isolated upgrade/restart checks and confirmation of the loaded host/client revision. S8 research-pilot reruns, expansion and clinical acceptance remain separately gated.

### Notices reach the running chat (0.6.32)

Swarm notices — the run result and the "waiting on a human" attention ping — now reach the dispatching chat *while its turn is still running*, instead of sitting in the input queue until that turn ends.

- The plugin reads the dispatching session's live status and picks the channel: **idle → one ordinary turn**, **busy → `steer`**, which the running turn consumes at its next step. A mid-turn `followup` is claimed only after the running turn fully ends, and a turn that ends by abort replays only a latched wake — production left a completed-run notice parked behind the dispatch turn until a human clicked **Steer**.
- A host without `steer` gets the no-wake `inject` fallback, and a host that cannot report status keeps `followup`, preserving legacy best-effort behavior. Missing sessions and delivery errors remain contained; delivery is not guaranteed.
- Notices are attributed as plugin **notices**, not user messages: they render as a collapsed `dsh-swarm-orchestrator` row with a one-line summary, and they are no longer mistaken for human authorization by goal, skill-scan or wake-budget policy. Their producer-owned source kind is `plugin:dsh-swarm-orchestrator`, matching migrated historical notices; the retired `{ kind: 'plugin', plugin: 'dsh-swarm-orchestrator' }` wrapper is rejected by native V4 session persistence.
- The same routing covers the human-attention ping, so a decision that needs you surfaces during the run rather than after it.

### Hardening and Flow updates (0.6.31)

This release adds lifecycle, admission and persistence safeguards, plus a readable, left-aligned Flow view.

- HTTP reads and actions share host admission checks; JSON and SSE have explicit resource bounds.
- Children inherit a captured sandbox ceiling with noninteractive approvals; command evidence uses the DSH Shell under that same authority, never an unrestricted host subprocess.
- Cancellation keeps capacity reserved until child/evidence cleanup actually finishes. A cleanup failure remains visible and retains its reservation.
- Attempt-bound reports are recovery hints, not approval: recovered work passes the same command-evidence and human/agent review gates as normal completion.
- Reviewer unavailability or exhausted retries are recorded separately from approval. Builder and reviewer identities, fallback models and actual effort pins remain distinct.
- Each owner receives only their own waits. The shared SSE transport fences stale responses; settings drafts survive progress and show observed conflicts. Saves are not server-side compare-and-swap.
- Flow waves, scheduler and report start at the same left edge. Nodes start at readable 100% size; use the zoom controls or **Fit** for a full-chart overview. The scaled footprint stays left-aligned; resizing, zooming or opening the task drawer returns the view to the left edge, while live progress preserves zoom and pan.
- Isolated headless Chrome checks previously covered Flow sizing, zoom, Fit, resizing, task clicks and progress. The subsequent left-alignment change has geometry and rendering regressions. These automated checks do not exercise the existing authenticated GUI.

### Reliability notes (v0.5.8 – v0.6.17)

Diagnosed from 47 recorded runs / 184 task failures plus the incidents below, then fixed and regression-tested:

- **Evidence commands run under PowerShell** (bash elsewhere) from the workspace root, and the `evidence.commands` schema says so. Previously they were handed to `cmd.exe`, so a perfectly normal PowerShell gate (`if (Test-Path …) { exit 0 }`) failed the task — 32% of all recorded task failures. Commands are mandatory gates; `evidence.files` checks expected artifacts without a shell and produces advisory warnings, not a completion gate.
- **`modlens` is denied to swarm roles** by default in the shipped roster guidance: it is an interactive tool that asks the user a question, and swarm children run non-interactively. Add it back per-role from the Roster if your deployment has a headless vision provider.
- **A task report that does not claim `"status": "completed"` is never adopted** — adoption cannot mask unfinished work.
- **An adopted report must belong to the exact live attempt.** New reports use hashed run/attempt/task namespaces and carry matching identities; missing, wrong or revoked identities are rejected. Only legacy reports use the old task-id path and timestamp compatibility check. Adoption still runs evidence and review gates.
- **Recovery is scoped to running runs.** Orphan recovery only requeues tasks whose run is still running, so a terminal run's tasks stay frozen instead of being re-failed on every host restart.
- **Review verdicts are parsed from the complete final message** — the parser used to read a 2,000-character summary and fail every thorough review open. A reviewer that omits the verdict line now gets one explicit re-ask before failing open.
- **Watchdog reclaims adopt finished work and arm the retry backoff.** A child that wrote its report moments before being reclaimed is credited, not failed — the old path stranded a run in `retrying` for seven hours. Orphan recovery re-arms stranded `retrying` tasks, and every fresh attempt starts with a clean silence clock.
- **Heartbeat liveness is separate from bounded model work.** The historical sliding window re-arms on heartbeats (`spawnTimeoutSeconds`, with a per-role override); new-policy attempts also have the independent `maxAttemptSeconds` ceiling. Neither a heartbeat nor a clock proves semantic progress.
- **The web client holds exactly one `/swarm/events` connection**, reference-counted and shared by the tab, the badge, the header popover and every dispatch card. It previously opened one stream per rendered dispatch card, exhausting the browser's ~6-connections-per-origin budget and freezing the whole UI while the host stayed healthy.
- **An evidence-only failure no longer re-runs the work.** One command-only recheck, then the task parks for a human (`blocked` + human review). The recorded outcome carries the exit code, the timeout state, the elapsed time and an output tail — a green-but-nonzero suite is diagnosable from the event log.

## The dashboard

A **Swarm** tab lives next to Chat in the web GUI, in three views:

- **Board** — runs on the left, task columns (Queued / Running / Done / Failed) front and center. Click a task for its full brief, model, attempt count, interim agent notes, reviewer feedback, and retry. Completed runs fold into a report with per-task summaries and fallback/retry/review stats.
- **Flow** — the task DAG as a living flow chart: the scheduler at the top, tasks fanned out into parallel waves (same wave = runs concurrently), dependency arrows turning green as blockers complete, reviewer and write-scope hints on each node, all converging into the run report. You can see at a glance what ran in parallel, what ran in sequence, and exactly how far the run has gotten.
- **Roster** — the duty-table editor: per-role model pickers fed by your live catalog, fallback-chain ordering, effort ladder, concurrency caps, per-role spawn timeouts, tool filters, personas, custom roles, and an override lock for "hands off my table". The pickers list only providers you have configured in DSH, including local providers and follow changes automatically — DSH 0.1.6+ required.
- **Everywhere else** — a 🐝 status button in every session header, a small badge for active runs, and a live progress card right in chat where the run was dispatched.
- **Workspace-aware** — each chat's Swarm tab shows the runs for that chat's workspace; an **All** switch reveals every run on the machine. The roster stays global (one table, all workspaces).
- **Language** — the Swarm UI follows the DSH language preference (Settings → General → Language) automatically: English and 简体中文 ship in the box, switching re-renders in place.

## How a run works

1. **Dispatch** — tell your agent what you want; it calls `swarm_dispatch` with a task graph. Runs start gated: *planning*, zero agents spawned.
2. **Execute** — the architect reviews the proposal and produces `PLAN.md`; then parallel builders start.
3. **Watch** — **Board** shows the kanban; **Flow** shows the workflow chart; click any task for its drawer.

## Getting started (~5 minutes)

### 1 · Install

From this GitHub repo (pnpm will run the package's `prepare` script to build from source):

```sh
dsh plugin --profile web add github:linkbag/dsh-swarm-orchestrator
```

pnpm ≥ 10 asks you to allow that build first — add the exact key it prints to the profile's `pnpm-workspace.yaml`:

```yaml
allowBuilds:
  dsh-swarm-orchestrator: true
```

and re-run the `add`. (That allowance executes this package's code on your machine at install time — the usual trust rule applies; pin a commit if you prefer: `github:linkbag/dsh-swarm-orchestrator#<sha>`.)

Or install prebuilt from npm — no build allowance needed:

```sh
dsh plugin --profile web add dsh-swarm-orchestrator
```

Then restart `dsh web` (or reload the profile). You should see the **Swarm** tab next to Chat, a 🐝 button in every session header, and **Settings → AI Swarm** (the title shows the running version — a quick way to confirm the install).

### 2 · Assign models to roles

To keep Swarm on one provider, pin the desired model for **every** active role, including reviewers. Clear each fallback chain, enable **Lock roster and enforce pinned model chains**, then save. Locked roles with a primary ignore per-task model overrides, including overrides from existing runs. Unpinned roles can still inherit a route. To edit the saved roster, clear the lock and save. Hosts showing only **manual override lock** protect edits but need a restart with the updated plugin to enforce routing.

A locked role also checks the provider and model of each tracked child request before forwarding it to the model adapter. Requests outside the pinned chain are blocked. This covers Swarm's observed streams, including reviewers. Ordinary DSH chats and untracked requests keep their own routing.

A fallback on a different provider can consume its quota. Automatic failure retries advance through the configured models. Manual retries and cancelled siblings start from the current primary and initial effort. The automatic retry limit and provider retry deadlines still apply. On a quota hold, check the provider in the message and the **Next model** preview in the task drawer. Correct the roster before retrying the held task, then resume the run if paused. **Previous builder** identifies the earlier attempt.

Open the **Swarm** tab in any chat and switch to **Roster** — or open **Settings → AI Swarm**, the same editor reachable from anywhere. The four built-in roles:

| Role | What it does |
| --- | --- |
| **architect** | Reviews the proposal, refines it into `PLAN.md` |
| **builder** | Implements one task to completion, with verification |
| **reviewer** | Judges completed work against the task brief |
| **integrator** | Merges parallel work and ships the result |

For each role, pick a model from the dropdown. It lists **every provider configured in DSH** (DeepSeek, GLM, Kimi, Claude, …), grouped by provider — the same live catalog as the Models settings page. Leave a role on **inherit deployment default** to use whatever model the dispatching chat runs on.

Optional, per role (all have sane defaults):

- **Fallback chain** — models tried in order if the primary is unavailable.
- **Effort and effort ladder** — automatic retries step down through the configured levels and eventually leave effort unpinned. Manual retries start with the initial effort. Swarm skips levels the model declares unsupported.
- **Concurrency cap** — limit simultaneous agents of this role.
- **Spawn timeout** — per-role override of the no-progress window that reclaims a silent child.
- **Agent preset and tool filter** — select a DSH preset for role-specific tools on current hosts. Earlier hosts support inline allow and deny lists.
- **Persona** — the role's standing instructions.

Missing a model? Add the provider in DSH **Settings → Models** first, then hit **refresh catalog** in the Roster.

### 3 · Dispatch your first swarm

In any chat, just ask:

> *"Spawn a swarm: audit every package.json in this repo for stale deps, one task per package, then an integrator compiles a summary table. Review the integrator's output."*

or the one-shot form:

```text
/swarm build a landing page for this project
```

Your agent will call `swarm_dispatch` with a task DAG. (It may plan first itself — that's fine: an architect agent reviews and refines whatever plan it sends.)

### 4 · Watch the run

- **Board** shows the kanban; **Flow** shows the same run as a workflow chart (scheduler → parallel waves → report); click any task for its drawer — brief, model, interim notes, reviewer feedback, retry.
- Tasks with `reviewGate: "human"` park on the board for your Approve/Reject.
- The dispatching chat gets a live progress card; the 🐝 header button and the bottom-right badge track active runs from anywhere.

### 5 · Read the report

When the run finishes it folds into a report: per-task summaries, models used, fallback/retry/review stats. The whole history is an append-only event log you can replay.

> **Defaults worth knowing:** every run starts with an architect review of the plan (skip per dispatch with `architectReview: false`); dispatching into a workspace that already has an active run raises a warning — parallel workstreams belong in one DAG; the roster, badge, and header button are global across workspaces.

## Talking to it

Everything is driven from normal chat — no config files to hand-edit:

> *"Spawn a swarm: audit every package.json in this repo for stale deps, one task per package, then an integrator compiles a summary table. Review the integrator's output."*

or the one-shot form: `/swarm build a landing page for this project` (plans it, then executes it).

| Tool | What it does |
| --- | --- |
| `swarm_dispatch` | Submit a run: title, objective, task DAG (id / subject / description / role / blockedBy / reviewBy / reviewGate / model / evidence / writes). |
| `swarm_status` | The board in text: runs, task states, models in use, latest notes. |
| `swarm_wait` | Wait on meaningful changes with a durable cursor, terminal/drained modes and bounded text; optional all-event mode. |
| `swarm_retry` | Requeue a failed/blocked/held task using its observed identity after fixing the cause (dispatching session only). |
| `swarm_interrupt` | Abort a stalled/running task and requeue it in the same run — no relief sibling needed (dispatching session only). |
| `swarm_complete` | Mark a task completed when its work was finished outside the swarm (dispatching session only) — keeps the run record in sync with reality. |
| `swarm_report` | Task agents post interim notes to the board (authenticated to their own task). |

Tasks also accept an **evidence contract** — `evidence: { files: [...], commands: [...], artifacts: [...] }` — whose file/structural enforcement follows the explicit policy above; an **advisory write scope** — `writes: [files]` — that warns about overlap but does not lock or intercept writes; and a **human review gate** that parks the verdict on the dashboard. A failing evidence command no longer re-runs the finished work: it gets one command-only recheck, and if the command still fails — non-zero exit or timeout (`evidenceTimeoutMs`, default 120 s) — the task parks on the board for a human verdict, with the exit code and an output tail recorded in the event log.

## Configuration

Everything has a default; override in your profile's `cordis.patch.yml`:

```yaml
- id: swarm
  require: dsh-swarm-orchestrator
  config:
    storageDir: !!js dshHomePath("storages/swarm")   # event log + duty table
    windowsDeleteOwnerOnClose: false  # opt in only on a local Windows filesystem
    maxConcurrent: 50           # simultaneous task agents per run
    maxTotalConcurrentAgents: 100 # global cap across ALL runs (they share the budget)
    adaptiveConcurrency: true   # shrink on provider pain, recover on success
    spawnStaggerMs: 750         # pace launches within a wave
    nudgeAfterMinutes: 20       # board marker for long-silent tasks (0 = off)
    workspaceRunPolicy: warn      # one-run-per-goal guard: warn | block | off
    requireArchitectReview: true  # architect reviews the dispatcher's plan into PLAN.md first
    staleTimeoutSeconds: 14400  # watchdog: silent agents get reclaimed
    maxRetries: 2               # per task
    evidenceTimeoutMs: 120000   # per evidence command (1 s – 10 min)
    reviewLoops: 3              # review rejections per task
    notifyDispatchSession: true  # push completion notification to the dispatching chat
    retryBackoffBaseMs: 5000    # retry backoff: base × 2^attempt before retrying
    circuitBreakerThreshold: 3  # failures in 30s before pausing all retries (0 = off)
    circuitBreakerCooldownMs: 60000  # circuit breaker pause duration
    spawnTimeoutSeconds: 3600   # sliding no-progress window per child, re-armed by heartbeats (0 = off)
    maxAttemptSeconds: 3600     # new-policy model-work ceiling shared with review; heartbeats cannot renew (0 = off)
    maxSubagentDepth: 1         # delegation-depth cap for task agents (1 = no delegation)
    bootGraceSeconds: 3         # wait after plugin load before orphan recovery
```

## Runtime control

The runtime parameters listed below are **tunable from the dashboard**; the new `maxAttemptSeconds` ceiling is a profile configuration value, not a dashboard override. Those runtime updates need no YAML editing or restart. Open **Settings → AI Swarm → Runtime tuning** (or the **Roster tab → Runtime tuning**) and adjust:

| Parameter | Default | What it controls |
|---|---|---|
| Max concurrent agents | 50 | Simultaneously running task agents **per run** |
| Global agent cap | 100 | Max agents across **all** runs — concurrent runs share this budget (60+40, not 100+100). These agents run in-process and share the host Node heap: the high default suits a large machine, so lower it on a constrained one |
| Spawn stagger (ms) | 750 | Delay between launches in one wave — softens simultaneous provider load |
| Retry backoff base (ms) | 5000 | Failed tasks wait base × 2^attempt before retrying (5s → 10s → 20s) — prevents synchronized retry cascades when a provider outage kills all tasks at once |
| Circuit breaker threshold | 3 | Failures within 30 seconds before pausing all retries (0 = off) — detects provider-wide outages |
| Circuit breaker cooldown (ms) | 60000 | How long retries pause after the breaker trips |
| Nudge after silence (min) | 20 | Board marker for silent tasks — 0 = off |
| Stale timeout (sec) | 14400 | Last-resort reclaim for agents that go completely silent (4 hours) |
| Spawn timeout (sec) | 3600 | Heartbeat-renewed liveness window per child, independent of the new-policy model-work ceiling; silent/unstarted children are reclaimed (0 = off) |

Changes are **applied immediately** (no restart) and **persisted to `runtime.json`** in the swarm storage directory, overriding the profile's `cordis.patch.yml` values. They survive host restarts.

> 💡 If you run multiple swarms from different workspaces in parallel, watch the global agent cap (default 100 in-process agents) and keep to max 2 concurrent runs. If you experience `ERR_CONNECTION_REFUSED` (host crash), lower the global cap in the Runtime settings.

## Under the hood

- **Host half** (Node): a `SwarmService` — duty-table store, append-only JSONL event store, projection fold, the dispatcher (parallel one-shot subagents behind a service-owned anchor agent), review loop, watchdog, pause/resume, and `/swarm/*` HTTP + SSE routes.
- **Client half** (browser): the Swarm tab, the chat progress card, the header popover, and the Settings section — all fed by board snapshots over a single reference-counted SSE connection. Model pickers use the same LLM RPCs as the Models settings page.
- **Per-role reasoning effort** is supplied in initial child options before the first request, then maintained by an ownership-fenced `agent/request` waterfall. Validation is provider-qualified for every actual candidate/rung, and build/review metadata records actual starts separately.
- **Deterministic replay**: state is a fold over the event log, with legality guards — a hostile or duplicated event stream cannot resurrect an aborted run or complete a task twice.

## Known limits

Written plainly, because a limit you discover in production costs far more than one you read here.

- **The board reports disk truth, and the disk can lag the model.** A task agent may finish its work without performing every bookkeeping step the protocol asks of it (for example, writing its `.dsh-swarm/task-<id>.json` report). The board shows what was actually recorded, not what the agent claimed. Treat a task's summary as evidence of what was recorded, and verify deliverables yourself.
- **Evidence contracts are advisory for files, hard for commands.** On advisory/legacy runs, a missing or empty `evidence.files` entry becomes a board warning; new `evidence: "required"` policy holds invalid files/structural artifacts, while a failing `evidence.commands` entry always blocks completion (after one command-only recheck, a persistent failure parks the task for a human rather than re-running the work). Scope control is therefore a completion-time audit, not write interception — nothing stops an agent from writing outside its declared `writes` scope; the dispatcher only warns about overlapping scopes at dispatch time.
- **One cooperating writable host owns a storage root.** The ownership marker blocks a second writable open and survives a crash by default. Never share the same storage root with old or uncooperative writers or manually steal a live marker.
- **Member messaging is one-directional.** Task agents can report progress to the dispatcher; they cannot message each other. Coordination happens through the DAG (dependencies and write scopes), not conversation.
- **One role may hold several concurrent tasks.** The dispatcher bounds concurrency by role and globally, not one-open-task-per-agent, so a single role can own multiple in-flight tasks at once.
- **Recovery is bounded per boot, not globally.** Orphan recovery requeues a stranded task at most once per host start. A host that restarts repeatedly will requeue the same unwilling task repeatedly — by design, so an unfinished task is not silently abandoned.
- **The version in the board header is the version loaded at boot**, not the version on disk. Editing `duty-table.json` by hand also requires a host restart; changes made through the Roster UI apply live.
- **`lib/` is built, not committed.** Source changes to `client/` are invisible until `npm run build` runs; `tests/bundle-freshness.test.ts` fails if the bundle is stale.

## Status

Version 0.6.36 was exercised on Node 24.23 with DSH 0.2.2-rc.5 and 0.2.3-alpha.4 and a local Ollama model. Workspace lookup reads the header of an idle chat independently of later events in its compressed log. Authenticated dashboard checks cover the board, workspace lookup and event stream. In isolated profiles, a restricted Qwen4 child completed the assigned task and its model requests appeared in the run ledger. The offline suite covers scheduling, recovery, cancellation, review gates, storage ownership, authenticated routes and the model catalog.

## License

MIT © linkbag

---

简体中文文档见 [docs/zh-CN.md](https://github.com/linkbag/dsh-swarm-orchestrator/blob/main/docs/zh-CN.md)。
