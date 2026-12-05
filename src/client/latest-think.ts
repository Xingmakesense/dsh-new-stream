/**
 * Registry of mounted reasoning blocks, used to decide which one is newest.
 *
 * The renderer mounts one reasoning block per transcript row, so "newest"
 * cannot be derived inside a block. Keys are ordered by turn, step, and block
 * index: a later turn/step always wins, and within one step the later block
 * wins. Unmounting a block removes it, which lets the previous block become
 * newest again and reopen on the next policy pass.
 */

import { useSyncExternalStore } from 'react'

/** Stable position of one reasoning block inside the transcript. */
export interface ThinkIdentity {
  /** Turn ordinal handed by the Harness. */
  turn: number
  /** Assistant step ordinal inside the turn. */
  step: number
  /** Block index inside the step's reasoning list. */
  index: number
}

const mounted = new Map<string, ThinkIdentity>()
const listeners = new Set<() => void>()
let version = 0

function keyOf(identity: ThinkIdentity): string {
  return identity.turn + ':' + identity.step + ':' + identity.index
}

function notify(): void {
  version += 1
  for (const listener of [...listeners]) listener()
}

/** Compare two identities by transcript order. */
function isAfter(left: ThinkIdentity, right: ThinkIdentity): boolean {
  if (left.turn !== right.turn) return left.turn > right.turn
  if (left.step !== right.step) return left.step > right.step
  return left.index > right.index
}

/** Key of the newest mounted block, or null when none is mounted. */
export function latestThinkKey(): string | null {
  let best: ThinkIdentity | undefined
  for (const identity of mounted.values()) {
    if (best === undefined || isAfter(identity, best)) best = identity
  }
  return best === undefined ? null : keyOf(best)
}

/**
 * Register one mounted block.
 * @param identity - block position in the transcript.
 * @returns cleanup that removes the block from the registry.
 */
export function registerThinkIdentity(identity: ThinkIdentity): () => void {
  const key = keyOf(identity)
  mounted.set(key, identity)
  notify()
  return () => {
    if (!mounted.has(key)) return
    mounted.delete(key)
    notify()
  }
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}

/**
 * Subscribe one block to its own "is newest" state.
 * @param identity - block position in the transcript.
 * @returns whether this block is currently the newest mounted one.
 */
export function useIsNewestThink(identity: ThinkIdentity): boolean {
  return useSyncExternalStore(
    subscribe,
    () => latestThinkKey() === keyOf(identity),
    () => false,
  )
}

/** Test-only reset: drop every mounted entry. */
export function resetThinkRegistry(): void {
  mounted.clear()
  notify()
}

/** Registry revision, exposed for diagnostics and tests. */
export function thinkRegistryVersion(): number {
  return version
}
