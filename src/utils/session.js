import { categories, fixedRadii } from './places.js'

const sessionKey = 'find-middle-point:session:v1'
const themeKey = 'find-middle-point:theme'
export const defaultOptions = { category: '', balanced: false, radius: 0 }
export const defaultLayers = { origins: true, middle: true, venues: true }

export function readTheme() {
  try {
    const value = localStorage.getItem(themeKey)
    if (value === 'light' || value === 'dark') return value
  } catch {
    // Storage can be blocked even when the page itself loads normally.
  }
  return 'system'
}

export function saveTheme(theme) {
  try {
    localStorage.setItem(themeKey, theme)
    return true
  } catch {
    return false
  }
}

function isPin(pin) {
  return (
    Number.isFinite(pin?.lat) &&
    Math.abs(pin.lat) <= 90 &&
    Number.isFinite(pin.lng) &&
    Math.abs(pin.lng) <= 180 &&
    typeof pin.name === 'string'
  )
}

export function readSession() {
  try {
    const saved = JSON.parse(localStorage.getItem(sessionKey))
    if (saved && Array.isArray(saved.locations)) {
      const { options, layers } = saved
      return {
        locations: saved.locations
          .filter(isPin)
          .map(({ lat, lng, name }, index) => ({ lat, lng, name, id: 'restored-' + index })),
        options: {
          category:
            typeof options?.category === 'string' && Object.hasOwn(categories, options.category)
              ? options.category
              : '',
          radius: fixedRadii.includes(options?.radius) ? options.radius : 0,
          balanced: options?.balanced === true,
          ...(options?.sample === true ? { sample: true } : {}),
        },
        layers: {
          origins: layers?.origins !== false,
          middle: layers?.middle !== false,
          venues: layers?.venues !== false,
        },
      }
    }
  } catch {
    // A missing or malformed session should never block the map.
  }
  return { locations: [], options: defaultOptions, layers: defaultLayers }
}

export function saveSession(locations, options, layers) {
  try {
    if (
      !locations.length &&
      !options.category &&
      !options.balanced &&
      !options.radius &&
      layers.origins &&
      layers.middle &&
      layers.venues
    ) {
      localStorage.removeItem(sessionKey)
    } else {
      localStorage.setItem(
        sessionKey,
        JSON.stringify({
          locations: locations.map(({ lat, lng, name }) => ({ lat, lng, name })),
          options,
          layers,
        })
      )
    }
    return true
  } catch {
    return false
  }
}
