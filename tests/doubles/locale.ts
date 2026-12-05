/**
 * Test double for the browser LocaleRuntime bundle.
 *
 * Provides registration, locale selection, and namespace-bound translation
 * lookup; missing keys fall through unchanged, which is the contract the
 * renderer's layered translator relies on.
 */

type Dictionaries = Record<string, Record<string, string>>

export class LocaleRuntime {
  private readonly dictionaries = new Map<string, Dictionaries>()
  private current = 'en'

  constructor(_ctx?: unknown) {}

  register(namespace: string, dicts: Dictionaries): () => void {
    this.dictionaries.set(namespace, dicts)
    return () => { this.dictionaries.delete(namespace) }
  }

  setLocale(locale: string): void {
    this.current = locale
  }

  get locale(): string {
    return this.current
  }

  bind(namespace: string): (key: string, params?: Record<string, unknown>) => string {
    return (key, params) => {
      const value = this.dictionaries.get(namespace)?.[this.current]?.[key]
      if (value === undefined) return key
      if (params === undefined) return value
      return value.replace(/\{(\w+)\}/g, (_, name: string) => {
        const replacement = params[name]
        return replacement === undefined ? '{' + name + '}' : String(replacement)
      })
    }
  }
}
