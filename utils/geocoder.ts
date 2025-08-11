const GEOCODE_CACHE_KEY = 'geocode-cache-v1';

interface GeocodeResult {
  latitude: number;
  longitude: number;
}

interface GeocodeCache {
  [key: string]: GeocodeResult;
}

// Load cache from localStorage
let geocodeCache: GeocodeCache = {};
try {
  const cached = localStorage.getItem(GEOCODE_CACHE_KEY);
  if (cached) {
    geocodeCache = JSON.parse(cached);
  }
} catch (error) {
  console.warn('Failed to load geocode cache:', error);
  geocodeCache = {};
}

// Save cache to localStorage
function saveCache() {
  try {
    localStorage.setItem(GEOCODE_CACHE_KEY, JSON.stringify(geocodeCache));
  } catch (error) {
    console.warn('Failed to save geocode cache:', error);
  }
}

export async function geocodeAddress(address: string): Promise<GeocodeResult | null> {
  if (!address) return null;
  
  const key = address.trim().toLowerCase();
  
  // Check cache first
  if (geocodeCache[key]) {
    return geocodeCache[key];
  }

  // Polite delay between requests to respect Nominatim usage policy
  await new Promise(resolve => setTimeout(resolve, 400));

  try {
    const url = 'https://nominatim.openstreetmap.org/search?format=jsonv2&q=' + encodeURIComponent(address);
    const response = await fetch(url, {
      headers: {
        'Accept-Language': 'en',
        // Note: User-Agent header is not settable in browsers for security reasons
      }
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    const data = await response.json();
    
    if (!Array.isArray(data) || data.length === 0) {
      return null;
    }

    const { lat, lon } = data[0];
    const result: GeocodeResult = {
      latitude: Number(lat),
      longitude: Number(lon)
    };

    // Cache the result
    geocodeCache[key] = result;
    saveCache();

    return result;
  } catch (error) {
    console.error('Geocoding error for address:', address, error);
    return null;
  }
}

export function composeAddress(row: any): string {
  // Try to compose a fallback address from available fields
  const parts = [
    row.hotel_name,
    row.city_or_area,
    row.country || 'Italy' // Default to Italy for the sample data
  ].filter(Boolean);
  
  return parts.join(', ');
}

export function clearGeocodeCache(): void {
  geocodeCache = {};
  try {
    localStorage.removeItem(GEOCODE_CACHE_KEY);
  } catch (error) {
    console.warn('Failed to clear geocode cache:', error);
  }
}

export function getCacheSize(): number {
  return Object.keys(geocodeCache).length;
}