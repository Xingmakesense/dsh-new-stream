/**
 * Legacy (0.1.x) settings registry double.
 *
 * Harness 0.2.x removed the namespace registry (`ctx.settings.register`) and
 * ships `SettingsForms` instead, so the retired provider class no longer
 * exists to extend. The bridge keeps a defensive legacy branch, and this
 * double supplies the documented registry surface that branch consumes:
 * `register(ns, schema, { base })` returning a durable scope, plus the
 * `get`/`update`/`describe` reads these specs assert through.
 */

import { Service, type Context } from '@deepseek-ai/cordis'
import type { SettingsNamespace } from '@deepseek-ai/dsh-settings'
import Schema from '@deepseek-ai/schemastery'

/** One registered user section. */
interface RegisteredSection {
  readonly ns: SettingsNamespace
  readonly schema: Schema<Record<string, unknown>>
  readonly base: Record<string, unknown>
  value: Record<string, unknown>
}

/**
 * Flatten schema-backed accessors (`{ get() }`) into their values.
 * @param record - candidate section or config record.
 * @returns shallow copy with accessor members resolved.
 */
function unwrapAccessors(record: Record<string, unknown> | undefined): Record<string, unknown> {
  const out: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(record ?? {})) {
    out[key] = value !== null && typeof value === 'object' && typeof (value as { get?: unknown }).get === 'function'
      ? (value as { get(): unknown }).get()
      : value
  }
  return out
}

/** Scope handed back by {@link LegacyMemorySettings.register}. */
export interface LegacyScope {
  get(): Record<string, unknown>
  update(patch: object): Promise<void>
}

/** In-memory stand-in for the 0.1.x settings registry service. */
export class LegacyMemorySettings extends Service {
  readonly writable = true
  private readonly sections = new Map<string, RegisteredSection>()

  constructor(ctx: Context) {
    super(ctx, 'settings')
  }

  /**
   * Register one namespace and return its durable scope.
   * @param ns - namespace id.
   * @param schema - user-field schema; its defaults seed an empty section.
   * @param options - composition base resolved below the user layer.
   * @returns the read/write scope the plugin's bridge keeps.
   */
  register(
    ns: SettingsNamespace,
    schema: Schema<Record<string, unknown>>,
    options: { base?: Record<string, unknown> } = {},
  ): LegacyScope {
    const section: RegisteredSection = {
      ns,
      schema,
      base: options.base ?? {},
      value: {},
    }
    this.sections.set(String(ns), section)
    return {
      get: () => this.resolve(String(ns)),
      update: async (patch: object) => { await this.update(String(ns), patch) },
    }
  }

  /** Resolved section: schema defaults, then the composition base, then the user layer. */
  get(ns: SettingsNamespace | string): Record<string, unknown> {
    return this.resolve(String(ns))
  }

  /** Validate and merge one user patch, mirroring the registry's own rejection rules. */
  async update(ns: SettingsNamespace | string, patch: object): Promise<void> {
    const section = this.sections.get(String(ns))
    if (section === undefined) throw new Error(`settings namespace "${String(ns)}" is not registered`)
    const merged = { ...section.value, ...patch as Record<string, unknown> }
    // The schema validates the merged user layer; an invalid patch throws.
    section.schema(merged)
    section.value = merged
  }

  /** One descriptor per registered namespace, as the registry reported them. */
  describe(): Array<{ ns: string }> {
    return [...this.sections.keys()].map(ns => ({ ns }))
  }

  private resolve(ns: string): Record<string, unknown> {
    const section = this.sections.get(ns)
    if (section === undefined) throw new Error(`settings namespace "${ns}" is not registered`)
    // schemastery 3.19 hands back schema-backed accessors for values a cordis
    // plugin config declared; the real registry unwraps them, so do the same on
    // both the input and the result and let validation see plain values.
    const input = { ...unwrapAccessors(section.base), ...unwrapAccessors(section.value) }
    return unwrapAccessors(section.schema(input) as Record<string, unknown>)
  }
}
