<a href="https://somewhereabove.us/"><img src="docs/title.jpg" width="100%" alt="Somewhere Above — An interactive dream. Enter Skymall."></a>

<h3 align="center">The mall is closed. The escalators are still running.</h3>

<p align="center">
  <strong><a href="https://somewhereabove.us/">Play now ↗</a></strong> &nbsp; · &nbsp;
  <a href="docs/atlas.md">34 worlds</a> &nbsp; · &nbsp;
  <a href="docs/guide.md">Visitor guide</a>
</p>

Take the escalator on the right. Walk through the arch on the upper floor. On the other side, a row of amber lamps leads into a pine forest.

**Somewhere Above** is a first-person journey through 34 connected worlds. Put on headphones. The music follows you through all 114 doorways, and sometimes you can hear the next room before you see it.

Choose **Free Explore** to wander anywhere, or **Story Mode** to play *Last Call*. Somebody left a tape running in the atrium. A sound recordist needs one minute of silence. You can hear footsteps on every take. Follow the tape through 34 chapters and six decisions.

This branch is the playthrough build. The public link points to the earlier release. For a local playthrough, check out `playthrough/last-call`, run `npm ci` and `npm run dev`, then open the address Vite prints. The [visitor guide](docs/guide.md) is safe to read before playing. The [short gameplay film](docs/story-stills/encounter.mp4) shows the first handoff and choice with sound. The [production book](docs/story-production.md) and [review log](docs/story-feedback.md) include spoilers.

Walk with **WASD** and look with the mouse. On a phone, steer with your left thumb and drag to look around. In Free Explore, press **C** for Dream Drift, put your hands in your lap and see where you end up.

## Three doors left open

<p align="center">
  <a href="https://somewhereabove.us/?scene=emerge"><img src="docs/atlas/emerge.jpg" width="32%" alt="02 · Hall of Emergence"></a>
  <a href="https://somewhereabove.us/?scene=organ"><img src="docs/atlas/organ.jpg" width="32%" alt="10 · Prism Chapel"></a>
  <a href="https://somewhereabove.us/?scene=spires"><img src="docs/atlas/spires.jpg" width="32%" alt="29 · Neon Waterfall Spires &amp; Vertigo Sky-Chute"></a>
</p>

**[02 · Hall of Emergence](https://somewhereabove.us/?scene=emerge)** — Walk into the circle of robes. Stand where the two halves of the disc meet and press **E**. Keep looking up.

**[10 · Prism Chapel](https://somewhereabove.us/?scene=organ)** — Turn left and find the organ. Play **1 3 5 8**. Each note sends a different colour up the fountain.

**[29 · The Spires](https://somewhereabove.us/?scene=spires)** — Press **F**, choose **VI**, then close the Deck. Walk straight ahead until the floor gives way to 18 seconds of orange enamel, neon and cloud.

<a href="https://somewhereabove.us/?scene=spires">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="docs/crest.webp">
    <img src="docs/vertigo.webp" width="100%" alt="The full Vertigo Sky-Chute ride, from the upper terrace around the neon towers to the glowing lift in the mist">
  </picture>
</a>

<p align="center"><em>At the bottom, step into the ring of light to go back up.</em></p>

## Behind the walls

The world began with four short films. A cut could take you from a shopping gallery to a temple in a single frame. Building Skymall meant deciding what you would find if you could walk the distance between those frames.

- **The architecture** lives in a [map of connected rooms](specs/world_architecture.json). Three.js builds each space around [sculptures made in Blender](scripts/blender/). Four fluted tower shapes make up the skyline around the [chute](src/scenes/skyChute.ts).
- **The music** is performed in the browser. The [Web Audio score](src/audio/score.ts) keeps time as you cross a doorway, so a chord struck in one room can finish ringing in another. In the [Fountain of Masks](https://somewhereabove.us/?scene=masks), five ceramic faces sing back in tune with it.
- **The picture** passes through a [film and tape simulation](src/postprocessing/index.ts). Press **F** and switch from Worn VHS to Clean. Watch the edges of a neon sign as the colours pull back into place.

## Run locally

Use Node.js 22.12 or newer and a browser with WebGL 2. The models and Atlas images are included.

```sh
git clone https://github.com/karolswdev/somewhereaboveus.git
cd somewhereaboveus
git switch playthrough/last-call
npm ci
npm run dev
```

Open the URL Vite prints. For a production build, run `npm run build` followed by `npm run preview`.

<details>
<summary><strong>Testing, deployment and rollback</strong></summary>

With Chrome installed and Vite running on port 5187, run `node analysis/story-presentation.mjs` for the opening, voice, first handoff and choice. Run `node analysis/story.mjs` for the prologue, mode changes, first chapter and save transfer. Run `node analysis/story-circuit.mjs` to check physical reachability, progression, puzzle solutions and the path to 100%. Run `node analysis/story-touch.mjs` for the phone layout, dialogue and postgame, and `node analysis/story-stage.mjs` to render the handoffs, working sets and returns. Run `node analysis/story-run.mjs` for one complete ticket and `node analysis/story-controls.mjs` for the controller smoke test.

With Google Chrome installed, run `node analysis/spires/ride.mjs` to check the chute camera, landing and lift. For the full world audit, start `npm run dev -- --port 5187 --strictPort` and run `npm run audit:world` in a second terminal.

The [deployment guide](deploy/README.md) covers cluster access, HTTPS and rollback. With the target kubeconfig exported, `npm run deploy` builds the image, rolls out its digest to Kubernetes and checks the public site. Use `npm run verify:live` to compare a matching local build with production. Pushing to GitHub leaves the live site unchanged.

To recapture the cover and Atlas from the game, run `node analysis/directory.mjs` with Chrome installed. Add `--ride` to capture the chute instead. This uses `img2webp` and `cwebp` from libwebp. The [analysis scripts](analysis/) also include the original film studies. Raw footage and generated reports stay outside the repository.

</details>

---

<p align="center">Made by <a href="https://github.com/karolswdev">karolswdev</a> &nbsp; · &nbsp; <a href="https://somewhereabove.us/?scene=disc">Back door ↗</a></p>
