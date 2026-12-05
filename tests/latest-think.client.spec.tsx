/** Newest-only reasoning disclosure and its transcript registry. */

import { cleanup, fireEvent, render, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { TypewriterAssistantNodeView } from '../src/client/TypewriterAssistantNodeView.tsx'
import {
  latestThinkKey,
  registerThinkIdentity,
  resetThinkRegistry,
} from '../src/client/latest-think.ts'

type ViewProps = Parameters<typeof TypewriterAssistantNodeView>[0]

function blockProps(turn: number, step: number, running = false): ViewProps {
  return {
    node: {
      kind: 'assistant-step',
      location: {
        kind: 'step',
        turn: { status: running ? 'open' : 'closed', turn },
        step: { status: running ? 'open' : 'closed' },
      },
      data: {
        status: running ? 'running' : 'settled',
        blocks: [{ kind: 'reasoning', text: 'reasoning ' + turn + ':' + step }],
        turn,
        step,
        time: 0,
      },
    },
    useTurnData: () => undefined,
    openFile: () => {},
    fileMentions: () => undefined,
    t: (key: string) => key,
    controlScroll: false,
    motionPreference: 'force-reduced',
    thinkFold: { running: 'expanded', settled: 'collapsed', height: 'limited' },
    thinkKeepNewest: true,
  } as unknown as ViewProps
}

function disclosure(root: ParentNode, index: number): HTMLElement {
  const rows = root.querySelectorAll('[data-variant="think"] [data-disclosure-row]')
  const row = rows[index]
  if (!(row instanceof HTMLElement)) throw new Error('missing disclosure ' + index)
  return row
}

function expanded(row: HTMLElement): string | null {
  return row.getAttribute('aria-expanded')
}

afterEach(() => {
  cleanup()
  resetThinkRegistry()
})

describe('latest think registry', () => {
  it('orders blocks by turn, step, and index and removes them on cleanup', () => {
    expect(latestThinkKey()).toBeNull()
    const a = registerThinkIdentity({ turn: 1, step: 2, index: 0 })
    expect(latestThinkKey()).toBe('1:2:0')
    const b = registerThinkIdentity({ turn: 2, step: 1, index: 0 })
    expect(latestThinkKey()).toBe('2:1:0')
    const c = registerThinkIdentity({ turn: 2, step: 1, index: 1 })
    expect(latestThinkKey()).toBe('2:1:1')
    c()
    expect(latestThinkKey()).toBe('2:1:0')
    b()
    expect(latestThinkKey()).toBe('1:2:0')
    a()
    expect(latestThinkKey()).toBeNull()
  })
})

describe('newest-only disclosure', () => {
  it('keeps only the newest settled block expanded', async () => {
    const view = render(
      <>
        <TypewriterAssistantNodeView {...blockProps(1, 1)} />
        <TypewriterAssistantNodeView {...blockProps(2, 1)} />
      </>,
    )

    await waitFor(() => {
      expect(expanded(disclosure(view.container, 0))).toBe('false')
      expect(expanded(disclosure(view.container, 1))).toBe('true')
    })
  })

  it('keeps a manually opened older block open when a newer one appears', async () => {
    const view = render(
      <>
        <TypewriterAssistantNodeView {...blockProps(1, 1)} />
        <TypewriterAssistantNodeView {...blockProps(2, 1)} />
      </>,
    )
    await waitFor(() => expect(expanded(disclosure(view.container, 0))).toBe('false'))

    fireEvent.click(disclosure(view.container, 0))
    await waitFor(() => expect(expanded(disclosure(view.container, 0))).toBe('true'))

    view.rerender(
      <>
        <TypewriterAssistantNodeView {...blockProps(1, 1)} />
        <TypewriterAssistantNodeView {...blockProps(2, 1)} />
        <TypewriterAssistantNodeView {...blockProps(3, 1)} />
      </>,
    )

    await waitFor(() => {
      expect(expanded(disclosure(view.container, 0))).toBe('true')
      expect(expanded(disclosure(view.container, 1))).toBe('false')
      expect(expanded(disclosure(view.container, 2))).toBe('true')
    })
  })

  it('keeps a manually closed newest block closed', async () => {
    const view = render(
      <>
        <TypewriterAssistantNodeView {...blockProps(1, 1)} />
        <TypewriterAssistantNodeView {...blockProps(2, 1)} />
      </>,
    )
    await waitFor(() => expect(expanded(disclosure(view.container, 1))).toBe('true'))

    fireEvent.click(disclosure(view.container, 1))
    await waitFor(() => expect(expanded(disclosure(view.container, 1))).toBe('false'))

    view.rerender(
      <>
        <TypewriterAssistantNodeView {...blockProps(1, 1)} />
        <TypewriterAssistantNodeView {...blockProps(2, 1)} />
      </>,
    )
    expect(expanded(disclosure(view.container, 1))).toBe('false')
  })

  it('reopens the previous block when the newest unmounts', async () => {
    const view = render(
      <>
        <TypewriterAssistantNodeView {...blockProps(1, 1)} />
        <TypewriterAssistantNodeView {...blockProps(2, 1)} />
      </>,
    )
    await waitFor(() => expect(expanded(disclosure(view.container, 1))).toBe('true'))

    view.rerender(<TypewriterAssistantNodeView {...blockProps(1, 1)} />)
    await waitFor(() => expect(expanded(disclosure(view.container, 0))).toBe('true'))
  })
})