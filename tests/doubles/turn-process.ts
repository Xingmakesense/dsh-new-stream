/**
 * Turn-process fold fixtures.
 *
 * Harness 0.2.x publishes a complete {@link TurnProcessSpec} on the owner
 * props (Turn, anchors, counts) instead of the two-field projection the
 * earlier kernel handed over, so suites build one through these factories
 * rather than repeating every field at each call site.
 */

import type {
  TurnProcessOwnerProps,
  TurnProcessSpec,
} from '@deepseek-ai/dsh-client-ui-chat/client'

/**
 * Build one complete Turn-process specification.
 * @param overrides - fields this case cares about; the rest stay inert.
 * @returns the specification the seat would publish.
 */
export function turnProcessSpec(overrides: Partial<TurnProcessSpec> = {}): TurnProcessSpec {
  return {
    turn: 1,
    controlAnchorSeq: 0,
    processStartSeq: 0,
    answerAnchorSeq: null,
    answerStep: 1,
    inlineReasoning: true,
    messageCount: 0,
    toolCallCount: 0,
    subagentCount: 0,
    ...overrides,
  }
}

/** Options accepted by {@link turnProcessFace}. */
export interface TurnProcessFaceOptions {
  spec?: Partial<TurnProcessSpec>
  foldable?: boolean
  open?: boolean
  hasContent?: boolean
  setOpen?: (open: boolean) => void
}

/**
 * Build the owner-props face one assistant row receives for a projected Turn.
 * @param options - fold state and specification overrides.
 * @returns complete owner props for the renderer.
 */
export function turnProcessFace(options: TurnProcessFaceOptions = {}): TurnProcessOwnerProps {
  return {
    hasContent: options.hasContent ?? true,
    spec: turnProcessSpec(options.spec),
    foldable: options.foldable ?? true,
    open: options.open ?? false,
    setOpen: options.setOpen ?? (() => {}),
  }
}
