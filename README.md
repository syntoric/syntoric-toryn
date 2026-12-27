# Toryn

Toryn is the Syntoric character: a kind-eyed guardian made of light, drawn live in the browser with three.js. Say it "TOR-in". Toryn is an "it".

Toryn and its villains are fiction. The full story is at [syntoric.com/toryn](https://syntoric.com/toryn).

Live: https://syntoric.github.io/syntoric-toryn/

## Deploy

GitHub Pages serves the root of `main`. Every push to `main` goes live, usually within a minute or two. Keep file paths relative, because the site lives under `/syntoric-toryn/`.

## Run locally

    python3 -m http.server 8000

Then open http://localhost:8000. There is no build step. three.js r128 and the fonts load from a CDN.

## Files

- `index.html`: the page and story
- `figure.js`: Toryn's body, face and hands
- `stage.js`: the scene, the rings and tools, and the ten states
- `threats.js`: the nine bad AIs
