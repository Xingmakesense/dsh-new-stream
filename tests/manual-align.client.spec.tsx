/** Instant composer alignment used when a reasoning block is manually collapsed. */

import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  MANUAL_ALIGN_EVENT,
  alignConversationToComposer,
  composerClearance,
} from '../src/client/teleprompterGlide.ts'

interface RectInput {
  top: number
  bottom: number
}

function rect({ top, bottom }: RectInput): DOMRect {
  return {
    top,
    bottom,
    left: 0,
    right: 0,
    width: 0,
    height: bottom - top,
    x: 0,
    y: top,
    toJSON: () => ({}),
  } as DOMRect
}

function bench(options: { composer?: boolean; clientHeight?: number; scrollHeight?: number } = {}) {
  const port = document.createElement('div')
  port.setAttribute('data-conversation-scroll', '')
  const flow = document.createElement('div')
  flow.setAttribute('data-chat-flow', '')
  port.appendChild(flow)
  const think = document.createElement('div')
  flow.appendChild(think)
  let composer: HTMLElement | null = null
  if (options.composer !== false) {
    composer = document.createElement('div')
    composer.setAttribute('data-composer-seat', '')
    port.appendChild(composer)
  }
  document.body.appendChild(port)

  Object.defineProperty(port, 'clientHeight', { value: options.clientHeight ?? 500, configurable: true })
  Object.defineProperty(port, 'scrollHeight', { value: options.scrollHeight ?? 2000, configurable: true })
  Object.defineProperty(port, 'scrollTop', { value: 1200, writable: true, configurable: true })
  port.getBoundingClientRect = () => rect({ top: 0, bottom: 500 })
  if (composer !== null) composer.getBoundingClientRect = () => rect({ top: 420, bottom: 500 })
  return { port, flow, think }
}

afterEach(() => {
  document.body.replaceChildren()
})

describe('composer alignment', () => {
  it('measures the composer overlay height', () => {
    const { port } = bench()
    expect(composerClearance(port)).toBe(80)
  })

  it('retires owned space, pads by the clearance, and lands on the floor', () => {
    const { port, flow, think } = bench()
    const seen: Array<{ atBottom: boolean; clearance: number }> = []
    document.addEventListener(MANUAL_ALIGN_EVENT, event => {
      seen.push((event as CustomEvent<{ atBottom: boolean; clearance: number }>).detail)
    }, { once: true })

    expect(alignConversationToComposer(think, true)).toBe(true)
    expect(port.scrollTop).toBe(1500)
    expect(flow.style.paddingBottom).toBe('80px')
    expect(seen).toEqual([{ atBottom: true, clearance: 80 }])
  })

  it('does nothing when the reader was not at the floor', () => {
    const { port, flow, think } = bench()
    const listener = vi.fn()
    document.addEventListener(MANUAL_ALIGN_EVENT, listener, { once: true })

    expect(alignConversationToComposer(think, false)).toBe(false)
    expect(port.scrollTop).toBe(1200)
    expect(flow.style.paddingBottom).toBe('')
    expect(listener).not.toHaveBeenCalled()
  })

  it('clears fabricated clearance when the composer is absent', () => {
    const { port, flow, think } = bench({ composer: false })
    expect(composerClearance(port)).toBe(0)
    expect(alignConversationToComposer(think, true)).toBe(true)
    expect(flow.style.paddingBottom).toBe('')
    expect(port.scrollTop).toBe(1500)
  })
})
