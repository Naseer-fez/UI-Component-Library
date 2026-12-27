# Video

`UI.createVideo(variant, attributes)` — Native HTML `<video>` wrapper extending `BaseMedia` with playback controls, `poster`, `playsInline`, existing `<video>` adoption, and `ShapedVideo`. Returns a **DOM element** by default (pass `reference: false` for `ComponentReference`).

## Quick Start

```js
import { UI } from './UI.js';

UI.createVideo('default', {
  src: '/media/intro.mp4',
  poster: '/media/poster.jpg',
  controls: true,
  dimensions: { width: 480 },
});
```

## Variants / Shapes

- **Named variants:** `default`, `raw`, `video`
- **`allowedShapes`:** `'*'` — any shape in `ShapeRegistry` mounts via `ShapedVideo`.

## Attributes

| Attribute | Type | Description |
|---|---|---|
| `src` | `string` | Video source URL |
| `poster` | `string` | Poster image URL |
| `controls` | `boolean` | Shows browser controls (default `true`) |
| `autoplay`, `loop`, `muted`, `playsInline` | `boolean` | Standard HTML `<video>` boolean attributes |
| `preload`, `crossOrigin` | `string` | Preload and CORS attributes |
| `volume` | `number` | Volume clamped to `[0, 1]` |
| `width`, `height` | `number \| string` | Native `<video>` dimensions |
| `element` / `target` | `string \| HTMLElement` | Adopt an existing `<video>` element |
| `htmlAttributes` / `attrs` | `object` | Arbitrary HTML attributes |
| `dimensions`, `behaviour` | `object` | CSS sizing and optional interactive motion |
| `shape`, `fill`, `stroke`, `shadow` | `string \| object` | `ShapedVideo` surface options |
| `identifiers`, `css`, `className`, `ariaLabel`, `events` | `object \| string` | Standard `BaseComponent` options |
| `reference` | `boolean` | Pass `false` to return `ComponentReference` |

## Reference Methods

Pass `reference: false` to receive a `ComponentReference`:

- `getMediaElement()` — returns the native `<video>`.
- `getSrc()` / `setSrc(src)` (chainable).
- `play()` / `pause()` (chainable) / `isPaused()`.
- `setMuted(muted)` / `setVolume(volume)` (chainable).
- `setDimensions(dims)`, `setBehaviour(behaviour)`.

## Practical Examples

```js
const player = UI.createVideo('default', {
  src: '/media/clip.mp4',
  muted: true,
  loop: true,
  reference: false,
});
player.setVolume(0.5).play();
```
