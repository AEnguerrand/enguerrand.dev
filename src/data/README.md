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

The first map layout used the area between 123° and 248° from a point near the upper terminal. The source layers were shoreline, land cover and roads at zoom 11, downtown building footprints and display heights at zoom 14, and terrain at zoom 12. Map source, retrieved in December 2026, was [OpenFreeMap](https://openfreemap.org/) © [OpenMapTiles](https://openmaptiles.org/), with data from [OpenStreetMap](https://www.openstreetmap.org/copyright).

The summer panorama covers 116.5° to 252.5° clockwise from north. `src/lib/skyride.ts` measures the bearings and horizontal distances from the mapped upper terminal. Both supports are on the same line of sight, about 84 m and 681 m downhill. The small differences in bearing are from the mapped coordinates.

| Point | Bearing | Horizontal distance |
| --- | ---: | ---: |
| Downtown Vancouver | 195.71° | 10.82 km |
| Stanley Park | 206.77° | 9.74 km |
| Lions Gate Bridge | 209.66° | 8.28 km |
| Skyride valley terminal | 234.16° | 1.38 km |

The build sets each marker's horizontal position from its bearing. The marker heights match the painting. The guide rounds distances to the nearest kilometre. The panorama, pins and tram share one crop. The view enlarges the skyline and cabins. The trees, ships and individual buildings are artistic details.

The model keeps both supports on the route. Only the upper tower is visible from this viewpoint. With an eye height of 1,098 m and an assumed lower saddle height of 715 m, the line of sight to the lower saddle crosses the upper tower at about 1,051 m. The estimated ground there is 1,066 m. The forested ridge therefore hides the lower tower and the valley station in the illustration.

The two cabins move in opposite directions. Each takes 90 seconds to travel one way. The model eases each cabin into the station and matches its apparent speed on both sides of the upper tower. A 40 m perspective offset keeps the near cabin in view. The ropes converge toward the valley with a minimum separation for small screens. Cable heights, sag, cabin size and timing are illustration choices. The animation does not show live positions.

The cabin illustration uses the [installation photos by Doppelmayr Canada](https://dailyhive.com/vancouver/grouse-mountain-red-skyride-cabin-replacement-installation) as a reference for the three main end windows and the smaller panes above them.

See the [resort's Red Skyride page](https://www.grousemountain.com/skyride), its [2026 cabin announcement](https://www.grousemountain.com/news/iconic-red-skyride-gets-an-upgrade-with-new-tram-cabins) and [views of the route from the upper station](https://www.rexby.com/Sebpic/ttd/outdoor-adventure-and-beauty-at-grouse-mountain). The illustrations are original. The site sends no visitor requests to maps, imagery providers or the resort.
