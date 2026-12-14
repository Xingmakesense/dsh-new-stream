# dsh-new-stream

Streaming enhancement for the DeepSeek Harness (DSH) Web client: **typewriter-style streaming, only the newest reasoning stays expanded, and collapsing a thinking block instantly aligns the reply to the composer**.

## Features

- **Typewriter streaming**: replies are revealed frame by frame; Markdown, code blocks, tables, and tool rows keep the official DSH rendering. The viewport follows with a damped spring instead of hard jumps.
- **Newest reasoning only**: the reasoning block that is still streaming stays open; superseded blocks fold back to a one-line summary. Blocks you open manually are never auto-collapsed, and a block you close manually is not reopened by policy.
- **Instant composer alignment**: manually collapsing a thinking block while at the bottom completes instantly and aligns the bottom of the reply with the top of the composer, so no large blank gap remains. If you are reading history above the floor, the view is left alone.
- **Configurable**: a settings card covers enabling, scroll ownership, smoothing preset, reasoning disclosure, logarithmic fade, and the debug panel.

## Install

1. Remove or disable any other plugin that replaces the assistant renderer to avoid competing for the same slot.
2. From a DSH checkout or anywhere the `dsh` command is available:

~~~bash
dsh plugin --profile web add <absolute-path-to-this-directory>
~~~

3. Restart the web profile and refresh the browser page.
4. Open Plugins -> dsh-new-stream and adjust the configuration card.

Uninstall with `dsh plugin --profile web remove dsh-new-stream`, then restart the profile to restore the built-in renderer.

## Reasoning policy

| Setting | Default | Meaning |
| --- | --- | --- |
| Keep only the newest reasoning open | on | The newest block stays open; older blocks fold to their summary |
| While generating | expanded | Open the block that is currently streaming |
| After reasoning ends | collapsed | Used when the newest-only policy is off |
| After a turn completes | expanded | Prevents the official turn fold from hiding the newest reasoning |

Manual choices win: a block you open is never auto-collapsed, and a block you close is never auto-reopened.

## Compatibility

- Plugin version: `0.2.2`.
- Node.js `^24.22.3` or `>=26.13.1` (for building, matching the DSH 0.3 requirement).
- DSH client: verified on `0.3.0-rc.2`. As a maintenance choice, the published manifest currently declares no DSH version gate; DSH may allow other versions to install or load, but that does not mean they are supported.
- Matching framework versions: cordis `4.2.x`, schemastery `3.20.x`; browser React / ReactDOM `19.3.x`.
- Web profile only.

## Development

~~~bash
pnpm install
pnpm typecheck
pnpm test
pnpm build
~~~

Build output goes to `lib/`.

## License

MIT. Keep the copyright and permission notice in `LICENSE` when redistributing.