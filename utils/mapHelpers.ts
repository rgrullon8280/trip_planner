import { MAP_CONFIG } from './mapConstants';

// Route cache interfaces
export interface CachedRoute {
  coordinates: [number, number][];
  profile: 'driving' | 'walking';
  timestamp: number;
  success: boolean;
}

export interface RouteCache {
  [key: string]: CachedRoute;
}

// Route cache utility functions
export const generateRouteKey = (from: any, to: any, profile: 'driving' | 'walking'): string => {
  const fromKey = `${from.lat.toFixed(6)},${from.lng.toFixed(6)}`;
  const toKey = `${to.lat.toFixed(6)},${to.lng.toFixed(6)}`;
  return `${fromKey}->${toKey}-${profile}`;
};

export const getCachedRoute = (
  routeCache: RouteCache, 
  from: any, 
  to: any, 
  profile: 'driving' | 'walking'
): CachedRoute | null => {
  const key = generateRouteKey(from, to, profile);
  const cached = routeCache[key];
  
  if (cached) {
    // Check if cache is still valid
    const isValid = Date.now() - cached.timestamp < MAP_CONFIG.CACHE_VALIDITY_MS;
    if (isValid) {
      console.log(`📋 Using cached route for ${key}`);
      return cached;
    } else {
      // Remove expired cache entry
      delete routeCache[key];
      console.log(`🗑️ Expired cache entry removed for ${key}`);
    }
  }
  
  return null;
};

export const setCachedRoute = (
  routeCache: RouteCache,
  from: any, 
  to: any, 
  profile: 'driving' | 'walking', 
  coordinates: [number, number][], 
  success: boolean
) => {
  const key = generateRouteKey(from, to, profile);
  routeCache[key] = {
    coordinates,
    profile,
    timestamp: Date.now(),
    success
  };
  console.log(`💾 Cached route for ${key} (${success ? 'success' : 'failed'})`);
};

export const clearRouteCache = (routeCache: RouteCache) => {
  const cacheSize = Object.keys(routeCache).length;
  const cacheKeys = Object.keys(routeCache);
  Object.keys(routeCache).forEach(key => delete routeCache[key]);
  console.log(`🧹 Cleared route cache (${cacheSize} entries removed)`, {
    clearedKeys: cacheKeys,
    cacheNowEmpty: Object.keys(routeCache).length === 0
  });
};

// Date formatting utility
export const formatDateRange = (startDate: string, endDate: string): string => {
  // Parse dates without timezone conversion by explicitly creating in local timezone
  const start = new Date(startDate + 'T00:00:00');
  const end = new Date(endDate + 'T00:00:00');
  
  const options: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric' };
  
  if (start.getFullYear() !== end.getFullYear()) {
    return `${start.toLocaleDateString('en-US', { ...options, year: 'numeric' })} – ${end.toLocaleDateString('en-US', { ...options, year: 'numeric' })}`;
  } else if (start.getMonth() !== end.getMonth()) {
    return `${start.toLocaleDateString('en-US', options)} – ${end.toLocaleDateString('en-US', options)}`;
  } else {
    return `${start.toLocaleDateString('en-US', { month: 'short' })} ${start.getDate()}–${end.getDate()}`;
  }
};

// Debounce utility
export const createDebounce = <T extends (...args: any[]) => any>(func: T, wait: number): T => {
  let timeout: NodeJS.Timeout;
  return ((...args: any[]) => {
    clearTimeout(timeout);
    timeout = setTimeout(() => func.apply(this, args), wait);
  }) as T;
};

// Map cleanup utilities
export const clearMapLayers = (map: any, layerRefs: any[][]) => {
  layerRefs.forEach(layersArray => {
    layersArray.forEach(layer => {
      try {
        map.removeLayer(layer);
      } catch (err) {
        // Layer might already be removed
      }
    });
    layersArray.length = 0; // Clear the array
  });
};

export const clearMapControls = (map: any, controlRefs: any[][]) => {
  controlRefs.forEach(controlsArray => {
    controlsArray.forEach(control => {
      try {
        map.removeControl(control);
      } catch (err) {
        // Control might already be removed
      }
    });
    controlsArray.length = 0; // Clear the array
  });
};