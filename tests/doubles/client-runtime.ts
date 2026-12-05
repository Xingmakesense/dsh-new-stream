/**
 * Test double for the browser client-runtime bundle.
 *
 * The published Harness client packages are prebuilt module-loader bundles and
 * cannot be imported in jsdom without the host loader. This file supplies the
 * two runtime exports these suites consume: a small Cordis-backed SlotRegistry
 * service and the snapshot store factory. Registrations and slot injections
 * are effects of the caller's fiber, mirroring the production registry, so a
 * plugin unload removes its entries and restores wrapped components.
 */

import { Service, type Context } from '@deepseek-ai/cordis'

export interface SnapshotStoreLike<T> {
  getSnapshot(): T
  subscribe(listener: (state: T) => void): () => void
  update(mutator: (draft: T) => void): void
  set(next: T): void
}

export function createSnapshotStore<T extends object>(init: T): SnapshotStoreLike<T> {
  let state = init
  const listeners = new Set<(state: T) => void>()
  return {
    getSnapshot: () => state,
    subscribe: listener => {
      listeners.add(listener)
      return () => { listeners.delete(listener) }
    },
    update: mutator => {
      const draft = Object.create(
        Object.getPrototypeOf(state),
        Object.getOwnPropertyDescriptors(state),
      ) as T
      mutator(draft)
      state = draft
      for (const listener of [...listeners]) listener(state)
    },
    set: next => {
      state = next
      for (const listener of [...listeners]) listener(state)
    },
  }
}

interface SlotEntry {
  options: Record<string, unknown>
  component: unknown
  inject: () => unknown
  dispose: () => void
}

function disposeNothing(): void {}

/**
 * Cordis service exposing the slot registry as `ctx.slots`.
 *
 * Exported as a class (not a bare installer) so suites can name the type the
 * install produces, and so it mounts the same way the renderer's own service
 * does: `ctx.plugin(SlotRegistry)`.
 */
export class SlotRegistry extends Service {
  private readonly entriesBySlot = new Map<string, SlotEntry[]>()
  private readonly declared = new Set<string>()
  private readonly pending = new Map<string, Set<() => void>>()

  constructor(ctx: Context) {
    super(ctx, 'slots')
  }

  private declare(name: string): void {
    this.declared.add(name)
    const callbacks = this.pending.get(name)
    if (callbacks === undefined) return
    this.pending.delete(name)
    for (const callback of callbacks) callback()
  }

  register(options: Record<string, unknown>, component: unknown): () => void {
    const name = options.name
    if (typeof name !== 'string' || name.length === 0) {
      throw new Error('slot registration requires a name')
    }
    this.declare(name)
    const children = options.children
    if (children !== null && typeof children === 'object') {
      for (const key of Object.keys(children)) this.declare(key)
    }
    const injectOption = options.inject
    const entry: SlotEntry = {
      options,
      component,
      inject: typeof injectOption === 'function' ? injectOption as () => unknown : () => ({}),
      dispose: disposeNothing,
    }
    // The production registry owns entries with the caller's fiber effect, so
    // unloading the plugin removes its rows.
    const owner = this.ctx
    const dispose = owner.effect(() => {
      const list = this.entriesBySlot.get(name) ?? []
      list.push(entry)
      this.entriesBySlot.set(name, list)
      this.emit(name)
      return () => {
        const current = this.entriesBySlot.get(name)
        if (current === undefined) return
        const index = current.indexOf(entry)
        if (index >= 0) current.splice(index, 1)
        this.emit(name)
      }
    }, 'slots.register(' + name + ')')
    return () => { void dispose() }
  }

  entries(name: string): SlotEntry[] {
    return [...(this.entriesBySlot.get(name) ?? [])]
  }

  inject(name: string, callback: () => unknown): () => void {
    const owner = this.ctx
    const run = (): void => {
      owner.effect(() => {
        const result = callback()
        return typeof result === 'function' ? result as () => void : disposeNothing
      }, 'slots.inject(' + name + ')')
    }
    if (this.declared.has(name)) {
      run()
      return disposeNothing
    }
    const callbacks = this.pending.get(name) ?? new Set<() => void>()
    callbacks.add(run)
    this.pending.set(name, callbacks)
    return () => { callbacks.delete(run) }
  }

  private emit(name: string): void {
    try {
      this.ctx.emit('slots/changed', name)
    } catch {
      // Events are best-effort in the test double.
    }
  }
}


