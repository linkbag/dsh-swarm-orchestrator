# dsh-swarm-orchestrator

English · [简体中文](https://github.com/linkbag/dsh-swarm-orchestrator/blob/main/docs/zh-CN.md) · [npm](https://www.npmjs.com/package/dsh-swarm-orchestrator) · [Changelog](https://github.com/linkbag/dsh-swarm-orchestrator/blob/main/CHANGELOG.md)

Run a team of agents inside [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness). Split a goal into tasks, run independent tasks in parallel and review the results before dependent work starts. The **Swarm** tab shows who is working, which models they use and what needs your decision.

**0.6.41** updates both guides and includes the [Chinese guide](https://github.com/linkbag/dsh-swarm-orchestrator/blob/main/docs/zh-CN.md) in the npm archive. Model routing and retries work as in 0.6.40.

[Install](#install-or-upgrade) · [Use one provider](#keep-every-role-on-one-provider) · [Recover from HTTP 429](#recover-from-http-429) · [Recover storage](#recover-locked-storage) · [Configuration](#web-profile-settings)

## Install or upgrade

Swarm runs in the DSH web process and uses the dispatching session’s permissions. You need a DSH web profile and at least one model configured in DSH. The package supports DSH 0.3.0 release candidates, including 0.3.0-rc.3.

Before upgrading, let active work finish, stop the web host and back up the Swarm storage directory. Run these commands once from the environment where you normally start DSH.

```sh
npx @deepseek-ai/dsh plugin --profile web add dsh-swarm-orchestrator@0.6.41
npx @deepseek-ai/dsh web
```

With a global DSH installation, replace `npx @deepseek-ai/dsh` with `dsh`. For a linked development checkout, keep the link and [build from source](#development) instead. If port 3080 is busy (`EADDRINUSE`), check which process owns it. Reuse the running host or stop it once its work is safe.

Reload the browser and open **Swarm** in a chat. These three version checks answer different questions.

| What you want to check | Where to look |
| --- | --- |
| Latest release on the configured npm registry | `npm view dsh-swarm-orchestrator version` |
| Version in a local checkout | `npm pkg get version` from the repository root |
| Version the running host loaded | The Swarm board header after restarting DSH |

## Keep every role on one provider

**The roster is shared across workspaces.** The four built-in roles start without pinned models or fallbacks. A saved roster survives upgrades. Selecting a new primary can leave an old fallback in place.

1. Open **Swarm → Roster**. If locked, clear the lock and click **Save duty table** before editing. In **Settings → Models**, configure any missing provider, then use **refresh catalog**.
2. For a DeepSeek-only run, select a model from the **DeepSeek API** provider for **every** participating role, including custom roles and reviewers. Check the provider as well as the model name.
3. Remove every entry in **Fallback chain** with **x**. A fallback on another provider can spend that provider’s quota. `max` in **Effort** sets reasoning effort.
4. Enable **Lock roster and enforce pinned model chains** and click **Save duty table**. Open a queued task and check **Next model** before resuming.

| Role | Responsibility |
| --- | --- |
| `architect` | Review the plan and hand it to the builders |
| `builder` | Implement and verify a task |
| `integrator` | Combine outputs after dependencies pass |
| `reviewer` | Check the result against its brief |

With the lock on, a pinned role’s chain takes precedence over task overrides, including those in existing runs. With the lock off, a task override can come first. An unpinned role with no fallbacks can inherit the dispatch route. Swarm checks the model on tracked child requests, including reviews. Other chats, untracked calls and adapter-internal retries are outside that check.

For a mixed team, keep only the fallback models you are willing to use. Each role can also have a concurrency cap, effort ladder, persona and DSH agent preset. On managed hosts, move legacy `toolFilter` restrictions into a DSH preset before dispatch.

<details>
<summary>Example roster with several providers</summary>

<img width="1141" height="455" alt="Swarm roster with different models assigned to each role" src="https://github.com/user-attachments/assets/6d98540d-d795-4bfd-a652-39058e69b6ed" />

</details>

## Start a run

For a two-step run, enter this in a DSH chat.

```text
/swarm audit the links in README.md and summarize broken links
```

The architect plans first and writes `PLAN.md` when permitted. The builder then executes the plan. This shortcut requests immediate launch. Set `requireManualEndorsement: true` to require approval every time.

For **parallel tasks**, ask the chat agent to use `swarm_dispatch`. Try this prompt.

> Use Swarm to audit this repository. Have one builder check installation instructions and another check configuration examples. Have an integrator combine their findings after both finish. Ask a reviewer to verify the report. Show me the plan before launching.

Check the dependencies and choose **Endorse & Launch** on a waiting plan. Tool dispatch normally waits for endorsement unless `endorse: true` is allowed and supplied. By default, Swarm adds an architect if the graph has none. That architect uses `PLAN-<runId>.md` when writable and hands off the plan in the session otherwise. Set `architectReview: false` for a dispatch that needs no added architect.

- **Board** shows the queue, active work and results. Open a task for its notes, attempts, evidence and review decisions.
- **Flow** shows which tasks can run together and which prerequisite is blocking a later step. Switch from **This workspace** to **All** to find runs from other chats. If DSH cannot resolve the workspace, Swarm shows all workspaces.
- In chat, use `/swarm` for pending decisions or `/swarm status <runId>` for one run. Check the final report against the actual files and test results.

<img width="1047" height="565" alt="Swarm dashboard showing tasks at different stages of a run" src="https://github.com/user-attachments/assets/b95a5179-df02-4f07-afa7-c805913f5682" />

## Recover from HTTP 429

A **QUOTA** hold pauses model work. A temporary rate limit can also return HTTP 429. Check the classification, provider and model in the task drawer before retrying.

1. Check **Previous builder** to identify the last attempt. If it used an expired subscription, [remove that fallback and lock the roster](#keep-every-role-on-one-provider). If the intended provider exhausted its quota, resolve the account or budget issue first.
2. Check **Next model**. This is a preview of the next route. If the provider is still wrong, check the assigned role, its lock and any task override.
3. Select **Retry task** for each held task, then **Resume** if the run remains paused. Check the new attempt’s model. Siblings cancelled by the pause return to the queue after cleanup. Downstream tasks wait for prerequisite acceptance and prior writers to finish.

Automatic retries can advance through the fallback chain and effort ladder. Manual retries and requeued siblings start at the current primary and initial effort. Retry limits and provider deadlines still apply. For HTTP 409, refresh the task and review its current attempt before deciding again.

## Evidence and review

A `swarm_dispatch` request contains `title`, `spec` and `tasks`. Use `blockedBy` for prerequisite IDs and `reviewBy` for a reviewer. This example requires a structured file and human approval.

```json
{
  "title": "Inventory",
  "spec": "List the packages in this workspace.",
  "policy": {
    "version": 1, "evidence": "required", "review": "strict", "isolation": "advisory"
  },
  "tasks": [{
    "id": "inventory",
    "subject": "List packages",
    "description": "Write output/packages.json with schemaVersion 1 and a packages array.",
    "role": "builder",
    "writes": ["output/packages.json"],
    "reviewGate": "human",
    "evidence": {
      "artifacts": [{
        "path": "output/packages.json", "format": "json", "schemaVersion": 1,
        "requiredKeys": ["schemaVersion", "packages"], "maxBytes": 1048576
      }]
    }
  }]
}
```

- **Evidence** defaults to `advisory`. Use `required` to hold missing or invalid files and artifacts. Checks can cover size, shape, keys, record count and SHA-256. A person still needs to judge whether the contents are correct.
- **Commands** in `evidence.commands` must exit successfully. After a failure or timeout, Swarm rechecks the command once. A second failure waits for a human. Use commands that are safe to repeat.
- **Review** defaults to `warn`. Unavailable or exhausted reviews are flagged. `strict` holds unresolved reviews for a person. `off` skips review. `reviewGate: "human"` asks for a decision on the board.
- **Scope and cost** need separate controls. `writes` warns about overlaps. Agents can write elsewhere if their DSH permissions allow it. Strict isolation and hard budgets are unsupported. Request counts cover observed streams, and token and cost estimates may be incomplete.

## Web profile settings

The web bundle inserts the `swarm` entry. To change it, merge only the fields you need into `$DSH_HOME/profiles/web/cordis.patch.yml` under that ID. These are the effective defaults for a new bundled profile.

```yaml
- id: swarm
  config:
    maxConcurrent: 5
    maxTotalConcurrentAgents: 100
    maxSubagentDepth: 2
    adaptiveConcurrency: true
    spawnStaggerMs: 750
    workspaceRunPolicy: warn
    requireArchitectReview: true
    requireManualEndorsement: false
    notifyDispatchSession: true
    maxRetries: 2
    retryBackoffBaseMs: 5000
    circuitBreakerThreshold: 3
    circuitBreakerCooldownMs: 60000
    nudgeAfterMinutes: 20
    staleTimeoutSeconds: 14400
    spawnTimeoutSeconds: 3600
    maxAttemptSeconds: 3600
    evidenceTimeoutMs: 120000
    reviewLoops: 3
    bootGraceSeconds: 3
    windowsDeleteOwnerOnClose: false
```

**Roster → Runtime tuning** applies supported changes immediately. Saved values in `runtime.json` override the profile across restarts. Restart DSH for profile edits.

- **Capacity** starts at five task agents per run and 100 across runs. Agents share the host’s memory. At depth 2 a task can delegate to helpers outside the board, watchdog and global count. Set depth 1 to prevent delegation.
- **Timeouts** serve different purposes. Progress renews `spawnTimeoutSeconds`. A role can set its own timeout. The separate `maxAttemptSeconds` ceiling includes review and cannot be extended by heartbeats. Zero disables the corresponding timer.
- **Retries** start with a five-second backoff. Three failures within 30 seconds trigger a 60-second cooldown by default. Set `workspaceRunPolicy` to `block` to prevent overlapping runs in a workspace or `off` to suppress the warning.

### Optional local Ollama model

Merge the `ollama` entry into the existing `llm-pi-ai` provider map. Keep your other providers. Replace `<model-id>` with a name from `ollama list` and adjust the example limits for your model. The placeholder header is for a local loopback server.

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
          - id: "<model-id>"
            name: Local model
            contextWindow: 8192
            maxTokens: 2048
```

Restart DSH, refresh the catalog and select **Local model**. For local model calls only, apply the same [roster steps](#keep-every-role-on-one-provider) to all participating roles.

## Recover locked storage

**HTTP 503 · Swarm storage is locked** means Swarm cannot safely open the journal for writing. One host owns the storage directory at a time. The default location is `$DSH_HOME/storages/swarm/`.

1. Check the host log and the configured `storageDir`. If another host owns the directory, use that host. A marker’s age or a PID alone cannot establish that the writer stopped.
2. If recovery is necessary, verify **all writers have exited**. If unsure, leave the marker in place. Back up the entire stopped store, including `events.jsonl`, `duty-table.json` and `runtime.json` when present.
3. Only after confirming the marker is stale, move `events.jsonl.owner` aside. Start one host and check the board and saved roster. Keep the original journal intact.

New writes use store protocol 3. Avoid opening an upgraded store with an older, incompatible release. On local Windows filesystems, `windowsDeleteOwnerOnClose: true` lets supported Node builds release a newly created marker when the last handle closes. Existing markers remain untouched.

## Tools and development

| Tool | Purpose |
| --- | --- |
| `swarm_dispatch` | Submit a task graph |
| `swarm_status` / `swarm_wait` | Read progress or wait for changes with an `afterSeq` cursor |
| `swarm_retry` / `swarm_interrupt` | Requeue a held task or stop and requeue a running one |
| `swarm_complete` | Record externally finished work subject to acceptance checks |
| `swarm_report` | Post an update from a tracked child to its own task |

Retry, interrupt and external completion tools require the dispatching session and current task identity. The dashboard uses authenticated `/swarm/health`, `/swarm/board`, `/swarm/workspace`, `/swarm/events` and `/swarm/action` routes. `WorkItemCoordinator` and `EventWorkItemCheckpoints` support durable per-item coordination.

### Development

```sh
pnpm install --frozen-lockfile
npm run build
npm run typecheck
npm run verify:build
npm test
```

Build before testing. The full build generates `lib/` and a receipt for the host and client. Keep live tests off unless `DSH_SWARM_LIVE_STORAGE` and `DSH_SWARM_LIVE_SETTINGS` point to isolated fixtures. Enable them explicitly with `DSH_SWARM_LIVE_TESTS=1`.

To install from GitHub, use `dsh plugin --profile web add github:linkbag/dsh-swarm-orchestrator#v0.6.41`. If pnpm asks for build permission, review the source before allowing the exact package key under `allowBuilds` in the profile’s `pnpm-workspace.yaml`. The npm package ships prebuilt.

[MIT License](https://github.com/linkbag/dsh-swarm-orchestrator/blob/main/LICENSE) © linkbag
