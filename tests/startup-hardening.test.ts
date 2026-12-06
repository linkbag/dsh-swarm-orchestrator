import { afterEach, describe, expect, it, vi } from 'vitest'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { constants as zstd, zstdCompressSync } from 'node:zlib'
import { randomBytes } from 'node:crypto'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Context } from '@deepseek-ai/cordis'
import * as swarmPlugin from '../src/index.js'

const dirs: string[] = []
const contexts: Context[] = []
afterEach(() => {
  for (const ctx of contexts.splice(0)) ctx.registry.delete(swarmPlugin)
  for (const dir of dirs.splice(0)) {
    expect(dir.startsWith(join(tmpdir(), 'swarm-startup-hardening-'))).toBe(true)
    rmSync(dir, { recursive: true, force: true })
  }
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
})

describe('service startup publication', () => {
  it.each(['session.v4.jsonl.zstd', 'session.v3.jsonl.zstd', 'session.jsonl.zstd'])('resolves an idle workspace from %s with a separate swarm storage directory', async filename => {
    const dir = mkdtempSync(join(tmpdir(), 'swarm-startup-hardening-'))
    dirs.push(dir)
    vi.stubEnv('DSH_HOME', dir)
    const session = join(dir, 'sessions', 'workspace-group', 'chat-1')
    mkdirSync(session, { recursive: true })
    writeFileSync(join(session, filename), Buffer.concat([
      zstdCompressSync(Buffer.from(JSON.stringify({ type: 'session', id: 'chat-1', cwd: dir }) + '\n'), {
        params: { [zstd.ZSTD_c_checksumFlag]: 1 },
      }),
      zstdCompressSync(randomBytes(128 * 1024)),
    ]))
    const ctx = new Context()
    contexts.push(ctx)
    await ctx.plugin(swarmPlugin, { storageDir: join(dir, 'custom-store') })
    const service = ctx.get('swarm')
    expect(service?.resolveSessionWorkspace('chat-1')).toBe(dir)
    const truncated = zstdCompressSync(Buffer.from(JSON.stringify({ cwd: dir })), {
      params: { [zstd.ZSTD_c_checksumFlag]: 1 },
    }).subarray(0, -1)
    writeFileSync(join(session, filename), truncated)
    expect(service?.resolveSessionWorkspace('chat-1')).toBeUndefined()
  })

  it('reads a multi-block session header and refuses a reserved block type', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'swarm-startup-hardening-'))
    dirs.push(dir)
    vi.stubEnv('DSH_HOME', dir)
    const session = join(dir, 'sessions', 'group', 'sample')
    mkdirSync(session, { recursive: true })
    const file = join(session, 'session.v4.jsonl.zstd')
    const first = Buffer.from('{"cwd":')
    const last = Buffer.from('"/example"}\n')
    const frame = Buffer.concat([
      Buffer.from([0x28, 0xb5, 0x2f, 0xfd, 0x20, first.length + last.length]),
      Buffer.from([first.length << 3, 0, 0]), first,
      Buffer.from([(last.length << 3) | 1, 0, 0]), last,
    ])
    writeFileSync(file, Buffer.concat([frame, Buffer.from([0x28, 0xb5])]))
    const ctx = new Context()
    contexts.push(ctx)
    await ctx.plugin(swarmPlugin, { storageDir: join(dir, 'swarm') })
    const service = ctx.get('swarm')
    expect(service?.resolveSessionWorkspace('sample')).toBe('/example')
    frame[6] |= 6 // Reserved block type in an otherwise valid header.
    writeFileSync(file, frame)
    expect(service?.resolveSessionWorkspace('sample')).toBeUndefined()
  })

  it.each(['events.jsonl', 'runtime.json', 'duty-table.json'])('does not publish a half-initialized service when %s is refused', async (file) => {
    const dir = mkdtempSync(join(tmpdir(), 'swarm-startup-hardening-'))
    dirs.push(dir)
    writeFileSync(join(dir, file), 'complete but corrupt input\n', 'utf8')
    const ctx = new Context()
    contexts.push(ctx)
    await ctx.plugin(swarmPlugin, { storageDir: dir })
    expect(ctx.get('swarm')).toBeUndefined()
  })

  it('refuses a valid envelope whose payload cannot be replayed before publication', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'swarm-startup-hardening-'))
    dirs.push(dir)
    writeFileSync(join(dir, 'events.jsonl'), `${JSON.stringify({
      seq: 1, at: 1, kind: 'run/created', runId: 'r', data: { tasks: [null] },
    })}\n`, 'utf8')
    const ctx = new Context()
    contexts.push(ctx)
    await ctx.plugin(swarmPlugin, { storageDir: dir })
    expect(ctx.get('swarm')).toBeUndefined()
  })

  it('publishes a service with a usable projection of valid loaded history', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'swarm-startup-hardening-'))
    dirs.push(dir)
    writeFileSync(join(dir, 'events.jsonl'), `${JSON.stringify({
      seq: 1, at: 1, kind: 'run/created', runId: 'r', data: { title: 'Loaded run', tasks: [{ id: 'a' }] },
    })}\n`, 'utf8')
    const ctx = new Context()
    contexts.push(ctx)
    await ctx.plugin(swarmPlugin, { storageDir: dir })
    const service = ctx.get('swarm')
    expect(service).toBeDefined()
    expect(service?.snapshot().runs[0]).toMatchObject({ id: 'r', title: 'Loaded run', status: 'planning' })
  })
})
