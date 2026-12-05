/** Behavior of the reasoning fold policy that replaced the three switches. */

import { describe, expect, it } from 'vitest'
import {
  DEFAULT_THINK_FOLD,
  foldStateFor,
  isFoldHeight,
  isFoldOverride,
  isFoldState,
  resolveThinkOpen,
  type ThinkFoldPolicy,
} from '../src/fold-policy.ts'

function policy(running: 'expanded' | 'collapsed', settled: 'expanded' | 'collapsed'): ThinkFoldPolicy {
  return { running, settled, height: 'limited' }
}

describe('fold policy', () => {
  it('answers each phase from its own field', () => {
    expect(foldStateFor(policy('expanded', 'collapsed'), true)).toBe('expanded')
    expect(foldStateFor(policy('expanded', 'collapsed'), false)).toBe('collapsed')
    expect(foldStateFor(policy('collapsed', 'expanded'), true)).toBe('collapsed')
    expect(foldStateFor(policy('collapsed', 'expanded'), false)).toBe('expanded')
    expect(foldStateFor(policy('expanded', 'expanded'), false)).toBe('expanded')
    expect(foldStateFor(policy('collapsed', 'collapsed'), true)).toBe('collapsed')
  })

  it('keeps the defaults of the three switches it replaced', () => {
    // auto-expand on, keep-after-settle off, height limit on.
    expect(DEFAULT_THINK_FOLD).toEqual({
      running: 'expanded',
      settled: 'collapsed',
      height: 'limited',
    })
  })

  it('accepts only the declared states', () => {
    expect(isFoldState('expanded')).toBe(true)
    expect(isFoldState('collapsed')).toBe(true)
    expect(isFoldState('manual')).toBe(false)
    expect(isFoldState(true)).toBe(false)
    expect(isFoldState(undefined)).toBe(false)
  })

  it('accepts only the declared Turn overrides', () => {
    expect(isFoldOverride('follow')).toBe(true)
    expect(isFoldOverride('expanded')).toBe(true)
    expect(isFoldOverride('collapsed')).toBe(true)
    expect(isFoldOverride('open')).toBe(false)
    expect(isFoldOverride(null)).toBe(false)
  })

  it('accepts only the declared heights', () => {
    expect(isFoldHeight('limited')).toBe(true)
    expect(isFoldHeight('full')).toBe(true)
    expect(isFoldHeight('auto')).toBe(false)
    expect(isFoldHeight(null)).toBe(false)
  })
})

describe('newest-only reasoning policy', () => {
  const base = {
    running: false,
    isLatest: false,
    manual: null,
    keepNewest: true,
    thinkRunning: 'expanded' as const,
    thinkSettled: 'collapsed' as const,
  }

  it('keeps only the newest settled block open', () => {
    expect(resolveThinkOpen({ ...base, isLatest: true })).toBe(true)
    expect(resolveThinkOpen({ ...base, isLatest: false })).toBe(false)
  })

  it('opens the streaming block according to the running policy', () => {
    expect(resolveThinkOpen({ ...base, running: true, isLatest: true })).toBe(true)
    expect(resolveThinkOpen({ ...base, running: true, isLatest: false })).toBe(true)
    expect(resolveThinkOpen({ ...base, running: true, thinkRunning: 'collapsed' })).toBe(false)
  })

  it('lets a manual open keep an older block expanded', () => {
    expect(resolveThinkOpen({ ...base, isLatest: false, manual: 'open' })).toBe(true)
  })

  it('lets a manual close keep the newest block collapsed', () => {
    expect(resolveThinkOpen({ ...base, isLatest: true, manual: 'closed' })).toBe(false)
  })

  it('falls back to the phase policy when newest-only is off', () => {
    expect(resolveThinkOpen({ ...base, isLatest: false, keepNewest: false })).toBe(false)
    expect(resolveThinkOpen({ ...base, isLatest: true, keepNewest: false, thinkSettled: 'expanded' })).toBe(true)
  })
})
