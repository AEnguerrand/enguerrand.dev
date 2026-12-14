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

The Home illustration shows two lifts. The [Red Skyride](https://www.grousemountain.com/skyride) has two large cars that move in opposite directions. The [Blue Grouse Gondola](https://www.grousemountain.com/news/blue-grouse-gondola-now-open) has small eight-seat cabins on a continuous loop. It opened in December 2024 with 15 towers.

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

### Blue Grouse and the forest

The [Blue Grouse route](https://www.openstreetmap.org/way/1232218748) runs from the upper station to the valley in the file. It starts southeast of the red line. The two centre lines intersect about 966 m downhill from the upper Red Skyride station, between blue towers 5 and 4. The [gondola passes below the tram](https://liftblog.com/blue-grouse-gondola-grouse-mountain-bc/). Trees hide the crossing in this view.

The 2022 survey predates the new gondola. Use the mapped tower sites and the surveyed ground for its position. The blue cable heights, 5.6 m track spacing, 2 m sag per span and 14.5 m forest opening are estimates. The survey cannot establish the current tree line.

To check visibility, project the ground and vegetation returns onto a 1 m grid along and across the red route. Clear the estimated blue corridor. Compare rays from the viewpoint to the cabin heights with the highest nearby returns. The main opening extends from about 244 m to 728 m along the red axis. Show blue towers 10 through 7 in this gap. Use the next tower beyond each end to set the cable slopes. The painted branches in `grouse-firs.webp` cover both ends of the opening. Nearer trees screen the tower feet. Keep the trees and steel inside the same panorama fade.

From the north-side viewpoint, the rays to the two valley cable ends clear the modelled forest. The [Main Plaza](https://www.grousemountain.com/faq) is about 1.33 km away in plan. Project the red dock and the blue terminal separately at their cable heights. Their shapes are based on [red dock photographs](https://liftblog.com/red-skyride-grouse-mountain-bc/) and [blue terminal photographs](https://liftblog.com/blue-grouse-gondola-grouse-mountain-bc/). The roofs and distant cabins are enlarged for legibility. Tree growth and construction can change the view.

### View and motion

The virtual camera is at 49.3796392° N, 123.0843812° W, 58 m downhill and 34 m northwest of the red line. Its elevation is 1,096 m, about 45 m above the local ground. This gives a side view of the tram with the city beyond it. It is an aerial illustration. There is no public platform at that point.

| Direction | Bearing from true north | Horizontal distance |
| --- | ---: | ---: |
| Downtown Vancouver | 195.43° | 10.80 km |
| Stanley Park | 206.52° | 9.71 km |
| Lions Gate Bridge | 208.90° | 8.20 km |
| Red Skyride valley station | 232.78° | 1.33 km |

The terrain, shorelines, streets, building footprints and tree layers use the same projection as the towers, cables and landmark pins. The central 1,600 × 620 frame spans bearings 94° to 238°. The wide image adds 72° on each side. The phone layout crops the central frame. Use `project` in `src/lib/skyride.ts` for placement. It maps bearing to horizontal position and stretches the vertical angle near the horizon to keep the city legible. The [Lions Gate Bridge](https://www2.gov.bc.ca/assets/gov/driving-and-transportation/reports-and-reference/reports-and-studies/lower-mainland/2018-03-16-lions-gate-risk-assessment.pdf#page=34) appears almost end-on. The guide rounds distances to the nearest kilometre.

The Harbour Light painting uses the projected map as a reference. The small and standard images use the same centre view. The wide image extends the forest to the east and Capilano Lake to the west. Individual buildings, trees and reflections are artistic details. The cable positions and travel times come from the model. Each red cabin has empty windows with painted reflections of the sky and forest. The reflections move with the sides and ends of the cabin.

The red car's rollers follow the cable slope. The model places the roof about 4 m below the cable. It projects level lines along and across the route at that height, with the same horizon adjustment as the landscape. The floor follows the roof angle in the picture. Both feet of the red support stay on the centre line of the roof as the view changes.

- **Red Skyride** — Use a 6 m/s cruising speed from the [mapped lift](https://www.openstreetmap.org/way/456237945). The [resort's filming guide, page 6](https://files.grousemountain.com/Web/Filming%20Brochure%202024-compressed.pdf#page=6) lists 8 m/s as the maximum. The model allows 300 seconds per trip, including gradual acceleration and braking, and a 12-second stop at each end. It integrates speed along the inclined cable. The near car moves faster across the picture as it passes the viewpoint. Its separate end, side and roof panels turn with the viewing angle.
- **Blue Grouse** — [POMA, page 61](https://www.poma.net/wp-content/uploads/2025/05/References-Book-2024-numerique.pdf#page=61) gives a speed of 5 m/s. At the [published capacity](https://www.grousemountain.com/news/blue-grouse-gondola-now-open) of 1,000 passengers per hour, a full eight-seat cabin passes every 28.8 seconds. That gives 144 m between cabins. Reuse the cabins behind the trees.

These timings model a trip. Actual speed, load and station stops vary. For the red car and tower details, see the [lift photos](https://liftblog.com/red-skyride-grouse-mountain-bc/), [cabin announcement](https://www.grousemountain.com/news/iconic-red-skyride-gets-an-upgrade-with-new-tram-cabins) and [installation photos](https://dailyhive.com/vancouver/grouse-mountain-red-skyride-cabin-replacement-installation). The browser loads only local artwork and styles.

### Data credits

Contains information licensed under the [Open Government Licence – Metro Vancouver](https://open-data-portal-metrovancouver.hub.arcgis.com/pages/Open%20Government%20Licence).

Routes and geography © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) under ODbL 1.0. The landscape uses [OpenFreeMap](https://openfreemap.org/) © [OpenMapTiles](https://openmaptiles.org/) vector tiles at zooms 10, 12 and 14 (November 2026) and Mapzen elevation tiles at zooms 8, 10 and 12.

[Mapzen terrain tiles](https://registry.opendata.aws/terrain-tiles/) contain information licensed under the [Open Government Licence – Canada](https://open.canada.ca/en/open-government-licence-canada). See the [terrain data credits](https://github.com/tilezen/joerd/blob/master/docs/attribution.md) and [Terrarium encoding](https://github.com/tilezen/joerd/blob/master/docs/formats.md#terrarium).
