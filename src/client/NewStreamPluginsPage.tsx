/** Reuse the settings controls inside the sidebar's bundle detail page. */
import type { ReactElement } from 'react'

import type { PluginConfigViewProps } from '@deepseek-ai/dsh-client-ui-plugin-manager/client'

import { NewStreamCard, type NewStreamCardProps } from './NewStreamCard.tsx'
import { en, zh, type NewStreamLocaleKey } from './locales.ts'

/**
 * Props the renderer binds for one bundle's configuration page.
 *
 * Harness 0.2.x hands this seat the Host-owned `view`/`form` pair from the
 * plugin manager; the card keeps its own RPC-backed controller, so `form` is
 * accepted and intentionally unused.
 */
export interface NewStreamPluginsPageProps extends NewStreamCardProps, PluginConfigViewProps {}

/**
 * Locale reader for the no-framework path: the offline verifier renders this
 * component directly, and the slot binding supplies `t` everywhere else.
 */
function fallbackTranslator(key: NewStreamLocaleKey): string {
  const englishDocument = typeof document !== 'undefined'
    && document.documentElement.lang.toLowerCase().startsWith('en')
  return (englishDocument ? en : zh)[key]
}

/** Render the expanded form; the Harness page supplies its own heading. */
export function NewStreamPluginsPage(props: NewStreamPluginsPageProps): ReactElement {
  if (props.view === 'summary') {
    const t = typeof props.t === 'function' ? props.t : fallbackTranslator
    return <>{t('description')}</>
  }
  return <NewStreamCard {...props} variant="page" />
}
