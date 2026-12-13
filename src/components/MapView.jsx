import { useEffect, useRef, useState } from 'react'
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  Tooltip,
  Circle,
  Polyline,
  useMapEvents,
} from 'react-leaflet'
import { divIcon, latLngBounds } from 'leaflet'
import { ChevronDown, Layers, Maximize, Minus, Plus } from 'lucide-react'

const bandung = [-6.914, 107.61]
const coords = (p) => [p.lat, p.lng]
const marker = (type, label) =>
  divIcon({
    className: 'pin ' + type,
    html: '<span>' + label + '</span>',
    iconSize: [38, 38],
    iconAnchor: [19, 44],
    popupAnchor: [0, -43],
    ...(type.startsWith('venue') && { iconSize: [21, 21], iconAnchor: [10, 10], popupAnchor: [0, -10] }),
  })
const midpoint = marker('mid', '◎')
const recommendation = marker('venue', '')

function MapEvents({ pin, locations, focus, fit, collapsed }) {
  const timer = useRef()
  const map = useMapEvents({
    click(event) {
      clearTimeout(timer.current)
      const { lat, lng } = event.latlng.wrap()
      timer.current = setTimeout(() => pin({ lat, lng }), 300)
    },
    dblclick() {
      clearTimeout(timer.current)
    },
  })
  useEffect(() => () => clearTimeout(timer.current), [])

  // Address labels can arrive after the coordinates. Only refit for geometry changes.
  const geometry = JSON.stringify(locations.map(coords))
  useEffect(() => {
    function frame() {
      map.invalidateSize({ pan: false })
      const points = JSON.parse(geometry)
      const left = window.matchMedia('(max-width: 720px)').matches ? 0 : 416
      if (focus) {
        map.setView(coords(focus), 16, { animate: false })
        map.panBy([-left / 2, 0], { animate: false })
      } else if (points.length) {
        map.fitBounds(latLngBounds(points), {
          paddingTopLeft: [left + 38, 108],
          paddingBottomRight: [72, 36],
          maxZoom: points.length === 1 ? 15 : 16,
          animate: false,
        })
      } else {
        map.setView(bandung, 13, { animate: false })
        map.panBy([-left / 2, 0], { animate: false })
      }
    }
    frame()
    map.on('resize', frame)
    return () => map.off('resize', frame)
  }, [map, geometry, focus, fit, collapsed])
  return null
}

export default function MapView({
  locations,
  center,
  places,
  focus,
  pin,
  radius,
  clearFocus,
  collapsed,
  layers,
  setLayers,
}) {
  const map = useRef(null)
  const [fit, setFit] = useState(0)
  const [layerOpen, setLayerOpen] = useState(false)
  const [tileError, setTileError] = useState(false)
  const show = (id, group) => layers[group] || focus?.id === id

  return (
    <section className="map-area" aria-label="Location map">
      <MapContainer ref={map} center={bandung} zoom={13} zoomControl={false} minZoom={2} maxZoom={19}>
        <TileLayer
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          eventHandlers={{ tileerror: () => setTileError(true), tileload: () => setTileError(false) }}
        />
        <MapEvents {...{ locations, focus, pin, fit, collapsed }} />
        {center && layers.middle && (
          <>
            <Circle
              center={center}
              radius={radius}
              interactive={false}
              pathOptions={{
                color: 'var(--radius-color)',
                weight: 1.5,
                dashArray: '6 5',
                fillOpacity: 0.09,
              }}
            />
            {layers.origins &&
              locations.map((loc) => (
                <Polyline
                  key={loc.id}
                  positions={[coords(loc), coords(center)]}
                  interactive={false}
                  pathOptions={{
                    color: 'var(--connector-color)',
                    opacity: 0.85,
                    weight: 2.5,
                    dashArray: '4 7',
                  }}
                />
              ))}
            <Marker position={center} icon={midpoint} title="Midpoint" zIndexOffset={800}>
              <Popup>Geographic midpoint</Popup>
            </Marker>
          </>
        )}
        {locations.map(
          (loc, index) =>
            show(loc.id, 'origins') && (
              <Marker
                key={loc.id}
                position={coords(loc)}
                title={loc.name}
                icon={marker('start', index + 1)}
                draggable
                zIndexOffset={600}
                eventHandlers={{
                  dragend: (e) => {
                    const { lat, lng } = e.target.getLatLng().wrap()
                    pin({ lat, lng }, loc.id)
                  },
                }}
              >
                <Popup>{loc.name}</Popup>
              </Marker>
            )
        )}
        {places.map(
          (p) =>
            show(p.id, 'venues') && (
              <Marker
                key={p.id}
                position={coords(p)}
                title={p.name}
                zIndexOffset={focus?.id === p.id ? 900 : 0}
                icon={focus?.id === p.id ? marker('venue chosen', '') : recommendation}
              >
                {focus?.id === p.id ? (
                  <Tooltip permanent direction="top" offset={[0, -12]}>
                    {p.name}
                  </Tooltip>
                ) : (
                  <Popup>{p.name}</Popup>
                )}
              </Marker>
            )
        )}
      </MapContainer>
      <div className="layers">
        <button
          className="map-button"
          aria-expanded={layerOpen}
          onClick={() => setLayerOpen(!layerOpen)}
        >
          <Layers size={18} /> Layers <ChevronDown size={15} />
        </button>
        {layerOpen && (
          <div className="layer-options">
            {Object.entries({
              origins: 'Starting points',
              middle: 'Midpoint',
              venues: 'Nearby places',
            }).map(([key, label]) => (
              <label key={key}>
                <i className={key} /> {label}
                <input
                  type="checkbox"
                  checked={layers[key]}
                  onChange={() => {
                    if (focus && layers[key]) clearFocus()
                    setLayers({ ...layers, [key]: !layers[key] })
                  }}
                />
              </label>
            ))}
          </div>
        )}
      </div>
      {tileError && (
        <div className="tile-error" role="status">
          Map unavailable. Check your connection.
        </div>
      )}
      <div className="controls">
        <button
          aria-label="Show all locations"
          title="Show all locations"
          onClick={() => {
            clearFocus()
            setFit(fit + 1)
          }}
        >
          <Maximize size={19} />
        </button>
        <div>
          <button aria-label="Zoom in" onClick={() => map.current.zoomIn()}>
            <Plus />
          </button>
          <button aria-label="Zoom out" onClick={() => map.current.zoomOut()}>
            <Minus />
          </button>
        </div>
      </div>
    </section>
  )
}
