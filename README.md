# itogeospatial.com

The website of Ito Geospatial, a mapping studio in Bozeman, Montana. One page of plain HTML and CSS, no build step.

- `index.html`: the page. `assets/site.css`: the styles. `404.html`: shown for wrong addresses.
- `assets/img/`: satellite scenes. Where each one came from: `assets/img/CREDITS.md`.
- `_redirects`: sends the old pages to the right part of the new one.

Preview: `python3 -m http.server 8090`, then open http://localhost:8090.
