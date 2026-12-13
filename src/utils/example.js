import { rankPlaces } from './places.js'

export const example = [
  { id: 'a', name: 'Gedung Sate, Bandung', lat: -6.90248, lng: 107.61881 },
  { id: 'b', name: 'Alun-Alun Bandung, Bandung', lat: -6.92186, lng: 107.60695 },
]

export function isExample(locations) {
  return (
    locations.length === example.length &&
    locations.every(({ lat, lng }, i) => lat === example[i].lat && lng === example[i].lng)
  )
}

// © OpenStreetMap contributors, ODbL. See README for the snapshot source.
const nodes = [
  [4320853779, 'Praoe Seafood', 'restaurant', -6.914155, 107.6135284],
  [14423727571, 'Point Coffee', 'cafe', -6.912177, 107.6106502],
  [13595567572, 'Roemah Helena', 'restaurant', -6.9095556, 107.6113091],
  [13595563366, 'Ayam Sari Rasa', 'restaurant', -6.9095088, 107.6111162],
  [14418948716, 'Kopi Kenangan', 'cafe', -6.9095455, 107.6104067],
  [11987473754, "D'Cost", 'restaurant', -6.9091554, 107.6109231],
  [119760376, 'J.Co', 'fast_food', -6.9094945, 107.6108579],
].map(([id, name, amenity, lat, lon]) => ({ type: 'node', id, tags: { name, amenity }, lat, lon }))

export function examplePlaces(center) {
  return rankPlaces(nodes, center, 400)
}
