/**
 * Kernel compatibility for the client store engine.
 *
 * The store engine lives in the bare `@deepseek-ai/dsh-client-store`
 * module-table seed. A static top-level require kills the whole loader tree on
 * any kernel that does not ship that id, so the module is probed at runtime and
 * the plugin falls back to a local implementation when the probe misses.
 */

type ClientStoreModule = typeof import('@deepseek-ai/dsh-client-store')

export interface SnapshotStoreLike<T> {
  getSnapshot(): T
  subscribe(listener: (state: T) => void): () => void
  update(mutator: (draft: T) => void): void
  set(next: T): void
}

function fallbackSnapshotStore<T extends object>(init: T): SnapshotStoreLike<T> {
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

/**
 * Runtime require: the module-loader factory scopes its own resolver over the
 * booting kernel's table; under Node (vitest) there is no global require, so
 * fall back to `createRequire`.
 */
function pickRequire(): NodeRequire | null {
  if (typeof require === 'function') {
    try {
      return require
    } catch {
      return null
    }
  }
  if (typeof process !== 'undefined' && typeof process.getBuiltinModule === 'function') {
    try {
      const { createRequire } = process.getBuiltinModule('node:module')
      return createRequire(process.cwd() + '/package.json')
    } catch {
      return null
    }
  }
  return null
}

let clientStore: Partial<ClientStoreModule> | undefined

try {
  const req = pickRequire()
  if (req !== null) {
    try {
      clientStore = req('@deepseek-ai/dsh-client-store') as ClientStoreModule
    } catch {
      // Fallback below
    }
  }
} catch {
  // Fallback below
}

export interface SnapshotStore<T> {
  getSnapshot(): T
  subscribe(listener: () => void): () => void
  update(mutator: (draft: T) => void): void
  set(next: T): void
}

export const createSnapshotStore = (clientStore?.createSnapshotStore ?? fallbackSnapshotStore) as <T extends object>(init: T) => SnapshotStore<T>
