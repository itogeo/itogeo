# itogeospatial.com

The website of Ito Geospatial, a mapping studio in Bozeman, Montana. One page of plain HTML and CSS, no build step.

- `index.html`: the page. `assets/site.css`: the styles. `404.html`: shown for wrong addresses.
- `assets/img/`: satellite scenes. Where each one came from: `assets/img/CREDITS.md`.
- `_redirects`: sends the old pages to the right part of the new one.

Preview: `python3 -m http.server 8090`, then open http://localhost:8090.

## How to change things

| To change | Edit |
|---|---|
| Any words on the page | `index.html`. The three services are in the `intro` section |
| Front map buttons, colors and what each one shows | `VIEWS`, `KEY` and `LAYERS` in `assets/map.js` |
| The panel that opens on a click | `SAY` (words) and `block` (the drawing) in `assets/map.js` |
| Raw records in the Data4MT stack | `assets/stack.json` (sheets are `assets/img/stack-*.webp`) |
| Photo and email | `assets/img/ian.webp`, and search `index.html` for `itogeospatial@gmail.com` |

Look at it first with `python3 -m http.server 8091`.

Cloudflare Pages is connected to this repository. Every push to a branch builds a public preview address (not listed in search), and a push or merge to `main` goes live.

## What ages if nobody touches it

- Snowline is live and updates itself. If line.itogeospatial.com is down, a still picture shows instead.
- The front map, the wells, the Bozeman buildings and the Data4MT counts are copies made in December 2026. They keep working and slowly go out of date. Crops are for 2025.
- The air photo tiles come from USGS and the hill shading under Snowline from AWS. If the photo service stops, the still pictures show.
- The year in the footer and "By invitation for now" are typed by hand.
