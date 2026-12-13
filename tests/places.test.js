import assert from 'node:assert/strict'
import { test } from 'node:test'
import { calculateMiddlePoint } from '../src/utils/calculateMiddlePoint.js'
import {
  distance,
  formatDistance,
  nearby,
  rankPlaces,
  recommendations,
  mapsLink,
  fixedRadii,
} from '../src/utils/places.js'

const origin = { lat: 0, lng: 0 }
const point = (lng, lat = 0) => ({ lat, lng })

test('spherical midpoint handles empty, symmetric, and opposite points', () => {
  assert.equal(calculateMiddlePoint([]), null)
  assert.deepEqual(calculateMiddlePoint([point(-2), point(2), origin]), origin)
  assert.equal(calculateMiddlePoint([origin, point(180)]), null)
  assert.equal(Math.abs(calculateMiddlePoint([point(-179), point(179)]).lng), 180)
})

test('Bandung example gives equal straight-line distances to both origins', () => {
  const a = point(107.61881, -6.90248)
  const b = point(107.60695, -6.92186)
  const center = calculateMiddlePoint([a, b])
  assert.ok(Math.abs(distance(a, center) - distance(b, center)) < 0.01)
  assert.ok(distance(a, center) > 1250 && distance(a, center) < 1270)
  assert.equal(formatDistance(400), '400 m')
  assert.equal(formatDistance(3200), '3.2 km')
})

test('rank named node and way centers including zero coordinates and exclude invalid or distant results', () => {
  const node = { type: 'node', id: 7, lat: 0, lon: 0.002, tags: { name: 'Cafe', amenity: 'cafe' } }
  const way = {
    type: 'way',
    id: 7,
    center: { lat: 0.001, lon: 0 },
    tags: { name: 'Mall', shop: 'mall' },
  }
  const result = rankPlaces(
    [node, way, { ...node, lat: 2 }, { ...node, lat: null }, { ...node, tags: {} }],
    origin,
    400
  )
  assert.deepEqual(
    result.map((p) => [p.id, p.category]),
    [
      ['way/7', 'mall'],
      ['node/7', 'cafe'],
    ]
  )
})

test('stop at 5 km and retain sparse results', async (t) => {
  const radii = []
  const elements = [{ id: 1, type: 'node', lat: 0, lon: 0.04, tags: { name: 'X', amenity: 'cafe' } }]
  t.mock.method(globalThis, 'fetch', async () => Response.json({ elements }))
  const results = await nearby(origin, new AbortController().signal, (r) => radii.push(r))
  assert.deepEqual(radii, [400, 800, 1600, 3200, 5000])
  assert.equal(results.length, 1)
})

test('stop once five results are available', async (t) => {
  const elements = Array.from({ length: 5 }, (_, id) => ({
    id,
    type: 'node',
    lat: 0,
    lon: id / 2000,
    tags: { name: 'Cafe ' + id, amenity: 'cafe' },
  }))
  const request = t.mock.method(globalThis, 'fetch', async () => Response.json({ elements }))
  const places = await nearby(origin, new AbortController().signal, () => {})
  assert.equal(places.length, 5)
  assert.equal(request.mock.callCount(), 1)
})

test('report failures distinctly from empty results and respect cancellation', async (t) => {
  const request = t.mock.method(globalThis, 'fetch', async () => new Response('', { status: 502 }))
  await assert.rejects(
    nearby(origin, new AbortController().signal, () => {}),
    /502/
  )
  await assert.rejects(
    nearby(origin, AbortSignal.abort(), () => {}),
    { name: 'AbortError' }
  )
  assert.equal(request.mock.callCount(), 1)
})

test('query encloses the search radius and handles the date line', async (t) => {
  const queries = []
  t.mock.method(globalThis, 'fetch', async (_, options) => {
    queries.push(options.body.get('data'))
    return Response.json({ elements: [] })
  })
  await nearby(origin, new AbortController().signal, () => {})
  const bounds = queries[0]
    .match(/bbox:([^\]]+)/)[1]
    .split(',')
    .map(Number)
  assert.ok(bounds[0] < 0 && bounds[1] < 0 && bounds[2] > 0 && bounds[3] > 0)
  assert.ok(distance(origin, point(bounds[3])) >= 400)
  assert.ok(distance(origin, point(bounds[3])) < 402)
  await nearby(point(179.99999), new AbortController().signal, () => {})
  assert.match(queries[5], /around:400,0,179.99999/)
})

test('balance all candidates before taking ten, even when the nearest place differs', () => {
  const locations = [point(-0.01), point(0.01)]
  const close = Array.from({ length: 10 }, (_, id) => ({
    ...point(0.001 + id * 0.00001),
    id,
    distance: 111 + id,
    category: 'cafe',
  }))
  const fair = { ...point(0, 0.002), id: 10, distance: 222, category: 'restaurant' }
  const all = [...close, fair]
  assert.equal(recommendations(all, locations, {}).at(0).id, 0)
  const ranked = recommendations(all, locations, { balanced: true })
  assert.equal(ranked.length, 10)
  assert.equal(ranked[0].id, 10)
  assert.equal(ranked[0].farthest, Math.max(...ranked[0].distances))
  assert.equal(recommendations(all, locations, { balanced: true, category: 'cafe' })[0].id, 0)
  assert.equal(recommendations(all, locations, { category: 'restaurant' }).length, 1)
  assert.equal(all[0].id, 0)
})

test('use distance to center to resolve a tie for the farthest of three travelers', () => {
  const locations = [point(-0.01), point(-0.005), point(0.01)]
  const a = { ...point(0.002), distance: 400 }
  const b = { ...point(-0.002), distance: 40 }
  const [best] = recommendations([a, b], locations, { balanced: true })
  assert.equal(best.lng, b.lng)
  assert.equal(best.distances.length, 3)
})

test('fixed radius makes one request even with no matches and rejects unsupported distances', async (t) => {
  const request = t.mock.method(globalThis, 'fetch', async () => Response.json({ elements: [] }))
  const radii = []
  const search = (r) => nearby(origin, new AbortController().signal, (radius) => radii.push(radius), r)
  for (const radius of fixedRadii) assert.deepEqual(await search(radius), [])
  await assert.rejects(search(6000), RangeError)
  assert.deepEqual(radii, [500, 1000, 2000, 3000, 5000])
  assert.equal(request.mock.callCount(), 5)
})

test('Google Maps link includes only the selected destination', () => {
  assert.equal(
    mapsLink({ ...point(107.6, -6.91), name: 'Private', locations: [origin], distances: [123] }),
    'https://www.google.com/maps?q=-6.91,107.6'
  )
})
