import test from 'node:test'
import assert from 'node:assert/strict'
import { example, examplePlaces, isExample } from '../src/utils/example.js'
import { recommendations } from '../src/utils/places.js'
import { calculateMiddlePoint } from '../src/utils/calculateMiddlePoint.js'

test('Bandung sample uses the same ranking, filters and bounds as live results', () => {
  const places = examplePlaces(calculateMiddlePoint(example))
  assert.equal(places.length, 7)
  assert.equal(places[0].name, 'Praoe Seafood')
  assert.equal(recommendations(places, example, { balanced: true })[0].name, 'Point Coffee')
  assert.equal(recommendations(places, example, { category: 'cafe' }).length, 2)
  assert.ok(isExample(example))
  assert.ok(!isExample([example[0], { ...example[1], lat: 0 }]))
})
