#!/bin/bash
# Deploy to Cloudflare Pages. The site is plain HTML and CSS: nothing to build.
echo "Deploying to Cloudflare Pages..."
npx wrangler pages deploy . --project-name=itogeo
echo "Done! Check https://itogeospatial.com"
