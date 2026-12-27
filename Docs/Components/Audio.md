# Audio

`UI.createAudio(variant, attributes)` — Native HTML `<audio>` wrapper extending `BaseMedia` with playback controls, existing `<audio>` adoption, and `ShapedAudio`. Returns a **DOM element** by default (pass `reference: false` for `ComponentReference`).

## Quick Start

```js
import { UI } from './UI.js';

UI.createAudio('default', {
  src: '/media/track.mp3',
  controls: true,
});
```

## Variants / Shapes

- **Named variants:** `default`, `raw`, `audio`
- **`allowedShapes`:** `'*'` — any shape in `ShapeRegistry` mounts via `ShapedAudio`.

## Attributes

| Attribute | Type | Description |
|---|---|---|
| `src` | `string` | Audio source URL |
| `controls` | `boolean` | Shows browser controls (default `true`) |
| `autoplay`, `loop`, `muted` | `boolean` | Standard HTML `<audio>` boolean attributes |
| `preload`, `crossOrigin` | `string` | Preload and CORS attributes |
| `volume` | `number` | Volume clamped to `[0, 1]` |
| `element` / `target` | `string \| HTMLElement` | Adopt an existing `<audio>` element |
| `htmlAttributes` / `attrs` | `object` | Arbitrary HTML attributes |
| `dimensions`, `behaviour` | `object` | CSS sizing and optional interactive motion |
| `shape`, `fill`, `stroke`, `shadow` | `string \| object` | `ShapedAudio` surface options |
| `identifiers`, `css`, `className`, `ariaLabel`, `events` | `object \| string` | Standard `BaseComponent` options |
| `reference` | `boolean` | Pass `false` to return `ComponentReference` |

## Reference Methods

Pass `reference: false` to receive a `ComponentReference`:

- `getMediaElement()` — returns the native `<audio>`.
- `getSrc()` / `setSrc(src)` (chainable).
- `play()` / `pause()` (chainable) / `isPaused()`.
- `setMuted(muted)` / `setVolume(volume)` (chainable).
- `setDimensions(dims)`, `setBehaviour(behaviour)`.

## Practical Examples

```js
const audio = UI.createAudio('default', {
  src: '/media/chime.wav',
  controls: false,
  reference: false,
});
audio.setVolume(0.7).play();
```
