import { MAP_CONFIG } from './mapConstants';

// Router configuration and management
export const loadRoutingMachine = async (): Promise<boolean> => {
  console.log('🔄 Loading Leaflet Routing Machine...');
  
  return new Promise((resolve) => {
    // Check if already loaded
    if ((window as any).L && (window as any).L.Routing) {
      console.log('✅ Leaflet Routing Machine already loaded');
      resolve(true);
      return;
    }

    // Check if script is already in the document
    const existingScript = document.querySelector('script[src*="leaflet-routing-machine"]');
    if (existingScript) {
      console.log('📄 Leaflet Routing Machine script found, waiting for load...');
      // Wait for it to load
      existingScript.addEventListener('load', () => {
        console.log('✅ Existing Leaflet Routing Machine script loaded');
        resolve(true);
      });
      existingScript.addEventListener('error', () => {
        console.error('❌ Existing Leaflet Routing Machine script failed to load');
        resolve(false);
      });
      return;
    }

    console.log('📥 Loading new Leaflet Routing Machine script...');
    const script = document.createElement('script');
    script.src = MAP_CONFIG.ROUTING_MACHINE_CDN;
    script.onload = () => {
      console.log('✅ Leaflet Routing Machine script loaded successfully');
      console.log('Available routing methods:', (window as any).L?.Routing ? Object.keys((window as any).L.Routing) : 'none');
      resolve(true);
    };
    script.onerror = () => {
      console.error('❌ Failed to load Leaflet Routing Machine script');
      resolve(false);
    };
    
    document.head.appendChild(script);
  });
};

export const createOSRMRouter = (profile: 'driving' | 'walking' = 'driving') => {
  const L = (window as any).L;
  
  console.log(`Creating router for profile: ${profile}`);
  
  try {
    const router = L.Routing.osrmv1({
      serviceUrl: MAP_CONFIG.OSRM_SERVICE_URL,
      profile: profile === 'walking' ? 'foot' : 'driving',
      timeout: MAP_CONFIG.ROUTER_TIMEOUT_MS,
      suppressDemoServerWarning: true,
      // Simplify options for better compatibility
      steps: false,
      overview: 'full',
      geometries: 'geojson'
    });
    
    console.log('Router created successfully:', router);
    return router;
  } catch (error) {
    console.error('Failed to create OSRM router:', error);
    return null;
  }
};

export const testOSRMService = async (point1: any, point2: any): Promise<boolean> => {
  console.log('🧪 Testing OSRM service availability...');
  
  try {
    const testResponse = await fetch(
      `${MAP_CONFIG.OSRM_SERVICE_URL}/driving/${point1.lng},${point1.lat};${point2.lng},${point2.lat}?overview=full&geometries=geojson`,
      { method: 'GET', mode: 'cors' }
    );
    
    if (testResponse.ok) {
      const testData = await testResponse.json();
      console.log('✅ OSRM service is responsive:', {
        status: testResponse.status,
        hasRoutes: !!testData.routes?.length,
        firstRouteDistance: testData.routes?.[0]?.distance,
        firstRouteDuration: testData.routes?.[0]?.duration
      });
      return true;
    } else {
      console.warn('⚠️ OSRM service returned error status:', testResponse.status, testResponse.statusText);
      return false;
    }
  } catch (testError) {
    console.error('❌ OSRM service test failed:', testError);
    return false;
  }
};

export const setupLeafletDefaults = async () => {
  const L = await import('leaflet');
  
  // CRITICAL: Make Leaflet globally available for other parts of MapPanel and plugins
  const Leaflet = L.default || L;
  (window as any).L = Leaflet;
  
  // Fix for default markers in Leaflet
  delete (Leaflet.Icon.Default.prototype as any)._getIconUrl;
  Leaflet.Icon.Default.mergeOptions({
    iconRetinaUrl: MAP_CONFIG.LEAFLET_ICONS.RETINA_URL,
    iconUrl: MAP_CONFIG.LEAFLET_ICONS.ICON_URL,
    shadowUrl: MAP_CONFIG.LEAFLET_ICONS.SHADOW_URL,
  });
  
  return Leaflet;
};