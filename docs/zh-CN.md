# dsh-swarm-orchestrator

[English](https://github.com/linkbag/dsh-swarm-orchestrator/blob/main/README.md) · 简体中文 · [npm](https://www.npmjs.com/package/dsh-swarm-orchestrator) · [更新日志](https://github.com/linkbag/dsh-swarm-orchestrator/blob/main/CHANGELOG.md)

在 [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) 中组建多智能体团队。把目标拆成任务，让互不依赖的任务并行执行，验收通过后再启动下游任务。打开 **Swarm** 标签页，就能看到谁在执行、用的是哪个模型，以及哪些环节需要你决定。

**0.6.41** 同步更新了中英文指南，npm 安装包也包含本文件。模型选择与重试规则沿用 0.6.40 的实现。

[安装](#安装或升级) · [限定服务商](#让所有角色只用一家服务商) · [处理 HTTP 429](#处理-http-429) · [恢复存储](#恢复被锁定的存储) · [配置](#web-配置)

## 安装或升级

Swarm 运行在 DSH 的 Web 进程中，沿用发起会话的权限。请先准备好 DSH 的 web 配置，并在 DSH 中配置至少一个模型。插件支持 DSH 0.3.0 候选版本，包括 0.3.0-rc.3。

升级前，等正在执行的任务结束，停止 Web 服务，备份 Swarm 存储目录。然后在平时启动 DSH 的环境中依次执行以下命令。

```sh
npx @deepseek-ai/dsh plugin --profile web add dsh-swarm-orchestrator@0.6.41
npx @deepseek-ai/dsh web
```

如果已全局安装 DSH，可将 `npx @deepseek-ai/dsh` 换成 `dsh`。如果使用本地源码链接，请保留链接并[从源码构建](#本地开发)。遇到端口 3080 被占用（`EADDRINUSE`）时，先查看占用端口的进程。如果已有 DSH 实例，可直接使用，或等任务结束后再停止并重启。

刷新浏览器，在聊天中打开 **Swarm**。排查版本差异时，先确定要查的是哪一处。

| 想查看的版本 | 查看方法 |
| --- | --- |
| 当前 npm 注册表中的最新版本 | `npm view dsh-swarm-orchestrator version` |
| 本地源码版本 | 在仓库根目录执行 `npm pkg get version` |
| 当前 DSH 进程实际加载的版本 | 重启 DSH 后查看 Swarm 看板顶部的版本号 |

## 让所有角色只用一家服务商

**所有工作区共用一份分工表。** 四个内置角色最初都没有指定模型，回退链也为空。升级会保留已保存的分工表。更换主模型后，原来的回退模型可能仍在列表中。

1. 打开 **Swarm → 分工表**。如果已锁定，先取消勾选锁定选项，点击 **保存分工表**，再编辑。缺少服务商时，先在 **设置 → 模型** 中添加，然后回到分工表点击 **刷新目录**。
2. 如果只想使用 DeepSeek，请为**每个参与角色**选择 **DeepSeek API** 下的模型，包括自定义角色和评审角色。核对模型名称和服务商。
3. 点击 **移除**，清空每个角色的 **回退链**。跨服务商回退会消耗另一家服务商的额度。**思考等级** 中的 `max` 表示推理强度。
4. 勾选 **锁定角色表，强制使用已指定的模型及其回退链**，点击 **保存分工表**。恢复运行前，打开排队中的任务，核对 **下次使用的模型**。

| 角色 | 职责 |
| --- | --- |
| `architect` 架构师 | 审阅方案，把计划交给执行者 |
| `builder` 构建者 | 完成并验证单项任务 |
| `integrator` 集成者 | 在前置任务通过验收后整合成果 |
| `reviewer` 评审者 | 对照任务要求检查结果 |

锁定后，已指定主模型的角色会优先使用分工表中的模型及其回退链，已有任务也适用。未锁定时，任务单独指定的模型可以优先。没有主模型且回退链为空的角色仍可能沿用派发时的模型。Swarm 会检查能追踪到的子代理请求，包括评审请求。其他聊天、未追踪的调用和适配器内部的重试不在检查范围内。

如果需要混用多家服务商，只保留愿意使用的回退模型。各角色还能单独设置并发上限、思考等级阶梯、角色说明和 DSH 代理预设。使用托管子代理的 DSH 版本时，请先把旧版 `toolFilter` 限制迁移到 DSH 代理预设中。

<details>
<summary>查看多服务商分工表示例</summary>

<img width="1141" height="455" alt="分工表中各角色分别使用不同模型的示例" src="https://github.com/user-attachments/assets/5ffa8013-1d48-4a96-bea8-720e8a1caa90" />

</details>

## 发起一次运行

在 DSH 聊天中输入以下命令，就能按先规划、后执行的顺序完成任务。

```text
/swarm 检查 README.md 中的链接，汇总失效的链接
```

架构师先制定计划，有写入权限时会保存到 `PLAN.md`，随后构建者执行计划。该快捷命令会请求立即启动。如需每次都由人工放行，请设置 `requireManualEndorsement: true`。

要让多个任务**并行执行**，可以在聊天中请代理调用 `swarm_dispatch`。试试下面的提示词。

> 用 Swarm 检查这个仓库。让两名构建者分别核查安装步骤和配置示例，两人都完成后由集成者汇总问题，再由评审者核实报告。启动前先让我看计划。

核对任务依赖后，在等待确认的计划上点击 **放行并启动**。工具派发默认等待放行，除非请求中明确传入 `endorse: true` 且当前配置允许。任务图中没有架构师时，Swarm 默认会补上架构师任务。有写入权限时，新增的架构师使用 `PLAN-<runId>.md`，只读环境下则在会话中交接计划。单次派发可以设置 `architectReview: false` 跳过自动添加。

- **看板** 显示排队、执行和完成情况。点击任务查看进展记录、历次尝试、验收依据与评审结果。
- **流程** 展示可并行的任务和阻塞后续步骤的依赖。从 **本工作区** 切换到 **全部** 可查看其他工作区的运行。无法识别当前工作区时，Swarm 会显示所有工作区。
- 在聊天中输入 `/swarm` 查看待处理事项，或用 `/swarm status <runId>` 查询一次运行。结束后，请对照实际文件与测试结果核实最终报告。

<img width="1059" height="475" alt="Swarm 展示一次运行中各项任务的进度和依赖" src="https://github.com/user-attachments/assets/f52b26ae-2c24-49d0-b713-1b584f92c043" />

## 处理 HTTP 429

**QUOTA** 表示模型调用因额度问题暂停。短时间内请求过多也可能收到 HTTP 429。重试前，请在任务详情中查看错误分类、服务商和模型。

1. 查看 **上次构建代理**，确认上次尝试使用了哪个模型。如果调用了订阅已过期的服务商，请先[移除该回退模型并锁定分工表](#让所有角色只用一家服务商)。如果目标服务商的额度确实已用尽，请先处理账户或预算问题。
2. 核对 **下次使用的模型**。这里预览的是下一次尝试的模型。服务商仍有误时，请检查任务所属角色、分工表锁定状态和任务单独指定的模型。
3. 对每个因额度问题暂停的任务点击 **重试任务**。如果整次运行仍处于暂停状态，再点击 **恢复**。核对新一轮实际使用的模型。同一批次中因暂停而取消的任务会在清理结束后重新排队。下游任务会等到前置任务通过验收、原有写入操作结束后再执行。

自动重试可能按顺序切换回退模型和思考等级。手动重试和因暂停而重新排队的任务从当前主模型和初始思考等级开始。重试上限和服务商指定的等待时间仍然有效。如果收到 HTTP 409，请刷新任务，核对当前尝试后再操作。

## 验收与评审

`swarm_dispatch` 请求包含 `title`、`spec` 和 `tasks`。用 `blockedBy` 指定前置任务 ID，用 `reviewBy` 指定评审角色。下例要求生成结构化文件，并由人工验收。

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

- **文件验收** 默认使用 `advisory`，发现问题时给出警告。设为 `required` 后，文件缺失或产物不符合要求会暂停验收。可检查大小、结构、键名、记录数和 SHA-256。内容是否正确仍需判断。
- **命令验收** 要求 `evidence.commands` 中的命令成功退出。失败或超时后，Swarm 会单独复查一次命令。再次失败则等待人工处理。请选择可安全重复执行的命令。
- **评审** 默认为 `warn`，无法评审或用尽评审次数时会标明情况。`strict` 会将未解决的评审交给人工处理，`off` 跳过评审。`reviewGate: "human"` 要求在看板上作出决定。
- **写入范围与费用** 需要另行管理。`writes` 可提示范围重叠，代理仍可写入 DSH 权限允许的其他位置。目前不支持严格隔离或强制预算上限。请求计数仅覆盖可观察到的调用，令牌用量和费用估算可能不完整。

## Web 配置

Web 安装包会自动添加 `swarm` 配置项。需要调整时，在 `$DSH_HOME/profiles/web/cordis.patch.yml` 中按该 ID 合并要修改的字段即可。以下是通过安装包新建配置后实际生效的默认值。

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

在 **分工表 → 运行时调优** 中调整的参数立即生效，并保存到 `runtime.json`。重启后，这些值仍优先于配置文件。直接修改配置文件后请重启 DSH。

- **并发与内存** 默认每次运行最多同时执行 5 个任务代理，所有运行合计上限为 100。代理共用主进程内存。深度为 2 时，任务可以委派给辅助代理。辅助代理不计入全局上限，也不会出现在看板或受超时监控。设为 1 可禁止继续委派。
- **超时** 有两种计时方式。有新进展会重置 `spawnTimeoutSeconds`，各角色可单独设置。`maxAttemptSeconds` 则限制包含评审在内的单次尝试时长，心跳无法延长。设为 0 可关闭对应计时器。
- **重试** 默认从等待 5 秒开始。30 秒内失败 3 次会触发 60 秒冷却。将 `workspaceRunPolicy` 设为 `block` 可阻止在同一工作区同时发起多次运行，设为 `off` 则关闭提示。

### 可选的本地 Ollama 模型

将 `ollama` 合并到现有的 `llm-pi-ai` 服务商配置中，保留其他服务商。把 `<model-id>` 换成 `ollama list` 列出的模型名称，并按实际部署调整上下文窗口和输出上限。示例中的占位请求头仅供本机回环地址使用。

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

重启 DSH，刷新目录，选择 **Local model**。如果希望所有模型调用都留在本机，请按[限定服务商的步骤](#让所有角色只用一家服务商)配置每个参与角色。

## 恢复被锁定的存储

**HTTP 503 · Swarm storage is locked** 表示 Swarm 无法安全地打开日志进行写入。同一存储目录同一时间只能由一个主进程写入。默认目录为 `$DSH_HOME/storages/swarm/`。

1. 查看主进程日志和 `storageDir` 指向的目录。如果已有进程持有该目录，请使用已有实例。仅凭锁文件的时间或进程号无法确认原写入进程已经停止。
2. 如需恢复，请确认**所有写入进程都已退出**。无法确认时，请保留锁文件。停止写入后备份整个目录，包括 `events.jsonl`、`duty-table.json` 和已有的 `runtime.json`。
3. 仅在确认锁已失效后，才将 `events.jsonl.owner` 移到备份位置。只启动一个实例，检查看板和已保存的分工表。保留原始事件日志。

新写入使用存储协议 3。请勿用不兼容的旧版本打开已升级的存储。在 Windows 本地文件系统上，可设置 `windowsDeleteOwnerOnClose: true`。支持该功能的 Node 版本会在最后一个句柄关闭时释放新建的锁文件，已有锁文件不受影响。

## 工具与开发

| 工具 | 用途 |
| --- | --- |
| `swarm_dispatch` | 提交任务依赖图 |
| `swarm_status` / `swarm_wait` | 查看进展，或使用 `afterSeq` 游标等待更新 |
| `swarm_retry` / `swarm_interrupt` | 重新安排暂停的任务，或中断正在执行的任务并重新排队 |
| `swarm_complete` | 记录在外部完成的工作，仍须满足验收要求 |
| `swarm_report` | 由受追踪的子代理向自己的任务提交进展 |

重试、中断和外部完成工具要求使用发起会话及当前任务的身份信息。看板通过已认证的 `/swarm/health`、`/swarm/board`、`/swarm/workspace`、`/swarm/events` 和 `/swarm/action` 接口运行。`WorkItemCoordinator` 与 `EventWorkItemCheckpoints` 支持逐项协调并持久化进度。

### 本地开发

```sh
pnpm install --frozen-lockfile
npm run build
npm run typecheck
npm run verify:build
npm test
```

测试前先完整构建，生成 `lib/` 和记录服务端与客户端文件摘要的构建清单。只有当 `DSH_SWARM_LIVE_STORAGE` 和 `DSH_SWARM_LIVE_SETTINGS` 指向隔离的测试数据时，才可设置 `DSH_SWARM_LIVE_TESTS=1` 启用实机测试。

如需从 GitHub 安装，执行 `dsh plugin --profile web add github:linkbag/dsh-swarm-orchestrator#v0.6.41`。如果 pnpm 提示需要构建权限，请先审阅源码，再将提示中的准确包名添加到该配置目录的 `pnpm-workspace.yaml` 的 `allowBuilds` 下。npm 包已预先构建。

[MIT 许可证](https://github.com/linkbag/dsh-swarm-orchestrator/blob/main/LICENSE) © linkbag
