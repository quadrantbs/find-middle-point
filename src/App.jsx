import { useEffect, useRef, useState } from 'react'
import { CircleHelp, ChevronDown, X, ArrowRight, RotateCcw, Route } from 'lucide-react'
import { calculateMiddlePoint } from './utils/calculateMiddlePoint'
import { addressAt } from './utils/geocoding'
import { nearby, recommendations } from './utils/places'
import { defaultLayers, defaultOptions, readSession, saveSession } from './utils/session'
import ThemePicker from './components/ThemePicker'
import MapView from './components/MapView'
import LocationInput from './components/LocationInput'
import LocationList from './components/LocationList'
import PlaceRecommendationList from './components/PlaceRecommendationList'

import { example, examplePlaces, isExample } from './utils/example'

function usePlaces(center, fixedRadius) {
  const [result, setResult] = useState(null)
  const [attempt, setAttempt] = useState(0)
  const lat = center?.lat
  const lng = center?.lng
  const key = [lat, lng, fixedRadius, attempt].join('/')
  useEffect(() => {
    if (lat == null) return
    const controller = new AbortController()
    const { signal } = controller
    let radius = fixedRadius || 400
    const timer = setTimeout(async () => {
      try {
        const places = await nearby(
          { lat, lng },
          signal,
          (value) => {
            radius = value
            setResult({ key, radius, loading: true })
          },
          fixedRadius
        )
        if (!signal.aborted) setResult({ key, radius, places })
      } catch {
        if (!signal.aborted) setResult({ key, radius, error: true })
      }
    }, 350)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [key, lat, lng, fixedRadius])
  return {
    ...(result?.key === key ? result : { radius: fixedRadius || 400, loading: true }),
    retry: () => setAttempt((n) => n + 1),
  }
}

export default function App() {
  const [session, setSession] = useState(readSession)
  const { locations, options, layers } = session
  const latestSession = useRef(session)
  const [collapsed, setCollapsed] = useState(false)
  const [focus, setFocus] = useState(null)
  const [themeSaved, setThemeSaved] = useState(true)
  const [sessionSaved, setSessionSaved] = useState(true)
  const pending = useRef(new Map())
  const help = useRef(null)
  const center = locations.length > 1 ? calculateMiddlePoint(locations) : null
  const sample = options.sample && !options.radius && isExample(locations)
  const live = usePlaces(sample ? null : center, options.radius)
  const result = sample ? { radius: 400, places: examplePlaces(center) } : live
  const places = recommendations(result.places || [], locations, options)

  function changeSession(patch) {
    // Reverse geocoding may finish after a different pin or filter was changed.
    const next = { ...latestSession.current, ...patch }
    latestSession.current = next
    setSession(next)
    setSessionSaved(saveSession(next.locations, next.options, next.layers))
  }

  function update(next, settings = {}) {
    changeSession({ locations: next, options: { ...options, sample: false }, ...settings })
    setFocus(null)
    setCollapsed(false)
  }

  function select(point) {
    setFocus({ ...point })
    if (window.matchMedia('(max-width: 720px)').matches) setCollapsed(true)
  }

  function remove(id) {
    pending.current.get(id)?.abort()
    update(locations.filter((loc) => loc.id !== id))
  }

  function reset() {
    pending.current.forEach((controller) => controller.abort())
    update([], { options: defaultOptions, layers: defaultLayers })
  }

  async function pin(point, id = crypto.randomUUID()) {
    pending.current.get(id)?.abort()
    const controller = new AbortController()
    pending.current.set(id, controller)
    const fallback = point.lat.toFixed(5) + ', ' + point.lng.toFixed(5)
    const item = { ...point, id, name: fallback, loading: true }
    const prev = latestSession.current.locations
    update(prev.some((p) => p.id === id) ? prev.map((p) => (p.id === id ? item : p)) : [...prev, item])
    const name = await addressAt(point, controller.signal).catch(() => null)
    if (pending.current.get(id) !== controller) return
    pending.current.delete(id)
    if (!controller.signal.aborted) {
      changeSession({
        locations: latestSession.current.locations.map((p) =>
          p.id === id ? { ...item, loading: false, name: name || fallback } : p
        ),
      })
    }
  }

  return (
    <main className={collapsed ? 'workspace collapsed' : 'workspace'}>
      <MapView
        {...{ locations, center, places, focus, pin, collapsed, layers }}
        setLayers={(next) => changeSession({ layers: next })}
        clearFocus={() => setFocus(null)}
        radius={result.radius}
      />
      <ThemePicker onSave={setThemeSaved} />
      <section className="panel" aria-label="Midpoint finder">
        <header className="flex items-center gap-3">
          <img src="/pin.svg" alt="" width="38" height="38" />
          <h1 className="grow">Find Middle Point</h1>
          <button
            className="icon"
            aria-label="How it works"
            title="How it works"
            onClick={() => help.current.showModal()}
          >
            <CircleHelp />
          </button>
          <button
            className="icon fold"
            aria-label={collapsed ? 'Open panel' : 'Close panel'}
            aria-expanded={!collapsed}
            onClick={() => setCollapsed(!collapsed)}
          >
            <ChevronDown />
          </button>
        </header>
        <div className="panel-body">
          {(!sessionSaved || !themeSaved) && (
            <p className="storage-warning" role="status">
              Your browser couldn’t save these changes. Your previous session may still be saved.
            </p>
          )}
          <div className="inputs">
            <div className="flex items-center justify-between mb-3">
              <h2>Starting points</h2>
              {(locations.length > 0 ||
                Object.values(layers).includes(false) ||
                options.radius > 0 ||
                options.category ||
                options.balanced) && (
                <button className="link" onClick={reset}>
                  <RotateCcw size={14} /> Reset
                </button>
              )}
            </div>
            <LocationList {...{ locations, remove, select }} />
            <LocationInput
              key={locations.length}
              add={(point) => update([...locations, { ...point, id: crypto.randomUUID() }])}
            />
          </div>
          {locations.length < 2 ? (
            <div className="welcome">
              <img src="/meeting.svg" width="240" height="142" alt="" />
              <h2>{locations.length ? 'Add one more location' : 'Where should we meet?'}</h2>
              <p>
                {locations.length
                  ? 'Add a second starting point to see the midpoint and nearby places.'
                  : 'Search for at least two locations or drop pins on the map to find your midpoint.'}
              </p>
              {!locations.length && (
                <button className="demo" onClick={() => update(example, { options: { ...defaultOptions, sample: true } })}>
                  <Route size={18} /> Try the Bandung example <ArrowRight size={16} />
                </button>
              )}
            </div>
          ) : !center ? (
            <p className="notice">These locations have no unique midpoint. Move a pin to find one.</p>
          ) : (
            <PlaceRecommendationList
              sample={sample}
              {...{ result, locations, places, select, center, options, focus }}
              changeOptions={(patch) => {
                setFocus(null)
                changeSession({ options: { ...options, ...patch, ...(patch.radius ? { sample: false } : {}) } })
              }}
            />
          )}
        </div>
      </section>
      <dialog ref={help} aria-label="How it works">
        <div className="flex items-center justify-between">
          <h2>How it works</h2>
          <button className="icon" aria-label="Close" onClick={() => help.current.close()}>
            <X />
          </button>
        </div>
        <ol className="list-decimal pl-5 space-y-3 my-4">
          <li>
            Search for a place and press Enter, or click the map to drop a pin. Drag a pin to move it.
          </li>
          <li>Add another starting point. The orange pin marks the geographic midpoint.</li>
          <li>
            Choose a fixed radius or let the search expand up to 5 km. Select “Balance distances” to
            minimize the distance for whoever has the farthest to travel.
          </li>
          <li>
            Select a place to see it on the map. Compare straight-line distances from each pin. Travel
            times may vary.
          </li>
          <li>
            Copy a Google Maps link to the midpoint or a place. The link includes only the destination
            coordinates.
          </li>
        </ol>
        <p className="mb-3">
          This browser saves your theme, pin names and coordinates, category, radius, sort order, and map
          layers. Select “Reset” to clear the session and keep your theme.
        </p>
        <p>
          Nominatim receives your searches and the coordinates of pins you drop or move. VK Maps receives
          the search area around the midpoint. Use public places and avoid private addresses.
        </p>
      </dialog>
    </main>
  )
}
