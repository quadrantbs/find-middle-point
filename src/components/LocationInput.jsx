import { useEffect, useRef, useState } from 'react'
import { Search, MapPin, LoaderCircle, X } from 'lucide-react'
import { searchAddress } from '../utils/geocoding'

export default function LocationInput({ add }) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState([])
  const [status, setStatus] = useState('')
  const pending = useRef(null)
  useEffect(() => () => pending.current?.abort(), [])

  function reset(value) {
    pending.current?.abort()
    setQuery(value)
    setResults([])
    setStatus('')
  }

  async function search(event) {
    event.preventDefault()
    if (!query.trim()) return
    reset(query)
    const controller = new AbortController()
    pending.current = controller
    setStatus('loading')
    try {
      const hits = await searchAddress(query.trim(), controller.signal)
      if (controller.signal.aborted) return
      setResults(hits)
      setStatus(hits.length ? '' : 'No locations found. Try another name.')
    } catch {
      if (!controller.signal.aborted) setStatus('Search failed. Try again or drop a pin on the map.')
    }
  }

  return (
    <form
      onSubmit={search}
      onKeyDown={(e) => {
        if (e.key === 'Escape') reset('')
      }}
    >
      <div className="search-box flex items-center gap-2">
        <Search size={19} />
        <input
          aria-label="Search for a location"
          placeholder="Address or place"
          value={query}
          onChange={(e) => reset(e.target.value)}
        />
        {query && (
          <button className="icon" type="button" aria-label="Clear search" onClick={() => reset('')}>
            <X size={16} />
          </button>
        )}
        <button type="submit" className="search-btn" disabled={status === 'loading'}>
          {status === 'loading' ? (
            <LoaderCircle aria-label="Searching" className="animate-spin" size={18} />
          ) : (
            'Search'
          )}
        </button>
      </div>
      {status && status !== 'loading' && (
        <p className="search-msg" role="status">
          {status}
        </p>
      )}
      {results.map((place, i) => (
        <button type="button" className="hit" key={i} onClick={() => add(place)}>
          <MapPin size={17} />
          <span>{place.name}</span>
        </button>
      ))}
    </form>
  )
}
