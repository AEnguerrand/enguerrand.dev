# Globe geography

`land-110m.json` is the land topology from `world-atlas` 2.0.2, derived from
Natural Earth at 1:110 million scale. It contains land outlines, not political
boundaries. The site imports it locally; visitors make no map service requests.

- Source: https://github.com/topojson/world-atlas
- Dataset: https://cdn.jsdelivr.net/npm/world-atlas@2.0.2/land-110m.json
- Natural Earth data is public domain: https://www.naturalearthdata.com/about/terms-of-use/
- World Atlas distribution: ISC, Copyright 2013–2019 Mike Bostock.

Permission to use, copy, modify, and/or distribute this software for any purpose
with or without fee is hereby granted, provided that the above copyright notice
and this permission notice appear in all copies.

THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES WITH
REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF MERCHANTABILITY AND
FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR ANY SPECIAL, DIRECT, INDIRECT,
OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES WHATSOEVER RESULTING FROM LOSS OF USE,
DATA OR PROFITS, WHETHER IN AN ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS
ACTION, ARISING OUT OF OR IN CONNECTION WITH THE USE OR PERFORMANCE OF THIS SOFTWARE.

## Red Skyride and Vancouver

`skyride.json` records the four nodes of the [Red Skyride](https://www.openstreetmap.org/way/456237945), in order from the valley to the upper terminal. The second and third nodes are the supports. Coordinates are in degrees. The route data is © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) and available under the Open Database License (ODbL) 1.0.

`ground` is an estimate of the terrain height in metres. It does not give the height of a cabin or the cable. To check it, sample [Mapzen terrain tile 12/647/1400](https://s3.amazonaws.com/elevation-tiles-prod/terrarium/12/647/1400.png) at each node. Decode the [Terrarium RGB values](https://github.com/tilezen/joerd/blob/master/docs/formats.md#terrarium) with `256 × R + G + B / 256 − 32768`, interpolate between adjacent pixel centres in Web Mercator and round to the nearest metre. [Mapzen terrain tiles](https://registry.opendata.aws/terrain-tiles/) contain information licensed under the [Open Government Licence – Canada](https://open.canada.ca/en/open-government-licence-canada). See the [terrain data credits](https://github.com/tilezen/joerd/blob/master/docs/attribution.md).

The painting uses a layout projected from near the upper terminal, looking from 123° to 248° clockwise from north. The layout used shoreline, land cover and roads at zoom 11, downtown building footprints and display heights at zoom 14, and terrain at zoom 12. Map source, retrieved in December 2026, was [OpenFreeMap](https://openfreemap.org/) © [OpenMapTiles](https://openmaptiles.org/), with data from [OpenStreetMap](https://www.openstreetmap.org/copyright). The projection guided the illustration. Individual buildings, trees, ships and distant ridges are artistic details.

At build time `src/lib/skyride.ts` calculates the horizontal position of each marker from its bearing. The vertical positions match the painting. Each distance is a straight line from the viewing point to a representative point at the landmark, rounded to a kilometre. The animation uses the distance along the mapped route and the relative elevation of each support. It enlarges the foreground tram, changes the viewing angle and shortens the trip. The cable sag and speed are illustrative.

The [resort's Red Skyride page](https://www.grousemountain.com/skyride) and [2026 cabin announcement](https://www.grousemountain.com/press_releases/grouse-mountain-s-iconic-red-skyride-gets-an-upgrade-with-new-tram-cabins) describe the panoramic cabins. The illustrations are original. The site sends no visitor requests to maps, imagery providers or the resort.
