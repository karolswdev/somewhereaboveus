# Last Call playthrough handover · 20 December 2026

**Stopping point** — [playthrough build 24d7ec0](https://github.com/karolswdev/somewhereaboveus/commit/24d7ec048bafe282b52e6b878656e17023a8a31b) on `playthrough/last-call`, second edition. This branch is for playtesting. Production is unchanged. The owner asked to pause at a verified milestone. Resume from the branch tip and check for playthrough feedback before changing the design again.

## Play a clean game

With the dependencies installed, run `npm run build` then `npm run preview -- --port 4187 --strictPort`. Open [the local build](http://localhost:4187/) and choose **Story Mode**. **Free Explore** stays available from the title and the Dimension Atlas. For an existing second-edition ticket, **Start over** asks for confirmation. Choose **Download ticket** in the confirmation or in the take log (**J**) to keep a backup. The production preview and the development server use different browser storage because the ports differ.

The first edition lives at [98775a5](https://github.com/karolswdev/somewhereaboveus/tree/98775a51a3c827088d6d314090bb7aac2a3b15d2). Its ticket stays in `skymall.lastCall.v1`. Its progress cannot be mapped to this story. This build writes `skymall.lastCall.v2` and stores small stills of the rendered game in `skymall.lastCall.memories`. The ticket contains recorded paths. The local stills are separate and do not travel with a downloaded ticket.

## What changed and why

The owner gave Claude Fable 5.2 creative and implementation control. Codex handled independent browser checks and delivery. The [production book](story-production.md) records the design, script rules, decisions and spoilers. The [earlier reviews and responses](https://github.com/karolswdev/somewhereaboveus/blob/98775a51a3c827088d6d314090bb7aac2a3b15d2/docs/story-feedback.md) preserve the Neon and Fable critiques of the retired build.

- The recordist needs one minute of silence. The impossible footsteps on her tape lead both her and the player. The stranger handoffs, inventory jobs and spoken synthetic lines are gone. Tape noises, pencil taps, footsteps and the written take log carry the story.
- The six questions allow one knock, two or silence. The script brings earlier answers back. Five recalls revisit a specific line and a view from an earlier room. If the still is unavailable the room's Atlas image stands in.
- The first path was entirely outside the default view. It now starts up the middle of the hall. The planner accounts for the recorder, case and listener. The child wears a headset attached to a socket driven by the hood’s actual motion. The extra accumulating turn was removed.
- The complete ticket tracks 59 cards, 18 replies, 34 quiet ones, 114 directed crossings, both outcomes of take 60 and the leader. A route to one ending covers only part of that count.

## Verification and limits

The isolated run started at take 1, advanced through 34 rooms, played both endings and restored the same saved ticket after a reload. This gave 33 kept cards, six replies and 17% completion. The automated run used accelerated text and skipped travel between rooms. The earlier timeout at World Disc did not recur with an isolated server and identical game sources. No underlying gameplay cause was confirmed.

Use Chrome and `npm run dev -- --port 5187 --strictPort` for the checks below. These use disposable browser profiles. The audit interface is development-only.

| Check | What it establishes |
| --- | --- |
| `node analysis/story-hood.mjs` | Captures post-shader vertices at 12 instants across a bow, two nods and a glance. The old resonance bow showed 67.94 mm of relative motion. The new peak was 1.88 mm. JPEGs go to `analysis/qa/story/hood/`. |
| `node analysis/story-routes.mjs` | Checks the drawn paths in each world for collisions. The exit leg starts at the listening spot. All 34 main routes passed. On the undrawn walk to loose card 54 in Cloud, a straight segment grazed an obstacle. A 20 cm detour cleared it. All 26 loose cards had a clear approach. |
| `node analysis/story-run.mjs` | Exercises progression with accelerated text and direct room loads. It places the player at the stations. The real-time ride checks are separate. |
| `node analysis/story-rides.mjs` | Places the player near the bubble and boarding points, clicks a real bubble, then uses E to run the full Vertigo Chute and coaster. All three advanced the story. |

The production preview passed mode switching, title reset, cancellation, ticket download, journal reset and launch with an older save in isolated Chrome contexts. Separately, 216 first-edition test tickets survived starting, saving, reloading and erasing a second-edition ticket byte for byte. No personal save was opened.

Desktop Chrome at 1440 × 900 averaged 60 fps during a 5.5 second opening sample. The 95th percentile frame took 18.9 ms. A 390 × 844 touch viewport on the same machine averaged 60.1 fps. These are short local samples. In a separate dev-server timing pass, story setup alone took up to 167 ms in a large room after caching the navigation tests. Measure transitions on physical phones before release.

## Resume here

1. Read the owner’s first uninterrupted playthrough notes. Check whether they can explain the recordist's problem, discover the first action and recognize the earlier rooms in the recalls without reading the guide. Watch especially for fatigue from returning to a microphone in successive rooms.
2. Run a natural-speed journey with a controller and on a physical phone. Test mid-recall interruption, suspend/resume and restoring a ticket on another device. Record the room, take number and input method for each issue.
3. Time the optional route with a real player. Nobody has verified weeks of play or a manual 100% run. Reaching both endings does not establish either.
4. Keep production unchanged unless separately requested. The next creative pass should preserve the owner's direction on causal story logic, mystery, recall and in-world choice. The prior dialogue, synthetic speech and delivery loop were explicitly rejected.
