# Geographic Earth assets

## Natural, illustrated-style globe

The current renderer uses `natural-earth.webp`, derived from NASA Blue Marble July 2004:
https://assets.science.nasa.gov/content/dam/science/esd/eo/images/bmng/bmng-base/july/world.200407.3x5400x2700.jpg

The source holds sage land and blue-grey oceans. The Talks renderer applies the Harbour Light colours to this map. The coordinates stay fixed. `earth-elevation.webp` comes from NASA's GEBCO topography image:
https://assets.science.nasa.gov/content/dam/science/esd/eo/images/bmng/topography/gebco_08_rev_elev_5400x2700.jpg

The Talks sphere uses a maximum radial displacement of 0.15% of its radius. The opening images are frames from the local WebGL renderer at rotation `[-40, -90, 0]` and pixel ratio 2. The desktop image is `polar.webp` (829 × 829). Small screens use `polar-small.webp` (560 × 560). On the first drag the SVG map follows the markers while the 3D textures load. Cloud height and lighting are artistic. The globe does not show current weather.

After a change to the renderer or the initial view, run `npm run build`, then `node scripts/render-talk-globe.mjs` with Playwright Chromium installed. Check both frames. Rebuild to include them in the site.

Cloud alpha and terrain normal textures come from the Three.js example texture collection:
https://github.com/mrdoob/three.js/tree/dev/examples/textures/planets
Files: earth_clouds_1024.png and earth_normal_2048.jpg. Licence: https://github.com/mrdoob/three.js/blob/dev/LICENSE (included in THREE-LICENSE.txt).

Regenerate with `node scripts/build-natural-earth-assets.mjs /tmp/earth-nasa-july.jpg` after downloading the credited cloud, normal, and elevation inputs to /tmp/earth-clouds.png, /tmp/earth-normal.jpg, and /tmp/earth-elevation.jpg. The fallback uses the same land/cloud coordinates with an approximate static light treatment, without GPU displacement. All visitor assets are local. The horizon assets support the optional horizon mode; the site footer uses a separate harbour illustration.

Regional Vancouver colour uses NASA GIBS BlueMarble_ShadedRelief, EPSG:4326,
500m matrix 7, rows 16–19 and columns 22–28. Bounds: 130.5° W to 114.75° W,
45° N to 54° N. Source service:
https://gibs.earthdata.nasa.gov/wmts/epsg4326/best/1.0.0/WMTSCapabilities.xml
Rebuild with `node scripts/build-vancouver-colour.mjs` before the natural-earth
asset script. Both textures use `scripts/paint-earth.mjs`. The regional view
retains the source coastlines; paint colours and vertical relief are artistic.
