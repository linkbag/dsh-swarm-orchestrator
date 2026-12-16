// Core domain types for the swarm orchestrator. Everything here is plain,
// lossless JSON — safe to persist, serve over HTTP/SSE, and render in the UI.

export type RoleId = string

/** One model assignment: provider route + model id (+ optional effort, applied via request interception). */
export interface ModelRef {
  provider: string
  model: string
  reasoningEffort?: string
}

/** A role in the duty table (architect / builder / reviewer / integrator, or custom). */
export interface RoleConfig {
  /** Current DSH spawn composition. Omission inherits the dispatcher's preset. */
  agentPreset?: string
  id: RoleId
  label: string
  description: string
  /** Unset provider/model = inherit the deployment's default model. */
  provider?: string
  model?: string
  maxTokens?: number
  /** Applied to child AgentOptions and request-time effort ladder updates. */
  reasoningEffort?: string
  /** Effort ladder (A1): on spawn/turn failure the next entry is tried, ending at inherit. */
  effortFallbacks?: string[]
  /** Optional tool restriction applied to this role's task agents (J1; spawn provider toolFilter capability). */
  toolFilter?: { deny?: string[]; allow?: string[] }
  /** Per-role concurrency cap (C3); unset = the global maxConcurrent applies. */
  maxConcurrent?: number
  /**
   * Per-role hard ceiling for the spawn phase only (child has not reported
   * started), in seconds; unset = the global spawnTimeoutSeconds applies. Once
   * the child has started, liveness is governed by progress checkpoints instead
   * of a fixed clock.
   */
  spawnTimeoutSeconds?: number
  /** Ordered fallback chain tried when the primary model is unavailable. */
  fallbacks: ModelRef[]
  /** Per-child persona shadowing the deployment persona for agents in this role. */
  persona?: string
}

/** The persisted duty table (v4 duty-table.json successor). */
export interface DutyTable {
  version: 1
  updatedAt: number
  /** Lock dashboard edits and enforce the saved model order on pinned roles. */
  override?: { enabled: boolean; note?: string; setBy?: string; at: number }
  roles: Record<RoleId, RoleConfig>
}

export type RunStatus = 'planning' | 'awaiting-endorsement' | 'running' | 'paused' | 'completed' | 'failed' | 'aborted'
export type TaskStatus =
  | 'pending' | 'ready' | 'dispatching' | 'running' | 'reviewing'
  | 'retrying' | 'completed' | 'failed' | 'blocked'

/** Machine-checkable proof a task must produce before it may close (J2 evidence contract). */
export interface ArtifactContract {
  path: string
  format: 'json' | 'jsonl' | 'text' | 'binary'
  sha256?: string
  requiredKeys?: string[]
  schemaVersion?: string | number
  minRecords?: number
  maxBytes?: number
}

export interface TaskObservation {
  attemptId?: string
  status: string
  attemptRevoked?: boolean
}

export interface ReviewObservation {
  attemptId: string
  reviewEpisode: string
  artifactDigest: string
}

export interface TaskEvidence {
  artifacts?: ArtifactContract[]
  /** Files (relative to the run workspace) that must exist and be non-empty. */
  files?: string[]
  /** Shell commands that must exit 0 (run in the task agent's workspace). */
  commands?: string[]
}

/** Task as submitted by the swarm-lead (main session) via swarm_dispatch. */
export interface TaskSpec {
  id: string
  subject: string
  description: string
  role: RoleId
  blockedBy?: string[]
  /** Role that reviews this task's output before it counts as done (review loop, capped by reviewLoops). */
  reviewBy?: RoleId
  /** Per-task model override (K4) leads unless the role has a locked primary. */
  model?: ModelRef
  /** Evidence contract (J2): machine-checked before the task may close. */
  evidence?: TaskEvidence
  /** 'human' routes the review verdict to a dashboard Approve/Reject instead of an agent reviewer (J7). */
  reviewGate?: 'agent' | 'human'
  /** Advisory write scopes, not a filesystem confinement boundary. */
  writes?: string[]
  policy?: import('../policy.js').TaskPolicyOverride
}

/** Task state folded from the event log. */
export interface Task extends TaskSpec {
  runId: string
  status: TaskStatus
  /** Present for policy-versioned runs; legacy replay keeps its former meaning. */
  executionState?: 'pending' | 'running' | 'succeeded' | 'failed' | 'cancelled'
  artifactState?: 'unchecked' | 'valid' | 'invalid'
  acceptanceState?: 'pending' | 'accepted' | 'held' | 'rejected'
  provenance?: 'model' | 'recovered' | 'external'
  artifactDigest?: string
  reviewEpisode?: string
  attempts: number
  /** Consecutive automatic retries only. Operator requeues never advance the model or effort ladder. */
  automaticRetryStep?: number
  /** Persisted retry admission floor; provider hints survive restart/runtime edits. */
  retryNotBefore?: number
  /**
   * J19 attempt fence: identity of the attempt currently allowed to move this task.
   *
   * `attempts` is only a counter — it says how many attempts there have been, not
   * which one is live. Without an identity, a result from a superseded attempt can
   * land after the retry that replaced it and overwrite newer work. Every terminal
   * transition carries the attemptId it was produced under, and the fold discards
   * any that belongs to an older attempt.
   */
  attemptId?: string
  /** Versioned fencing preserves historical replay while refusing unfenced new writes. */
  attemptProtocol?: 2
  attemptRevoked?: boolean
  /**
   * J22: when the live attempt started (the `task/started` timestamp).
   *
   * An on-disk task report is adopted only if it was written *during* this attempt.
   * Without a reference point the dispatcher trusted any well-formed
   * `task-<id>.json` claiming completion — including one left behind by an earlier
   * run that reused the same task id, or by an earlier attempt whose evidence gate
   * had already failed.
   */
  attemptStartedAt?: number
  /** Model-work admission deadline shared with review; heartbeats never renew it. */
  attemptDeadlineAt?: number
  agent?: { label: string; provider?: string; model?: string; effort?: string; requestedEffort?: string }
  reviewerAgent?: { label: string; provider?: string; model?: string; effort?: string; requestedEffort?: string }
  fileWarnings?: string[]
  evidenceOutcomes?: Array<Record<string, unknown>>
  recovered?: boolean
  blockedReason?: string
  lastNote?: string
  summary?: string
  /** Review-loop bookkeeping. */
  reviews?: number
  reviewFeedback?: string
  reviewed?: boolean
  reviewExhausted?: boolean
  /**
   * J17: the review ran but produced no usable verdict, so the task completed
   * fail-open. Distinguishes a skipped review from a clean pass.
   */
  reviewUnavailable?: boolean
  /** Human-gated review pending (J7). */
  humanReview?: boolean
  /** Timestamp of the last heartbeat — the board greys stale notes (B2). */
  lastNoteAt?: number
  /** Timestamp of the last watchdog silence nudge. */
  nudgedAt?: number
  updatedAt: number
}

