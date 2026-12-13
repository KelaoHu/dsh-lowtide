/**
 * Cross-generation compatibility layer for the DSH host surfaces this plugin
 * touches.
 *
 * dsh-lowtide supports DSH 0.2.2-rc.3…0.2.2 and 0.3.x from one build. Five
 * host APIs changed shape between those lines, and every one of them is
 * funnelled through this module so the rest of the host half never has to
 * guess which generation it runs on. Probes are structural (does the accessor
 * exist?) instead of version-string comparisons: a prerelease comparison
 * (`0.3.0-rc.1` vs `0.3.0`) is exactly the kind of check that silently rots.
 *
 * Changed surfaces, as verified against DSH 0.3.0-rc.1:
 *   - `ctx.permissionPresets.names` is gone; `catalog().options` replaces it.
 *   - `installModelSelection` lost its second `ref` argument.
 *   - `@deepseek-ai/dsh-agent-presets` (the package providing the types for
 *     `ctx.agentPresets`) no longer exists; the service does.
 *   - `Agent.cancel` takes a structured `AgentCancelCause` instead of a bare
 *     reason string.
 *   - `Workspace.attachSession` is no longer listed on the registry service.
 */
import { installModelSelection } from '@deepseek-ai/dsh-agent'
import type { Agent } from '@deepseek-ai/dsh-agent'
import type { Context } from '@deepseek-ai/cordis'

/** The preset catalog the 0.3.x permission-presets service exposes. */
interface PresetCatalogLike {
  readonly options?: ReadonlyArray<{ readonly value?: string }>
}

/** Both generations of the permission-presets read surface in one shape. */
interface PresetServiceLike {
  readonly names?: readonly string[]
  catalog?(): PresetCatalogLike
}

/** Ids the service derives itself; they are never configured presets. */
const RESERVED_PRESETS: ReadonlySet<string> = new Set(['custom', 'auto'])

/**
 * Configured permission-preset names.
 *
 * 0.2.x answers from the `names` accessor; 0.3.x answers from the catalog and
 * derives the same list. A host that answers neither (or throws while
 * answering) yields an empty list, which callers treat as "cannot validate
 * the name" — the pre-existing behaviour for an unknown host generation.
 */
export function presetNames(ctx: Context): readonly string[] {
  const service = (ctx as unknown as { permissionPresets?: PresetServiceLike }).permissionPresets
  if (service === undefined) return []
  try {
    // A throwing accessor must not hide the catalog, so probe it separately.
    try {
      if (Array.isArray(service.names)) return service.names
    } catch {
      // Not a host generation with `names`; fall through to the catalog.
    }
    const options = service.catalog?.().options
    if (!Array.isArray(options)) return []
    return options
      .map((option) => option?.value)
      .filter((value): value is string => typeof value === 'string' && value !== '' && !RESERVED_PRESETS.has(value))
  } catch {
    return []
  }
}

/** `installModelSelection` after the 0.3.x signature change. */
type InstallModelSelection = (agentCtx: Context, ref?: unknown) => unknown

/**
 * Install the batch model selection into an Agent's setup scope.
 *
 * 0.2.x needs the `{ current, assembled }` ref to route the Agent's requests
 * at the batch model; 0.3.x accepts only the context, keeps the route from
 * `agentOptions` (which every caller here already passes) and uses the call
 * for its model-switch notice. Passing the ref to the newer signature is
 * harmless, so one call shape serves both.
 */
export function installModelSelectionCompat(
  agentCtx: Context,
  selection: unknown,
  install: InstallModelSelection = installModelSelection as unknown as InstallModelSelection,
): void {
  install(agentCtx, {
    current: selection,
    assembled: undefined,
  })
}

/** The `agentPresets` service, typed structurally so no removed package is imported. */
interface AgentPresetsLike {
  mount?(agentCtx: Context, id?: string): Promise<unknown>
}

/**
 * Mount the deployment's agent preset onto one Agent's context.
 *
 * 0.2.x and 0.3.x both expose `agentPresets.mount`, but the package that used
 * to declare the service type is gone in 0.3.x, so the lookup is structural.
 * A failure is reported and swallowed: an Agent without its preset is still a
 * usable Agent, and a task that already ran must not be thrown away because
 * composition could not be replayed.
 */
export async function mountAgentPreset(ctx: Context, agentCtx: Context): Promise<boolean> {
  const service = (ctx as unknown as { agentPresets?: AgentPresetsLike }).agentPresets
  if (typeof service?.mount !== 'function') {
    console.warn('[lowtide] agentPresets service unavailable — the task Agent runs without a mounted preset')
    return false
  }
  try {
    await service.mount(agentCtx)
    return true
  } catch (error) {
    console.warn('[lowtide] agent preset mount failed — the task Agent runs without a mounted preset:', error)
    return false
  }
}

/** `Agent.cancel` in both generations. */
interface CancelableAgent {
  cancel(cause: unknown): void
}

/**
 * Cancel one Agent run for a lowtide reason.
 *
 * 0.3.x wants a structured `{ kind, reason }` cause; 0.2.x takes the bare
 * reason. The structured form is attempted first and a throw falls back to
 * the legacy form, so neither host is guessed at.
 */
export function cancelAgent(agent: Agent, reason: string): void {
  const cancel = (agent as unknown as Partial<CancelableAgent>).cancel
  if (typeof cancel !== 'function') return
  try {
    cancel.call(agent, { kind: 'hook', reason })
    return
  } catch {
    // Legacy hosts reject the structured cause; fall through.
  }
  try {
    cancel.call(agent, reason)
  } catch (error) {
    console.warn('[lowtide] agent cancel failed:', error)
  }
}

/** The part of a workspace entity this plugin uses. */
export interface WorkspaceLike {
  readonly path?: string
  attachSession?(sessionId: string): Promise<void> | void
}

/**
 * Attach a session to a workspace when the host still offers the operation.
 *
 * 0.2.x resolves the workspace entity with `attachSession`; 0.3.x no longer
 * lists it on the registry's service contract. When it is missing the session
 * simply stays grouped by its recorded `cwd`, which is what the newer host
 * matches on, so the task still lands in the right place.
 */
export async function attachWorkspaceSession(
  entity: WorkspaceLike | undefined,
  sessionId: string,
): Promise<boolean> {
  const attach = entity?.attachSession
  if (typeof attach !== 'function') {
    console.info(`[lowtide] workspace attach unavailable on this host — session ${sessionId} groups by cwd`)
    return false
  }
  try {
    await attach.call(entity, sessionId)
    return true
  } catch (error) {
    console.error(`[lowtide] workspace attach failed for session ${sessionId}:`, error)
    return false
  }
}
