import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  defaultLayers,
  defaultOptions,
  readSession,
  readTheme,
  saveSession,
  saveTheme,
} from '../src/utils/session.js'

function storage(t) {
  const data = new Map()
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (key) => data.get(key) ?? null,
      setItem: (key, value) => data.set(key, value),
      removeItem: (key) => data.delete(key),
    },
  })
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'localStorage', original)
    else delete globalThis.localStorage
  })
  return data
}

test('persist stable pin fields, preferences and theme, and reset only this session', (t) => {
  const data = storage(t)
  data.set('other', 'untouched')
  const point = { lat: 0, lng: 107, name: 'Bandung' }
  const options = { category: 'cafe', radius: 2000, balanced: true }
  const layers = { ...defaultLayers, venues: false }
  assert.equal(readTheme(), 'system')
  assert.ok(saveTheme('dark'))
  assert.ok(saveSession([{ ...point, id: 'temp', loading: true }, point], options, layers))
  const restored = readSession()
  assert.notEqual(restored.locations[0].id, restored.locations[1].id)
  assert.deepEqual(restored.locations[0], { ...point, id: restored.locations[0].id })
  assert.deepEqual(restored.options, options)
  assert.deepEqual(restored.layers, layers)
  assert.ok(saveSession([], defaultOptions, defaultLayers))
  assert.equal(readTheme(), 'dark')
  assert.deepEqual(readSession().locations, [])
  assert.equal(data.get('other'), 'untouched')
  assert.equal(data.size, 2)
})

test('discard malformed coordinates, unsupported filters, and broken stored JSON', (t) => {
  const data = storage(t)
  saveSession(
    [
      { lat: 91, lng: 10, name: 'x' },
      { lat: 0, lng: 'bad', name: 'x' },
    ],
    { category: ['cafe'], radius: 99999, balanced: 'yes' },
    defaultLayers
  )
  const empty = { locations: [], options: defaultOptions, layers: defaultLayers }
  assert.deepEqual(readSession(), empty)
  for (const key of data.keys()) data.set(key, '{invalid')
  assert.deepEqual(readSession(), empty)
  data.set('find-middle-point:theme', 'unsupported')
  assert.equal(readTheme(), 'system')
})

test('blocked storage does not prevent map use', (t) => {
  storage(t)
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    get() {
      throw new Error('blocked')
    },
  })
  assert.equal(readTheme(), 'system')
  assert.deepEqual(readSession().locations, [])
  assert.equal(saveTheme('dark'), false)
  assert.equal(saveSession([], defaultOptions, defaultLayers), false)
})