/** End-of-run report (ESR successor), attached to the run on completion. */
export interface RunReport {
  completedAt: number
  durationMs: number
  taskCount: number
  byStatus: Record<string, number>
  stats: { fallbacks: number; retries: number; reviewsPassed: number; reviewsRejected: number; reviewsUnavailable: number }
  tasks: Array<{ id: string; role: RoleId; model?: string; status: TaskStatus; reviewed?: boolean; summary?: string }>
}

/**
 * Dispatch context captured from the dispatching agent while it is alive, so
 * the run can spawn task agents after that session is gone (anchor agents
 * join this preset and route; unpinned duty roles inherit this model).
 */
export interface RunDispatchContext {
  /** Captured from the caller, including the deployment ceiling; legacy runs require reconfirmation. */
  authority?: import('../authority.js').ExecutionAuthority
  sessionId?: string
  presetId?: string
  provider?: string
  model?: string
  cwd?: string
}

export interface Run {
  policy?: import('../policy.js').TaskPolicy
  budget?: import('../request-ledger.js').RequestBudget
  id: string
  title: string
  spec: string
  status: RunStatus
  createdAt: number
  updatedAt: number
  endorsedAt?: number
  completedAt?: number
  taskIds: string[]
  report?: RunReport
  dispatch?: RunDispatchContext
  /** Exact architect artifact; downstream prompts never guess a filename. */
  planPath?: string
  /** Set while status = paused (A3): why the run stopped waiting for human action. */
  pauseReason?: string
  /** Live counters folded from task events. */
  stats?: { fallbacks: number; retries: number; reviewsPassed: number; reviewsRejected: number; reviewsUnavailable: number }
  /**
   * A8 board state: how the board presents this run. Absent means `visible`
   * (legacy runs included, so nothing needs migrating). `removed` is the
   * recoverable recycle bin — the restore list reads exactly these; `purged` is
   * hidden from the board AND the removed list. Neither deletes anything: no
   * files, no storage, no events, no session data. One append-only
   * `run/board-state` event sets it either way, and it is a pure VIEW flag —
   * status, tasks, report, timing and scheduling never read it.
   */
  boardState?: RunBoardState
}

/** A8: how the board presents a run. Absent means `visible`. */
export type RunBoardState = 'visible' | 'removed' | 'purged'

/** One append-only event record (JSONL line). */
export interface SwarmEventRecord {
  /** New writes use strict store protocol 2; older logs remain byte-preserving. */
  storeVersion?: 2 | 3
  /** Replay-only original cursor when a legacy sequence collision is normalized. */
  storedSeq?: number
  seq: number
  at: number
  kind: string
  runId?: string
  taskId?: string
  data?: Record<string, unknown>
}

/** Canonical event kinds (documented vocabulary; unknown kinds are preserved on replay). */
export type SwarmEventKind =
  | 'run/created'
  | 'run/endorsed'
  | 'run/started'
  | 'run/completed'
  | 'run/failed'
  | 'run/paused'
  | 'run/resumed'
  | 'run/aborted'
  | 'run/renamed'
  | 'run/board-state'
  | 'task/started'
  | 'task/agent-started'
  | 'task/heartbeat'
  | 'task/model-fallback'
  | 'task/effort-changed'
  | 'task/review-agent'
  | 'task/recovery-started'
  | 'task/completed'
  | 'task/failed'
  | 'task/blocked'
  | 'task/unblocked'
  | 'task/nudged'
  | 'task/review-started'
  | 'task/reviewed'
  | 'duty/updated'

/** Input to SwarmService.dispatch. */
export interface DispatchInput {
  policy?: import('../policy.js').TaskPolicy
  budget?: import('../request-ledger.js').RequestBudget
  title: string
  spec: string
  tasks: TaskSpec[]
  endorse?: boolean
  parentSessionId?: string
  /** Force (true) or skip (false) the architect-review first task, overriding requireArchitectReview. */
  architectReview?: boolean
}

export interface DispatchResult {
  runId: string
  status: RunStatus
  taskCount: number
  invalid?: string[]
  /** Non-fatal notices (e.g. concurrent tasks declaring overlapping write scopes). */
  warnings?: string[]
}
