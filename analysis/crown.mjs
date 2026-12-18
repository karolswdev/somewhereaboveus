// Capture the Crown stills.   node analysis/crown.mjs <before|after> [id[:view] ...]
// Needs this checkout served by `npm run dev -- --port 5191 --strictPort`
// (or PORT=...). For `before`, serve a checkout of cf66fd6 that carries this
// branch's analysis/check.html, and point PORT at it. Views live in
// analysis/crown/views.mjs; stills land in analysis/qa/crown/<folder>/.
await import('./crown/shots.mjs')
