import { X } from 'lucide-react'

export default function LocationList({ locations, remove, select }) {
  return (
    <ol>
      {locations.map((loc, index) => (
        <li className="origin flex items-center gap-2" key={loc.id}>
          <button
            className="flex items-center gap-3 min-w-0 grow"
            onClick={() => select(loc)}
            title={loc.name}
          >
            <span className="number">{index + 1}</span>
            <span className="truncate">{loc.loading ? 'Finding address…' : loc.name}</span>
          </button>
          <button
            className="icon"
            aria-label={'Remove location ' + (index + 1)}
            onClick={() => remove(loc.id)}
          >
            <X size={17} />
          </button>
        </li>
      ))}
    </ol>
  )
}
