export const categories = {
  cafe: 'Café',
  restaurant: 'Restaurant',
  fast_food: 'Fast food',
  mall: 'Mall',
  cinema: 'Cinema',
}

const radians = Math.PI / 180
export function distance(a, b) {
  const h =
    Math.sin(((b.lat - a.lat) * radians) / 2) ** 2 +
    Math.cos(a.lat * radians) *
      Math.cos(b.lat * radians) *
      Math.sin(((b.lng - a.lng) * radians) / 2) ** 2
  return 12742000 * Math.asin(Math.min(1, Math.sqrt(h)))
}

export function formatDistance(meters) {
  return meters < 1000
    ? Math.round(meters) + ' m'
    : (meters / 1000).toLocaleString('en-US', { maximumFractionDigits: 1 }) + ' km'
}

export function rankPlaces(elements, center, radius) {
  const places = []
  for (const { id, tags, type, lat, lon, center: point } of elements) {
    const category = tags?.shop === 'mall' ? 'mall' : tags?.amenity
    if (!tags?.name?.trim() || !Object.hasOwn(categories, category)) continue
    const place = {
      id: type + '/' + id,
      name: tags.name.trim(),
      category,
      lat: lat ?? point?.lat,
      lng: lon ?? point?.lon,
    }
    if (!Number.isFinite(place.lat) || !Number.isFinite(place.lng)) continue
    place.distance = distance(center, place)
    if (place.distance <= radius) places.push(place)
  }
  return places.sort((a, b) => a.distance - b.distance)
}

export const fixedRadii = [500, 1000, 2000, 3000, 5000]

export function mapsLink({ lat, lng }) {
  return 'https://www.google.com/maps?q=' + lat + ',' + lng
}

export function recommendations(candidates, locations, { category, balanced }) {
  const matches = candidates.filter((place) => !category || place.category === category)
  function measure(place) {
    const distances = locations.map((loc) => distance(loc, place))
    return { ...place, distances, farthest: Math.max(...distances) }
  }
  // The closest ten to the center may exclude the best option for the farthest traveler.
  if (!balanced) return matches.slice(0, 10).map(measure)
  return matches
    .map(measure)
    .sort((a, b) => a.farthest - b.farthest || a.distance - b.distance)
    .slice(0, 10)
}

export async function nearby(center, signal, onRadius, fixedRadius = 0) {
  if (fixedRadius !== 0 && !fixedRadii.includes(fixedRadius)) throw new RangeError('Invalid radius')
  const radii = fixedRadius ? [fixedRadius] : [400, 800, 1600, 3200, 5000]
  for (const radius of radii) {
    signal.throwIfAborted()
    onRadius(radius)
    // Prefilter by bounding box on the server. rankPlaces applies the exact radius.
    const latitudeDelta = radius / 6371000 / radians
    const longitudeDelta =
      Math.asin(Math.min(1, Math.sin(latitudeDelta * radians) / Math.cos(center.lat * radians))) /
      radians
    const box = [
      Math.max(-90, center.lat - latitudeDelta),
      center.lng - longitudeDelta,
      Math.min(90, center.lat + latitudeDelta),
      center.lng + longitudeDelta,
    ]
    // The around form also supports searches crossing the date line or a pole.
    const edge = box[1] < -180 || box[3] > 180 || box[0] === -90 || box[2] === 90
    const area = edge ? '(around:' + [radius, center.lat, center.lng].join(',') + ')' : ''
    const bounds = edge
      ? ''
      : '[bbox:' +
        box.map((value, i) => (i < 2 ? Math.floor : Math.ceil)(value * 1e5) / 1e5).join(',') +
        ']'
    const query =
      '[out:json][timeout:12]' +
      bounds +
      ';(' +
      'nwr["amenity"~"^(restaurant|cafe|fast_food|cinema)$"]["name"]' +
      area +
      ';' +
      'nwr["shop"="mall"]["name"]' +
      area +
      ';);out center;'
    const endpoint =
      import.meta.env?.VITE_OVERPASS_URL || 'https://maps.vk.com/osm/tools/overpass/api/interpreter'
    const response = await fetch(endpoint, {
      method: 'POST',
      body: new URLSearchParams({ data: query }),
      signal: AbortSignal.any([signal, AbortSignal.timeout(40000)]),
    })
    if (!response.ok) throw new Error('Overpass ' + response.status)
    const data = await response.json()
    if (data.remark) throw new Error(data.remark)
    const places = rankPlaces(data.elements, center, radius)
    if (places.length >= 5 || radius === radii.at(-1)) return places
  }
}
