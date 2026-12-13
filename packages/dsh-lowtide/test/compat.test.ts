/**
 * Cross-generation compatibility probes (src/compat.ts).
 *
 * Each case pins one of the five surfaces that changed between DSH 0.2.x and
 * 0.3.x, exercised in BOTH generations so a future host release cannot quietly
 * pick one branch and drop the other.
 */
import { describe, expect, it, vi } from 'vitest'
import {
  attachWorkspaceSession,
  cancelAgent,
  installModelSelectionCompat,
  mountAgentPreset,
  presetNames,
} from '../src/compat.ts'

function ctxWith(permissionPresets: unknown): Parameters<typeof presetNames>[0] {
  return { permissionPresets } as unknown as Parameters<typeof presetNames>[0]
}

describe('presetNames', () => {
  it('reads the 0.2.x `names` accessor', () => {
    expect(presetNames(ctxWith({ names: ['read-only', 'workspace-write', 'lt-standard'] }))).toEqual([
      'read-only',
      'workspace-write',
      'lt-standard',
    ])
  })

  it('derives the same list from the 0.3.x catalog and drops reserved ids', () => {
    const ctx = ctxWith({
      catalog: () => ({
        options: [
          { value: 'custom', name: 'Custom' },
          { value: 'read-only', name: 'Read only' },
          { value: 'lt-trusted', name: 'Lowtide trusted' },
          { value: 'auto', name: 'Auto' },
          { name: 'broken' },
        ],
      }),
    })
    expect(presetNames(ctx)).toEqual(['read-only', 'lt-trusted'])
  })

  it('falls back to the catalog when the `names` accessor throws', () => {
    const ctx = ctxWith({
      get names(): readonly string[] {
        throw new Error('removed in 0.3.x')
      },
      catalog: () => ({ options: [{ value: 'lt-readonly' }] }),
    })
    expect(presetNames(ctx)).toEqual(['lt-readonly'])
  })

  it('returns an empty list when the host offers neither surface', () => {
    expect(presetNames(ctxWith(undefined))).toEqual([])
    expect(presetNames(ctxWith({}))).toEqual([])
    expect(presetNames(ctxWith({ catalog: () => { throw new Error('boom') } }))).toEqual([])
  })
})

describe('installModelSelectionCompat', () => {
  it('always passes the {current, assembled} ref (needed by 0.2.x, ignored by 0.3.x)', () => {
    const install = vi.fn()
    const agentCtx = {} as Parameters<typeof installModelSelectionCompat>[0]
    installModelSelectionCompat(agentCtx, { provider: 'p', model: 'm' }, install)
    expect(install).toHaveBeenCalledTimes(1)
    expect(install).toHaveBeenCalledWith(agentCtx, {
      current: { provider: 'p', model: 'm' },
      assembled: undefined,
    })
  })
})

describe('mountAgentPreset', () => {
  it('mounts onto the agent context when the service is present', async () => {
    const mount = vi.fn(async () => ({}))
    const ctx = { agentPresets: { mount } } as unknown as Parameters<typeof mountAgentPreset>[0]
    const agentCtx = {} as Parameters<typeof mountAgentPreset>[1]
    await expect(mountAgentPreset(ctx, agentCtx)).resolves.toBe(true)
    expect(mount).toHaveBeenCalledWith(agentCtx)
  })

  it('degrades instead of throwing when the service or its mount is missing', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const agentCtx = {} as Parameters<typeof mountAgentPreset>[1]
    await expect(mountAgentPreset({} as Parameters<typeof mountAgentPreset>[0], agentCtx)).resolves.toBe(false)
    await expect(
      mountAgentPreset({ agentPresets: {} } as unknown as Parameters<typeof mountAgentPreset>[0], agentCtx),
    ).resolves.toBe(false)
    warn.mockRestore()
  })

  it('swallows a mount failure so a finished task is not discarded', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const ctx = { agentPresets: { mount: async () => { throw new Error('nope') } } } as unknown as Parameters<
      typeof mountAgentPreset
    >[0]
    await expect(mountAgentPreset(ctx, {} as Parameters<typeof mountAgentPreset>[1])).resolves.toBe(false)
    warn.mockRestore()
  })
})

describe('cancelAgent', () => {
  it('prefers the 0.3.x structured cause', () => {
    const cancel = vi.fn()
    cancelAgent({ cancel } as unknown as Parameters<typeof cancelAgent>[0], 'lt-timeout')
    expect(cancel).toHaveBeenCalledTimes(1)
    expect(cancel).toHaveBeenCalledWith({ kind: 'hook', reason: 'lt-timeout' })
  })

  it('falls back to the legacy bare reason when the structured cause throws', () => {
    const cancel = vi.fn((cause: unknown) => {
      if (typeof cause !== 'string') throw new TypeError('cause must be a string')
    })
    cancelAgent({ cancel } as unknown as Parameters<typeof cancelAgent>[0], 'lt-timeout')
    expect(cancel).toHaveBeenCalledTimes(2)
    expect(cancel).toHaveBeenLastCalledWith('lt-timeout')
  })

  it('never throws when the agent cannot cancel', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    expect(() => cancelAgent({} as unknown as Parameters<typeof cancelAgent>[0], 'lt-timeout')).not.toThrow()
    expect(() =>
      cancelAgent(
        { cancel: () => { throw new Error('both forms rejected') } } as unknown as Parameters<typeof cancelAgent>[0],
        'lt-timeout',
      ),
    ).not.toThrow()
    warn.mockRestore()
  })
})

describe('attachWorkspaceSession', () => {
  it('attaches when the host still exposes attachSession', async () => {
    const attachSession = vi.fn(async () => {})
    await expect(attachWorkspaceSession({ path: 'w', attachSession }, 'session-1')).resolves.toBe(true)
    expect(attachSession).toHaveBeenCalledWith('session-1')
  })

  it('reports an unavailable attach instead of failing the task', async () => {
    const info = vi.spyOn(console, 'info').mockImplementation(() => {})
    await expect(attachWorkspaceSession({ path: 'w' }, 'session-1')).resolves.toBe(false)
    await expect(attachWorkspaceSession(undefined, 'session-1')).resolves.toBe(false)
    info.mockRestore()
  })

  it('reports a rejected attach instead of throwing', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const entity = { attachSession: async () => { throw new Error('gone') } }
    await expect(attachWorkspaceSession(entity, 'session-1')).resolves.toBe(false)
    error.mockRestore()
  })
})
