<p align="center"><img src="public/icon-512.png" width="120" alt="logo" /></p>

# ISS Wave · 对空间站挥手

[中文](README_ZH.md)

The ISS, China's Tiangong station, or the Hubble telescope — which one flies over your head next? Pick a city or use your location, preview the pass in a night-sky dome, follow it with your phone compass, and wave. No account, no analytics. The interface is in Chinese.

Live: https://iss-wave.pages.dev

## Features

- **Three targets**: ISS, Tiangong and Hubble, with next-pass sorting by countdown and peak elevation; low-elevation passes are flagged as hard to observe
- **Night-sky dome**: starfield, horizon silhouette, glowing trajectory arc and a draggable compass ribbon
- **Countdown & guidance**: big rolling countdown, look-up guidance with azimuth, phone-compass following during the pass
- **Wave together**: a global wave counter (Cloudflare Pages Functions + D1) with particle animation
- **World orbit map**: dot-matrix ground track with drag and pinch zoom
- **Pass diary**: log the passes you have seen, per target

## Tech

Vue 3 + TypeScript + Vite, satellite.js (SGP4) orbit propagation, TLE data from CelesTrak with mirror and bundled fallbacks. Deployed on Cloudflare Pages; push to `main` auto-deploys.

## Development

```bash
npm ci
npm run dev
npm run build   # output in dist/
```

Standalone Vite has no Pages Functions, so waves use the device counter locally.

## License

[MIT](LICENSE)
