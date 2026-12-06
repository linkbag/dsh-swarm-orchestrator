import { describe, expect, it, vi } from 'vitest'
import { startHostChild, type HostSubagents } from '../src/dispatch/host.js'
import type { SpawnDeps } from '../src/dispatch/spawn.js'
import { swarmPath } from '../client/board-store.js'
import { registerSwarmTools } from '../src/tools/index.js'

function request(): Parameters<SpawnDeps['start']>[0] {
  return {
    parent: {} as never, signal: new AbortController().signal, label: 'swarm:sum',
    prompt: [{ type: 'text', text: 'Add 17 and 25' }], persona: 'Answer briefly.',
    agentOptions: { provider: 'ollama', model: 'qwen4:laptop', maxTokens: 256 }, maxDepth: 1,
  }
}

describe('DSH activation and model routing', () => {
  it('reserves identity before the first request and delivers the exact activation back to its caller', async () => {
    const reserved = vi.fn()
    const dispose = vi.fn(async () => {})
    const answer = { stopReason: 'completed', output: [{ type: 'text', text: '42' }] }
    const original = request()
    const host: HostSubagents = {
      startActivation: async spec => {
        expect(reserved).toHaveBeenCalledExactlyOnceWith(spec.childId)
        expect(spec).toMatchObject({ provider: 'spawn', delivery: 'caller', agentOptions: original.agentOptions,
          agentPreset: 'restricted', maxDepth: 1, prompt: [{ type: 'text', text: original.persona }, ...original.prompt] })
        expect(spec.signal).toBe(original.signal)
        expect(spec).not.toHaveProperty('persona')
        return { childId: spec.childId, result: Promise.resolve(answer), dispose }
      },
    }
    const run = await startHostChild(host, { ...original, agentPreset: 'restricted' }, reserved)
    expect(run.id).toBe(reserved.mock.calls[0][0])
    await expect(run.result).resolves.toEqual(answer)
    await run.dispose()
    expect(dispose).toHaveBeenCalledTimes(1)
  })

  it('never drops a legacy filter or retries a failed activation through a second API', async () => {
    const host = { startActivation: vi.fn().mockRejectedValue(new Error('creation refused')), start: vi.fn() }
    await expect(startHostChild(host, { ...request(), toolFilter: { allow: ['read_file'] } })).rejects.toThrow('tool restrictions')
    expect(host.startActivation).not.toHaveBeenCalled()
    await expect(startHostChild(host, request())).rejects.toThrow('creation refused')
    expect(host.start).not.toHaveBeenCalled()
    await expect(startHostChild({ start: host.start }, { ...request(), agentPreset: 'restricted' })).rejects.toThrow('agent presets')
  })

  it('disposes an activation that violates its reserved identity', async () => {
    const dispose = vi.fn(async () => {})
    const host: HostSubagents = { startActivation: async () => ({ childId: 'different', dispose, result: Promise.resolve({ stopReason: 'aborted', output: [] }) }) }
    await expect(startHostChild(host, request())).rejects.toThrow('identity')
    expect(dispose).toHaveBeenCalledTimes(1)
  })

  it.each(['action', 'board', 'events', 'workspace'] as const)('keeps %s under the DSH public mount', endpoint => {
    expect(swarmPath(endpoint, 'https://example.test/ui/?chat=123')).toBe('/ui/swarm/' + endpoint)
    expect(swarmPath(endpoint, 'https://example.test/')).toBe('/swarm/' + endpoint)
  })

  it('rolls back earlier model tools when a later registration fails', () => {
    const removed: number[] = []
    let count = 0
    const tools = { register() {
      const id = ++count
      if (id === 4) throw new Error('registration refused')
      return () => { removed.push(id) }
    } }
    expect(() => registerSwarmTools({ get: () => tools } as never, {} as never)).toThrow('registration refused')
    expect(removed).toEqual([3, 2, 1])
  })
})
