<!-- parable:beautified -->
<div align="center">

<h1>Longwave</h1>

<p><strong>Climate analytics — a procedural three.js data globe + warming stripes.</strong></p>

<p>
  <a href="https://bswxyz.github.io/longwave-climate/"><img alt="Live demo" src="https://img.shields.io/badge/demo-live-8b5cf6?style=flat-square&labelColor=1a1a1a"></a>
  <img alt="Family" src="https://img.shields.io/badge/family-Parable-ec4899?style=flat-square&labelColor=1a1a1a">
  <img alt="Stack" src="https://img.shields.io/badge/stack-HTML%2FJS-f5a623?style=flat-square&labelColor=1a1a1a">
  <a href="LICENSE"><img alt="MIT License" src="https://img.shields.io/badge/license-MIT-22c55e?style=flat-square&labelColor=1a1a1a"></a>
</p>

<p>
  <a href="https://bswxyz.github.io/longwave-climate/"><b>Live demo</b></a>
  &nbsp;·&nbsp;
  <a href="https://bswxyz.github.io/longwave-climate/guide/">Build notes</a>
  &nbsp;·&nbsp;
  <a href="https://parable-three.vercel.app/templates">More templates</a>
</p>

<a href="https://bswxyz.github.io/longwave-climate/">
  <img src=".github/preview.jpg" alt="Longwave — live preview" width="100%">
</a>

</div>

**Use this template** — copy the source into a new project:

```bash
npx degit bswxyz/longwave-climate my-app
```



A climate-data & satellite-imagery analytics landing site with a working, procedural **three.js data globe**
and an animated **warming-stripes** chart — part of the [Parable 25 design showcase](https://parable-three.vercel.app).

---

## The concept

Longwave turns satellite imagery and the major climate reanalyses into decision-ready analytics — temperature
anomaly, emissions, ice loss and heat risk — rendered as one instrument for analysts, insurers and governments.
The pitch is restraint, not alarm: an earth-observation console where the planet is a queryable time series.
The site sells that in the first screen — a rotating data globe with a live headline metric (`+1.28 °C`), a
layer panel that composites sensors onto the render, and a 45-year warming-stripes chart you can scrub.

## Design system

- **Palette (observatory):**
  `--bg:#07090d` near-black · `--panel:#0e1319` instrument surface · `--panel-2:#121821` ·
  `--ink:#e6ebf0` cold white · `--dim:#8b97a5` · `--faint:#515c68` · `--amber:#ff9e2c` heat accent ·
  `--hot:#ff5e3a` extreme · `--cool:#3aa0ff` baseline/cold · `--cool-deep:#2b6fb0` ·
  `--line:rgba(230,235,240,.09)`.
  A **two-pole diverging scale** (cool baseline → amber → hot extreme) is the core idea — the same ramp colors
  the globe nodes, the legend, the warming stripes and the scrubber, so one key reads across every visualisation.
- **Type:** `Space Grotesk` (geometric display + big numerals) · `Inter` (UI/body) · `Space Mono` (every
  coordinate, tick, metric and label). The mono is what makes the numbers read as instrumentation, not marketing.
- **Motion:** a signature "orbit" easing `cubic-bezier(.16,.84,.28,1)` for a slow expo settle; a clipped-line
  hero intro with staggered delays; `.reveal` scroll-ins via IntersectionObserver; animated counters; the globe's
  own auto-rotate + drag-inertia; and left-to-right stripe fill on first view.
- **Why these fit:** an analytics tool has to look calm and exact. So the identity is a cold, near-black grid with
  a single warm accent that only ever means *heat* — the data is the brightest thing on the page, and the color
  is doing information work, not decoration.

## Stack

- **Plain HTML / CSS / vanilla ES-module JS.** No framework, no bundler, no build step.
- **[three.js 0.160](https://threejs.org/)** (CDN via `importmap`) — the data globe. Imported with a **dynamic**
  `import('three')` inside the globe initialiser, so a CDN miss degrades to the SVG fallback without taking the
  rest of the page down.
- **Canvas 2D** for the warming-stripes chart; **SVG** for the no-WebGL fallback globe.
- Chosen because both signature effects are cheap and self-contained in the browser, and because the whole point
  was to prove a rich earth-observation UI needs **no image assets at all** — every pixel of the globe is math.

## Running it locally

No install. Any static server works because all paths are relative:

```bash
git clone https://github.com/bswxyz/longwave-climate
cd longwave-climate
python3 -m http.server 8000      # or: npx serve .
# open http://localhost:8000
```

There is nothing to build. Edit `index.html` / `styles.css` / `main.js` and refresh.

## Structure

```
index.html          the page (semantic sections; .js gate + <noscript> for progressive enhancement)
styles.css          all styling — design tokens live in :root at the very top
main.js             ES module: reveals, layer panel, warming stripes, counters, and the three.js globe
guide/index.html    the "how it was built" write-up (self-contained, styled to match)
README.md           this file
.nojekyll           tells GitHub Pages to serve files as-is
LICENSE             MIT
```

The layer/data model (`LAYERS`), the shared color `ramp()`, the procedural `landness()` land mask and the
`SERIES` warming record all live near the top of `main.js`; the globe is built in `initGlobe()`.

## Demo vs. real — what a production version would need

This is an intentionally-scoped demo. **The data is synthetic and illustrative — there is no live satellite feed,
no tile server and no backend.** What's mocked today:

- **Every number is generated, not measured.** The `+1.28 °C` anomaly, the emissions/ice/heat figures, the
  station coordinates and the 1980–2024 warming series are procedurally shaped to *look* like NOAA/Copernicus-style
  products. A real system would ingest actual reanalyses (ERA5, GISTEMP, HadCRUT) and sensor products.
- **The globe is abstract.** Continents are Gaussian blobs from a `landness()` function, not a real coastline
  raster; nodes are scattered around seed regions, not geocoded stations. Production would render real geometry
  and geolocated observations, likely as vector tiles or a WebGL map (deck.gl / MapLibre) over a true basemap.
- **No pipeline.** The "Method" section (ingest → align → model → deliver) describes what a real product does —
  orthorectification, gridding, reanalysis blending, uncertainty — none of which runs here.
- **No accounts, API, exports, alerts or payments.** A real platform needs auth, a tile/query API, region
  subscriptions, export, and an alerting layer for insurers/agencies acting on thresholds.

What's **real** and reusable as-is: the entire three.js globe (procedural landmass, heat nodes, arcs, rings,
drag-inertia, dpr cap, tab-hide pause, dispose), the canvas warming-stripes chart with scrubber/play, the shared
diverging color system, the layer-panel + legend + metric-card interaction model, and the full
responsive / reduced-motion / keyboard / progressive-enhancement layer.

## License

[MIT](LICENSE). Design & build by **Parable**. No image assets — all visuals are procedural.
