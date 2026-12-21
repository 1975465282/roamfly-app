// True only for the GitHub Pages static build (VITE_STATIC_DEMO=1).
// GitHub Pages cannot run server.js (FlyAI CLI / 12306 / weather proxies), so the page falls back to
// sample flight pricing, build-time FlyAI POIs for six cities, and climate references.
export const STATIC_DEMO = import.meta.env.VITE_STATIC_DEMO === '1'
