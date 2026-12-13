// Share one queue across address search and pin moves within this page.
const endpoint = import.meta.env.VITE_GEOCODER_URL || 'https://nominatim.openstreetmap.org'
const cache = new Map()
let queue = Promise.resolve()
let nextRequest = 0

function lookup(path, params, signal) {
  const url =
    endpoint +
    '/' +
    path +
    '?' +
    new URLSearchParams({ format: 'jsonv2', 'accept-language': 'en', ...params })
  const task = queue.then(async () => {
    signal.throwIfAborted()
    if (cache.has(url)) return cache.get(url)
    const wait = nextRequest - Date.now()
    if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait))
    signal.throwIfAborted()
    nextRequest = Date.now() + 1050
    const response = await fetch(url, { signal: AbortSignal.any([signal, AbortSignal.timeout(10000)]) })
    if (!response.ok) throw new Error('Geocoder ' + response.status)
    const data = await response.json()
    if (cache.size >= 100) cache.delete(cache.keys().next().value)
    cache.set(url, data)
    return data
  })
  queue = task.catch(() => {})
  return task
}

export async function searchAddress(query, signal) {
  const hits = await lookup('search', { q: query, limit: 5 }, signal)
  return hits.map((hit) => ({ lat: Number(hit.lat), lng: Number(hit.lon), name: hit.display_name }))
}

export async function addressAt({ lat, lng }, signal) {
  const result = await lookup('reverse', { lat, lon: lng }, signal)
  return result.display_name
}
