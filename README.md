<p align="center">
  <img src="public/favicon.svg" alt="Digital Bubble Wrap" width="128" height="128" />
</p>

<h1 align="center">Digital Bubble Wrap</h1>

<p align="center">
  Endlessly satisfying bubble popping in your browser.
</p>

<p align="center">
  <strong>Tap. Pop. Repeat.</strong>
</p>

---

Colourful bubbles float gently across a dark canvas, bouncing off one another and the edges of the screen. Tap or click a bubble and it pops with a crisp, randomly synthesised snap — every pop sounds a little different, but always satisfying. Popped bubbles are replaced by new ones that inflate smoothly into view, giving you an infinite sheet of digital bubble wrap.

## Features

- **Pop!** — tap any bubble to pop it with a satisfying sound and burst animation
- **Procedural audio** — each pop is uniquely synthesised (filtered noise + sine transient + low thump) via Web Audio API
- **Elastic physics** — bubbles bounce off walls and each other with mass-proportional responses
- **Infinite wrap** — popped bubbles respawn with a smooth inflate animation
- **Installable PWA** — works offline, add it to your home screen on any device
- **Responsive** — fills the full viewport on desktop and mobile alike

## Getting Started

```bash
npm install
npm run dev
```

Open [http://localhost:5173/digital-bubble-wrap/](http://localhost:5173/digital-bubble-wrap/) in your browser.

### Production build

```bash
npm run build
npm run preview
```

## How It Works

### Bubble Engine — `src/particles.js`

The simulation runs on an HTML Canvas. Each frame:

1. **Move** — every bubble advances by its velocity vector
2. **Wall bounce** — bubbles reflect off screen edges
3. **Collision** — an O(n²) pair check resolves overlaps with separation impulses weighted by mass (`radius²`)
4. **Pop animation** — popping bubbles expand and fade with burst fragments over 250 ms
5. **Respawn** — finished pops are replaced by new bubbles that grow in with an ease-out-back curve
6. **Draw** — each bubble is rendered as a translucent radial gradient with a specular highlight and rim

### Audio — `src/audio.js`

Sound is generated entirely in the browser with the Web Audio API — no audio files. Each pop layers three components:

1. **Filtered noise burst** (30–70 ms) — bandpass-filtered white noise for the main snap
2. **Sine click** — a short, pitch-dropping sine wave for the initial transient
3. **Low thump** — a sub-bass sine sweep for subtle body

All parameters (cutoff, Q, pitch, duration, volume) are randomised within pleasing ranges so every pop sounds unique.

### App Shell — `src/App.jsx`

A single React component wires the canvas, the animation loop (with delta-time), pointer events, and a mute toggle. Audio auto-initialises on the first tap to satisfy browser autoplay policies.

### PWA — `vite.config.js`

`vite-plugin-pwa` generates the web manifest and a Workbox service worker that precaches all build assets, enabling full offline use after the first visit.

## Deployment

Push to `main` and the included GitHub Actions workflow (`.github/workflows/deploy.yml`) builds and deploys to GitHub Pages automatically.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| UI | React 19 + HTML Canvas |
| Audio | Web Audio API |
| Build | Vite |
| PWA | vite-plugin-pwa + Workbox |
| Deploy | GitHub Pages + Actions |

## License

MIT
