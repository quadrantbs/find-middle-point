# Find Middle Point

Find a place to meet when everyone starts somewhere different. Drop two or more pins, compare nearby cafés and restaurants, and share a Google Maps link with the group.

**[Open the live map](https://find-middle-point.vercel.app/)** · [How it works](#how-it-works) · [Run locally](#run-locally) · [Privacy](#privacy-and-external-services)

![Dark map of Bandung showing two starting points, the midpoint, and cafés ranked by the longest distance to each one](docs/dark.jpg)

## Try it in Bandung

1. Open the [live map](https://find-middle-point.vercel.app/) and select **Try the Bandung example**. The numbered pins mark Gedung Sate and Alun-Alun Bandung. The orange pin marks their midpoint.
2. Switch between **Closest to midpoint** and **Balance distances**. Each number on a place card matches a starting pin on the map.
3. Select a place to see it on the map. Use **Copy link** to share the destination, or **Copy midpoint link** to share the orange pin. Both links contain only the destination coordinates.

The example ranks seven saved places from [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright) (ODbL, 13 December 2026). It works even if the live venue search is unavailable. Choose **Search live**, change the radius, or move a pin to query Overpass. The map still loads tiles over the network.

To try your own locations, select **Reset**. Enter an address and press **Search**, or click the map and drag a pin to adjust it. On a phone, collapse the panel to see more of the map.

<details>
<summary>View the starting screen in light mode</summary>

![Light map of Bandung with the address search field and the Try the Bandung example button](docs/light.jpg)

Choose **Light**, **Dark**, or **Use system theme** with the controls above the map. Use **Layers** to show or hide starting points, the midpoint and search radius, or nearby places.

</details>

## How it works

Every starting point has equal weight. The app converts coordinates to unit vectors, averages them, and converts the result back to latitude and longitude. If the vectors cancel out, move one pin to give the group a unique midpoint.

| Sort order | What comes first |
| --- | --- |
| **Closest to midpoint** | The place nearest the orange pin. |
| **Balance distances** | The place with the shortest distance from its farthest starting pin. The midpoint breaks ties. |

In the screenshot, Point Coffee is 1,405 m from one pin and 1,152 m from the other. Kopi Kenangan is 1,216 m and 1,421 m away. **Balance distances** ranks Point Coffee first because the longest distance is 16 m shorter.

Distances use the [Haversine formula](src/utils/places.js) and measure straight-line distance over the Earth’s surface. Check **Google Maps** for routes and travel times.

### Search area

**Auto radius** starts at 400 m. If fewer than five named places qualify, the search expands to 800 m, 1.6 km, 3.2 km, and finally 5 km. A fixed radius of 500 m, 1 km, 2 km, 3 km, or 5 km runs a single search.

The app filters and ranks the results in that area before showing up to ten places. If a category has no matches, try a larger radius. If the service times out, the midpoint stays visible and **Try again** repeats the search.

## Run locally

The app uses React 19, React Leaflet, Tailwind CSS 4, and Vite 8. Use Node.js 22.13+ on the 22.x line or Node.js 24 with npm. The default setup needs an internet connection and no API key.

```sh
git clone https://github.com/quadrantbs/find-middle-point.git
cd find-middle-point
npm ci
npm run dev
```

Open the local URL printed by Vite.

| Command | Purpose |
| --- | --- |
| `npm test` | Run offline tests for midpoint math, ranking, search behavior, and saved sessions. |
| `npm run lint` | Check the source with ESLint. |
| `npm run build` | Create the static production build in `dist/`. |
| `npm run preview` | Serve the production build locally. |

## Privacy and external services

The app stores pin names and coordinates, filters, sort order, map layers, and theme in `localStorage` for the current site and browser. Reloading restores the pins and requests fresh recommendations. **Reset** clears the session and keeps the theme. On a shared device, check for storage warnings before leaving.

Use public landmarks when possible. The following services receive location information.

| Service | Data sent |
| --- | --- |
| [OpenStreetMap](https://operations.osmfoundation.org/policies/tiles/) | Tile requests for the visible map area. |
| [Nominatim](https://operations.osmfoundation.org/policies/nominatim/) | Submitted search text or coordinates of pins you drop or move. The app requests English addresses when available. |
| [VK Maps Overpass](https://wiki.openstreetmap.org/wiki/Overpass_API#Instances_with_global_data_coverage) | Place categories and the search area around the midpoint. Near a pole or the date line, the query uses the midpoint and radius. |
| Google Maps | Destination coordinates when someone opens a link. |

### Provider configuration

The [public Nominatim policy](https://operations.osmfoundation.org/policies/nominatim/) prohibits autocomplete and limits the **entire application** to one request per second. The built-in queue and cache cover a single page. For concurrent use, configure a suitable provider or a proxy with shared rate limiting and caching.

To override the defaults, set either variable in `.env.local` and restart Vite. Rebuild static deployments after changing these values. Vite exposes `VITE_` values to browsers, so keep credentials out of them.

```dotenv
VITE_GEOCODER_URL=https://nominatim.openstreetmap.org
VITE_OVERPASS_URL=https://maps.vk.com/osm/tools/overpass/api/interpreter
```

The geocoder must support `/search` and `/reverse` with `jsonv2` responses. The Overpass endpoint must accept a form-encoded POST with a `data` field. Both services must allow requests from the app’s origin.

Map data in the app and screenshots © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright).
