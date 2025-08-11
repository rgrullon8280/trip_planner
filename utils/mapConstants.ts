// Map-related constants and configuration
export const MAP_CONFIG = {
  // Default map center and zoom
  DEFAULT_CENTER: [45.4654, 9.1859] as [number, number],
  DEFAULT_ZOOM: 8,
  
  // Zoom settings
  MAX_ZOOM_LEVEL: 15,
  STOP_ZOOM_LEVEL: 13,
  BOUNDS_PADDING: [50, 50] as [number, number],
  SINGLE_STOP_PADDING: [24, 24] as [number, number],
  
  // Timing and performance
  ZOOM_DEBOUNCE_MS: 100,
  ROUTE_PROCESSING_DELAY_MS: 100,
  ROUTER_TIMEOUT_MS: 15000,
  
  // Route cache
  CACHE_VALIDITY_MS: 60 * 60 * 1000, // 1 hour
  
  // Map tiles
  TILE_LAYER_URL: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
  TILE_ATTRIBUTION: '© OpenStreetMap contributors',
  
  // OSRM routing
  OSRM_SERVICE_URL: 'https://router.project-osrm.org/route/v1',
  ROUTING_MACHINE_CDN: 'https://unpkg.com/leaflet-routing-machine@latest/dist/leaflet-routing-machine.js',
  
  // Leaflet icons
  LEAFLET_ICONS: {
    RETINA_URL: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
    ICON_URL: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
    SHADOW_URL: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png'
  },
  
  // Marker styling
  MARKER_SIZE: [32, 32] as [number, number],
  MARKER_ANCHOR: [16, 16] as [number, number],
  
  // Line styling
  ROUTE_LINE: {
    weight: 5,
    opacity: 0.9,
    color: '#030213'
  },
  
  FALLBACK_LINE: {
    weight: 4,
    opacity: 0.75,
    dashArray: '6,6',
    color: '#ff6b6b' // Red for fallback routing
  },
  
  CACHED_SUCCESS_LINE: {
    weight: 5,
    opacity: 0.9,
    color: '#4CAF50' // Green for successful cached routes
  },
  
  CACHED_FAILED_LINE: {
    weight: 5,
    opacity: 0.9,
    color: '#ff6b6b' // Red for failed cached routes
  }
} as const;

export const TOOLTIP_CONFIG = {
  direction: 'top' as const,
  offset: [0, -20] as [number, number],
  className: 'custom-tooltip'
} as const;