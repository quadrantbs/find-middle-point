import { useEffect, useState } from 'react'
import {
  ArrowUpRight,
  Check,
  Coffee,
  Film,
  Link2,
  LoaderCircle,
  ShoppingBag,
  Soup,
  Utensils,
} from 'lucide-react'
import { categories, fixedRadii, formatDistance, mapsLink } from '../utils/places'

const icons = { cafe: Coffee, restaurant: Utensils, fast_food: Soup, mall: ShoppingBag, cinema: Film }
const meters = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 })

function CopyLink({ target, label }) {
  const [status, setStatus] = useState('')
  const url = mapsLink(target)
  useEffect(() => {
    if (status !== 'copied') return
    const timer = setTimeout(() => setStatus(''), 2500)
    return () => clearTimeout(timer)
  }, [status])

  async function copy() {
    try {
      await navigator.clipboard.writeText(url)
      setStatus('copied')
    } catch {
      setStatus('manual')
    }
  }

  return (
    <>
      <button
        className="link copy"
        onClick={copy}
        aria-label={'Copy link to ' + (target.name || 'midpoint')}
      >
        {status === 'copied' ? <Check size={15} /> : <Link2 size={15} />}
        <span aria-live="polite">{status === 'copied' ? 'Copied' : label}</span>
      </button>
      {status === 'manual' && (
        <label className="manual-copy">
          Copy this link manually
          <input readOnly value={url} onFocus={(e) => e.target.select()} />
        </label>
      )}
    </>
  )
}

export default function PlaceRecommendationList({
  sample,
  result,
  locations,
  places,
  select,
  center,
  focus,
  options,
  changeOptions,
}) {
  return (
    <section className="results">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2>Nearby places</h2>
        <CopyLink key={mapsLink(center)} target={center} label="Copy midpoint link" />
      </div>
      {sample && (
        <div className="example-note">
          <span>Bandung · Sample places</span>
          <button className="link" onClick={() => changeOptions({ sample: false })}>Search live <ArrowUpRight size={14} /></button>
        </div>
      )}
      <div className="search-options">
        <select
          value={options.category}
          aria-label="Place category"
          onChange={(e) => changeOptions({ category: e.target.value })}
        >
          <option value="">All categories</option>
          {Object.entries(categories).map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>
        <select
          value={options.radius}
          aria-label="Search radius"
          onChange={(e) => changeOptions({ radius: Number(e.target.value) })}
        >
          <option value={0}>Auto radius</option>
          {fixedRadii.map((r) => (
            <option key={r} value={r}>
              {formatDistance(r)} radius
            </option>
          ))}
        </select>
      </div>
      <div className="sort-mode" role="group" aria-label="Sort places">
        <button aria-pressed={!options.balanced} onClick={() => changeOptions({ balanced: false })}>
          Closest to midpoint
        </button>
        <button aria-pressed={options.balanced} onClick={() => changeOptions({ balanced: true })}>
          Balance distances
        </button>
      </div>
      {result.loading ? (
        <div className="notice" role="status">
          <LoaderCircle className="animate-spin" /> Searching within {formatDistance(result.radius)}…
        </div>
      ) : result.error ? (
        <div className="notice" role="alert">
          Couldn’t load nearby places.
          <button className="link" onClick={result.retry}>
            Try again
          </button>
        </div>
      ) : !places.length ? (
        <p className="notice" role="status">
          {sample ? 'No samples in this category. Try Search live.' : 'No matching places within ' + formatDistance(result.radius) + '.'}
        </p>
      ) : (
        <p>{formatDistance(result.radius)} radius · Straight-line distances from each pin</p>
      )}
      {places.map((place) => {
        const Icon = icons[place.category]
        return (
          <article key={place.id} className={focus?.id === place.id ? 'active' : ''}>
            <button
              className="place"
              onClick={() => select(place)}
              aria-label={'Show ' + place.name + ' on the map'}
            >
              <span className="place-icon">
                <Icon size={19} />
              </span>
              <span className="min-w-0">
                <strong>{place.name}</strong>
                <small>
                  {categories[place.category]} ·{' '}
                  {options.balanced
                    ? meters.format(place.farthest) + ' m from the farthest pin'
                    : formatDistance(place.distance) + ' from the midpoint'}
                </small>
              </span>
            </button>
            <div className="distances flex items-center flex-wrap gap-2">
              {locations.map((loc, i) => (
                <span
                  key={loc.id}
                  title={loc.name}
                  className={options.balanced && place.distances[i] === place.farthest ? 'farthest' : ''}
                >
                  <b>{i + 1}</b>{' '}
                  {options.balanced
                    ? meters.format(place.distances[i]) + ' m'
                    : formatDistance(place.distances[i])}
                </span>
              ))}
            </div>
            <div className="place-actions">
              <CopyLink target={place} label="Copy link" />
              <a href={mapsLink(place)} target="_blank" rel="noreferrer">
                Google Maps <ArrowUpRight size={14} />
              </a>
            </div>
          </article>
        )
      })}
    </section>
  )
}
