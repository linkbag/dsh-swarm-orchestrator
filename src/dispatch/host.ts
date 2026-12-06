import { randomUUID } from 'node:crypto'
import type { SpawnDeps } from './spawn.js'

type Request = Parameters<SpawnDeps['start']>[0]
type Run = Awaited<ReturnType<SpawnDeps['start']>>
type ActivationRequest = Omit<Request, 'toolFilter' | 'persona' | 'label'> & {
  childId: string; provider: 'spawn'; delivery: 'caller'; label: string
}
export interface HostSubagents {
  startActivation?(request: ActivationRequest): Promise<Omit<Run, 'id'> & { childId: string }>
  start?(provider: 'spawn', request: Request): Promise<Run>
}

/** Select one host contract before starting. A failed start must never launch a second child. */
export async function startHostChild(host: HostSubagents | undefined, request: Request, reserve?: (id: string) => void): Promise<Run> {
  if (host?.startActivation !== undefined) {
    const { persona, toolFilter, ...spec } = request
    if (toolFilter !== undefined) {
      throw new Error('This DSH host requires tool restrictions in an agent preset. Configure a restricted preset for the role before removing its legacy toolFilter.')
    }
    const childId = randomUUID()
    reserve?.(childId)
    const activation = await host.startActivation({
      ...spec, provider: 'spawn', delivery: 'caller', label: spec.label ?? 'Swarm task', childId,
      prompt: persona ? [{ type: 'text', text: persona }, ...spec.prompt] : spec.prompt,
    })
    if (activation.childId !== childId) {
      await activation.dispose()
      throw new Error('DSH returned a different child identity than the one reserved for this task')
    }
    return { id: childId, result: activation.result, dispose: () => activation.dispose() }
  }
  if (host?.start !== undefined) {
    if (request.agentPreset !== undefined) throw new Error('This DSH host does not support swarm role agent presets')
    return host.start('spawn', request)
  }
  throw new Error('subagents service unavailable in this host (spawn provider not mounted or incompatible)')
}
