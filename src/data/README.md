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

The Home illustration looks southwest along the [Red Skyride](https://www.grousemountain.com/skyride). It shows two cars on one reversible tramway. The [resort's 2024 filming guide, page 6](https://files.grousemountain.com/Web/Filming%20Brochure%202024-compressed.pdf#page=6) lists the separate gondola with 14 towers.

### Route and heights

`skyride.json` stores the four [OpenStreetMap nodes](https://www.openstreetmap.org/way/456237945) in order from the valley to the upper station. The node coordinates locate the stations and tower bases. The cable rests on a curved support called a saddle at the top of each tower. `downhill` is the horizontal distance along the line to the **cable** position, measured from the upper station. The lower tower leans downhill.

| Point | Mapped position downhill | Ground near node | Cable position downhill | Cable elevation |
| --- | ---: | ---: | ---: | ---: |
| Upper station | 0 m | 1,090 m | 0 m | 1,105.1 m |
| Upper tower | 84 m | 1,062 m | 84 m | 1,090.5 m |
| Lower tower | 682 m | 668 m | 695.5 m | 722.5 m |
| Valley station | 1,386 m | 292 m | 1,386.3 m | 305.5 m |

These are estimates from [Metro Vancouver, North Vancouver Area Classified LiDAR 2022](https://open-data-portal-metrovancouver.hub.arcgis.com/datasets/metrovancouver::north-vancouver-area-classified-lidar-2022) ([catalogue and survey metadata](https://data.urbandatacentre.ca/catalogue/metro-vancouver-open-data-portal-bc462d-north-vancouver-area-classified-lidar-2022)). To check the estimates:

1. Use the LAS tiles `493500_5469000`, `492000_5469000` and `492000_5467500`. The survey uses NAD83(CSRS) UTM zone 10N (EPSG:3157) and the CGVD28GVRD2018 vertical datum.
2. Project each point onto the horizontal line between the station nodes. For `ground`, average the 20 closest class 2 returns to each node and round to metres. The upper station roof hides the ground, so the nearest ground samples are about 10 m away.
3. Inspect the two rows of high returns about 9.6 m apart across the line. The upper saddle bends between about 79 m and 94.5 m downhill. The lower saddle sits about 14 m beyond its mapped base. Use the rope traces next to the stations to estimate the cable height under each roof.
4. Fit the long spans to the sparse returns near the ropes. Some isolated points are classified as noise. They are useful only where they agree with the line and the surrounding profile. `scripts/skyride.test.mjs` checks ten profile samples, including the supports, against both drawn ropes. The sag estimates vary with the assumed load and are approximate.

The three spans descend at average angles of about 10°, 31° and 31°. The model follows about 1,607 m of inclined cable with a drop of about 800 m. The [BC ski lift archive](https://skiingbcarchive.skimap.org/pages/lifts-6152) lists 1,615 m and 801 m for the Red Skyride.

### View and motion

The panorama covers 116.5° to 252.5° clockwise from north. At the upper station, the adjacent building and trees interrupt the downtown view at platform height. The painting uses a **virtual viewpoint** 30 m downhill between the tracks, at 1,096.7 m elevation. This is about 13 m above the local ground. It does not represent a public viewing platform.

| Direction | Bearing | Horizontal distance |
| --- | ---: | ---: |
| Downtown Vancouver | 195.67° | 10.80 km |
| Stanley Park | 206.78° | 9.72 km |
| Lions Gate Bridge | 209.66° | 8.26 km |
| Valley station | 234.24° | 1.36 km |

The landmark directions clear the main obstructions in the 2022 survey near the station. Individual trees, buildings and later construction can change the view. At 95 m downhill, the sightline to the lower saddle is about 1,060 m high. Surface returns in the corridor reach about 1,064 m. The upper tower and foreground trees hide the lower tower and the valley station. Bare ground alone would not hide the lower saddle from this height.

`src/lib/skyride.ts` uses the bearings for horizontal placement. The painting sets the marker heights. The skyline and cabins are enlarged. The guide rounds distances to the nearest kilometre and adds the markers over the same scene.

The two cars travel opposite ways. The model fits the approach to the upper station into the visible rope starting 24 m in front of the viewer. The 90-second leg eases at each end and compresses travel behind the trees. The resort lists a maximum speed of 8 m/s, so a real trip takes longer. The illustration does not track live operations.

See the [upper station photos](https://www.rexby.com/Sebpic/ttd/outdoor-adventure-and-beauty-at-grouse-mountain), the [2026 cabin announcement](https://www.grousemountain.com/news/iconic-red-skyride-gets-an-upgrade-with-new-tram-cabins) and the [installation photos by Doppelmayr Canada](https://dailyhive.com/vancouver/grouse-mountain-red-skyride-cabin-replacement-installation) for the upper tower, the three end windows and the smaller panes above them. The illustrations are original. The site loads no external map or survey data in the browser.

### Data credits

Contains information licensed under the [Open Government Licence – Metro Vancouver](https://open-data-portal-metrovancouver.hub.arcgis.com/pages/Open%20Government%20Licence).

The route is © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) under ODbL 1.0. The original panorama layout used shoreline, land cover and roads at zoom 11, downtown buildings at zoom 14 and terrain at zoom 12. Map source, December 2026, was [OpenFreeMap](https://openfreemap.org/) © [OpenMapTiles](https://openmaptiles.org/) with OpenStreetMap data.

[Mapzen terrain tiles](https://registry.opendata.aws/terrain-tiles/) contain information licensed under the [Open Government Licence – Canada](https://open.canada.ca/en/open-government-licence-canada). See the [terrain data credits](https://github.com/tilezen/joerd/blob/master/docs/attribution.md) and [Terrarium encoding](https://github.com/tilezen/joerd/blob/master/docs/formats.md#terrarium).
