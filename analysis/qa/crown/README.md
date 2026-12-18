# The Crown & The Unraveling

Each pair uses the same camera and Worn VHS processing. The left frame shows the original world at `cf66fd6`. The right frame shows the Crown branch. Open a sheet for the full size.

[![Skymall, from the entrance to the awakened floor](01-mall.webp)](01-mall.webp)

## Beyond the atrium

| Sheet | Rooms |
| --- | --- |
| [02 · After hours](02-arcade.webp) | Spectrum Arcade, Lunar Rotunda, Solarium, Vestments |
| [03 · The procession](03-procession.webp) | Processional Way, The Star Drapes, Prism Chapel, Red Basilica |
| [04 · Reflections](04-ritual.webp) | The Anointing, The Bathers, Silver Pools |
| [05 · The high water](05-valley.webp) | Valley of Spires, Cascade Gardens, Vesper Falls, Violet Rift |
| [06 · Strange weather](06-bubbles.webp) | Bubble Causeway, Spore Metropolis, Ochre Basin, Evapopark |
| [07 · Night music](07-pyramids.webp) | Sea of Pyramids, Luminous Grove, Chromatic Spires |
| [08 · Above the clouds](08-canal.webp) | Canal District, Moonrise Villa, City Above Clouds |

## Wait a little longer

[Dream Resonance](09-resonance.webp) shows six responses just after the chord. [The eight vitrines](10-vitrines.webp) shows each miniature from the gallery. The [visitor guide](../../../docs/guide.md#what-skymall-remembers) explains how to find them.

## Reproduce the captures

Run from the feature worktree with Chrome installed. Point `CROWN_ROOT` at a checkout of the original commit with its dependencies installed. The last step uses Python with Pillow and also refreshes the 26 in-game Atlas thumbnails.

```sh
CROWN_ROOT=/path/to/original node analysis/crown.mjs before
node analysis/crown.mjs after
python3 analysis/crown-proof.py
```

Run `node analysis/crown-check.mjs` for the short browser check. It uses a fresh Chrome context, steps the ride simulations, checks routes and interactions, and samples the audio mix through an AudioWorklet. The probe detects silent and non-finite blocks in the mix. It cannot detect hardware output problems.
