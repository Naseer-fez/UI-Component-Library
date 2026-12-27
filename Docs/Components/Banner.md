# Banner

`UI.createBanner(variant, attributes)` — Status notification banner with organic SVG artwork, oval icon badge, light/dark themes, animations, and dismissible close button. Returns a **DOM element** by default (pass `reference: false` for `ComponentReference`).

## Quick Start

```js
import { UI } from './UI.js';

UI.createBanner('success', {
  content: 'Your changes have been saved.',
  theme: 'light',
});
```

## Variants

| Variant | ARIA Role | Description |
|---|---|---|
| `success` | `status` | Green palette with checkmark badge (default) |
| `failure` | `alert` | Red palette with warning triangle badge |
| `pending` | `status` | Blue palette with clock badge |
| `pause` | `status` | Yellow palette with pause bars badge |

## Attributes

| Attribute | Type | Description |
|---|---|---|
| `content` / `text` | `string \| object \| array` | Text, DOM Node, `ComponentReference`, component config (defaults to `text`), or array |
| `theme` | `'light' \| 'dark'` | Color theme (default `'light'`) |
| `animation` | `'pop' \| 'none'` | Entrance/exit animation preset (default `'pop'`) |
| `closable` | `boolean` | Shows dismiss button (default `true`) |
| `onClose` | `function` | Callback invoked with `ComponentReference` on close |
| `interactive` | `boolean` | Enables press interaction styling (default `true`) |
| `disabled` | `boolean` | Disables press and close interactions |
| `dimensions` | `object` | `{ width, height }` mapped to `--fw-banner-width` / `--fw-banner-height` |
| `behaviour` | `object` | Supports `{ animation }` fallback |
| `fitToContainer` | `boolean` | Auto-scales content text to fit message box (default `true`) |
| `minFontSize` | `number` | Lower bound in px for auto-fit (default `10`) |
| `identifiers`, `css`, `className`, `ariaLabel`, `events` | `object \| string` | Standard `BaseComponent` options (`events.close` also fires on close) |
| `reference` | `boolean` | Pass `false` to return `ComponentReference` |

## Reference Methods

Pass `reference: false` to receive a `ComponentReference`:

- `setTheme(theme)` — switches `'light'` or `'dark'` live.
- `getTheme()` — returns active theme string.
- `setContent(content)` — replaces banner content and re-fits text.
- `setAnimation(animation)` — switches `'pop'` or `'none'`.
- `close()` — triggers `onClose`/`fw:close` event, animates out, and calls `destroy()`.

## Practical Examples

```js
// Live status banner transitioning from pending -> success
const banner = UI.createBanner('pending', {
  content: 'Uploading files...',
  theme: 'dark',
  closable: true,
  onClose: () => console.log('Banner dismissed'),
  reference: false,
});

setTimeout(() => {
  banner.setContent('Upload complete!');
  banner.setTheme('light');
}, 1500);
```
