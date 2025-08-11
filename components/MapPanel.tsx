import { useEffect, useRef, useState, useCallback, memo } from 'react';
import { TripOption, Activity } from '../types/trip';
import { createActivityMapIcon, getActivityColor, getActivityIcon } from '../utils/activityUtils';
import { Button } from './ui/button';
import { Switch } from './ui/switch';
import { Eye, EyeOff, Route, RouteOff, ExternalLink } from 'lucide-react';

// Import extracted utilities
import { MAP_CONFIG, TOOLTIP_CONFIG } from '../utils/mapConstants';
import { 
  RouteCache, 
  getCachedRoute, 
  setCachedRoute, 
  clearRouteCache,
  createDebounce,
  clearMapLayers,
  clearMapControls
} from '../utils/mapHelpers';
import { createStopTooltip, createActivityTooltip, createStopPopup } from '../utils/mapTooltips';
import { loadRoutingMachine, createOSRMRouter, testOSRMService, setupLeafletDefaults } from '../utils/routerUtils';

interface MapPanelProps {
  selectedOption: TripOption | null;
  expandedStops: Set<string>;
  dayRouteEnabled: Record<string, boolean>;
  dayRouteProfile: 'walk' | 'drive';
  selectedActivity: Activity | null;
  focusedStopId: string | null;
  selectedStopId: string | null;
  showActivityMarkers: boolean;
  showLocalRoutes: boolean;
  highlightedStopId: string | null;
  highlightedActivityId: string | null;
  onStopClick?: (stopIndex: number) => void;
  onActivityClick?: (activity: Activity) => void;
  onStopMarkerClick?: (stopId: string) => void;
  onActivityMarkerClick?: (activity: Activity) => void;
  onToggleActivityMarkers?: () => void;
  onToggleLocalRoutes?: () => void;
  cacheInvalidationKey?: number;
}

export const MapPanel = memo(function MapPanel({ 
  selectedOption, 
  expandedStops, 
  dayRouteEnabled, 
  dayRouteProfile, 
  selectedActivity,
  focusedStopId,
  selectedStopId,
  showActivityMarkers,
  showLocalRoutes,
  highlightedStopId,
  highlightedActivityId,
  onStopClick,
  onActivityClick,
  onStopMarkerClick,
  onActivityMarkerClick,
  onToggleActivityMarkers,
  onToggleLocalRoutes,
  cacheInvalidationKey = 0
}: MapPanelProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);
  const markersRef = useRef<any[]>([]);
  const activityMarkersRef = useRef<any[]>([]);
  const localRouteControlsRef = useRef<any[]>([]);
  
  // Globals to manage cleanup between option changes
  const routeControlsRef = useRef<any[]>([]);
  const dayRouteControlsRef = useRef<any[]>([]);
  const fallbackLinesRef = useRef<any[]>([]);
  const routeGroupRef = useRef<any>(null);
  const routingMachineLoadedRef = useRef<boolean>(false);
  
  // Route cache
  const routeCacheRef = useRef<RouteCache>({});
  
  // Control panel state
  const [controlsVisible, setControlsVisible] = useState(true);

  // Debounce utility for performance optimization
  const debounce = useCallback(createDebounce, []);

  useEffect(() => {
    // Dynamically import Leaflet to avoid SSR issues
    const initializeMap = async () => {
      if (typeof window === 'undefined' || !mapRef.current) return;

      const Leaflet = await setupLeafletDefaults();

      if (!mapInstanceRef.current) {
        mapInstanceRef.current = Leaflet.map(mapRef.current).setView(MAP_CONFIG.DEFAULT_CENTER, MAP_CONFIG.DEFAULT_ZOOM);
        
        Leaflet.tileLayer(MAP_CONFIG.TILE_LAYER_URL, {
          attribution: MAP_CONFIG.TILE_ATTRIBUTION
        }).addTo(mapInstanceRef.current);
      }

      // Load Leaflet Routing Machine once
      routingMachineLoadedRef.current = await loadRoutingMachine();
    };

    initializeMap();

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  // Handle cache invalidation
  useEffect(() => {
    if (cacheInvalidationKey > 0) {
      console.log(`🔄 Cache invalidation triggered (key: ${cacheInvalidationKey})`);
      clearRouteCache(routeCacheRef.current);
      
      // Re-render routes to show the effect of cache invalidation
      if (selectedOption && selectedOption.stops.length > 0) {
        console.log('🔄 Re-rendering routes after cache invalidation');
        renderOptionWithRouting(selectedOption.stops);
      }
    }
  }, [cacheInvalidationKey, selectedOption]);

  useEffect(() => {
    console.log('🗺️ Map render effect triggered:', {
      hasMap: !!mapInstanceRef.current,
      hasOption: !!selectedOption,
      stopCount: selectedOption?.stops?.length || 0
    });
    
    if (!mapInstanceRef.current || !selectedOption) return;

    renderOptionWithRouting(selectedOption.stops);
  }, [selectedOption]);

  // Update activity markers when expanded stops or day routes change
  useEffect(() => {
    if (!mapInstanceRef.current || !selectedOption) return;

    // Call async function
    updateActivityMarkers().catch(console.error);
  }, [expandedStops, dayRouteEnabled, dayRouteProfile, selectedActivity, showActivityMarkers, selectedStopId, highlightedActivityId]);

  // Handle selected stop changes - zoom to stop or zoom out to full trip
  useEffect(() => {
    if (!mapInstanceRef.current || !selectedOption) return;

    const L = (window as any).L;
    if (!L) return;

    console.log('🔍 Zoom effect triggered for selectedStopId:', selectedStopId);

    // Add a small delay to ensure map and markers are ready
    const performZoom = () => {
      if (selectedStopId) {
        // Zoom to selected stop including activities
        const stop = selectedOption.stops.find(s => s.stop_id === selectedStopId);
        if (stop) {
          console.log('🎯 Zooming to stop:', stop.city_or_area);
          
          // Collect all coordinates for this stop (stop + activities)
          const coordinates: [number, number][] = [[stop.latitude, stop.longitude]];
          
          // Add activity coordinates if we're showing activity markers
          if (showActivityMarkers && stop.activitiesByDate) {
            stop.activitiesByDate.forEach(day => {
              day.activities.forEach(activity => {
                if (activity.latitude && activity.longitude) {
                  coordinates.push([activity.latitude, activity.longitude]);
                }
              });
            });
          }

          console.log('📍 Zoom coordinates for stop:', coordinates.length, 'points');

          // Create bounds and fit if we have multiple coordinates
          if (coordinates.length > 1) {
            const bounds = L.latLngBounds(coordinates);
            console.log('📐 Fitting to bounds with', coordinates.length, 'coordinates');
            try {
              mapInstanceRef.current.fitBounds(bounds, { 
                padding: MAP_CONFIG.BOUNDS_PADDING,
                maxZoom: MAP_CONFIG.MAX_ZOOM_LEVEL
              });
              console.log('✅ Map fitBounds successful');
            } catch (error) {
              console.error('❌ Map fitBounds failed:', error);
              // Fallback to simple setView
              mapInstanceRef.current.setView([stop.latitude, stop.longitude], MAP_CONFIG.STOP_ZOOM_LEVEL);
            }
          } else {
            // Single point - just center and zoom
            console.log('📌 Setting view to stop coordinate');
            try {
              mapInstanceRef.current.setView([stop.latitude, stop.longitude], MAP_CONFIG.STOP_ZOOM_LEVEL);
              console.log('✅ Map setView successful');
            } catch (error) {
              console.error('❌ Map setView failed:', error);
            }
          }
        }
      } else {
        // Zoom out to show all stops
        if (selectedOption.stops.length > 0) {
          console.log('🌍 Zooming out to show all stops');
          const coords = selectedOption.stops.map(s => [s.latitude, s.longitude] as [number, number]);
          const bounds = L.latLngBounds(coords);
          try {
            mapInstanceRef.current.fitBounds(bounds, { padding: MAP_CONFIG.BOUNDS_PADDING });
            console.log('✅ Zoom out successful');
          } catch (error) {
            console.error('❌ Zoom out failed:', error);
          }
        }
      }
    };

    // Debounce zoom operations to prevent lag during rapid selections
    const debouncedZoom = debounce(performZoom, MAP_CONFIG.ZOOM_DEBOUNCE_MS);
    debouncedZoom();
    
    return () => {
      // Cleanup is handled by the debounce function
    };
  }, [selectedStopId, selectedOption, showActivityMarkers, debounce]);

  // Handle local routing for selected stops
  useEffect(() => {
    if (!mapInstanceRef.current || !selectedOption || !selectedStopId || !showLocalRoutes) {
      clearLocalRoutes();
      return;
    }

    const stop = selectedOption.stops.find(s => s.stop_id === selectedStopId);
    if (!stop || !expandedStops.has(selectedStopId)) {
      clearLocalRoutes();
      return;
    }

    addLocalRoutes(stop);
  }, [selectedStopId, selectedOption, expandedStops, showLocalRoutes, dayRouteProfile]);

  const clearLocalRoutes = () => {
    clearMapControls(mapInstanceRef.current, [localRouteControlsRef.current]);
  };

  const clearRoutes = () => {
    const map = mapInstanceRef.current;
    if (!map) return;

    // Clear all controls and layers using helper functions
    clearMapControls(map, [
      routeControlsRef.current,
      dayRouteControlsRef.current,
      localRouteControlsRef.current
    ]);
    
    clearMapLayers(map, [
      markersRef.current,
      activityMarkersRef.current,
      fallbackLinesRef.current
    ]);
    
    // Clear route group
    if (routeGroupRef.current) {
      try {
        map.removeLayer(routeGroupRef.current);
      } catch (err) {
        // Layer might already be removed
      }
      routeGroupRef.current = null;
    }
  };

  const renderOptionWithRouting = async (stops: typeof selectedOption.stops) => {
    console.log('🎯 renderOptionWithRouting called with', stops.length, 'stops');
    
    const L = await import('leaflet');
    const Leaflet = L.default || L;

    clearRoutes();

    const waypoints = stops.map(s => Leaflet.latLng(Number(s.latitude), Number(s.longitude)));
    console.log('📍 Created waypoints:', waypoints.length, waypoints);

    // Test OSRM service availability
    if (routingMachineLoadedRef.current && waypoints.length >= 2) {
      await testOSRMService(waypoints[0], waypoints[1]);
    }

    // Add numbered stop markers with enhanced tooltips
    console.log('🏷️ Adding', stops.length, 'stop markers to map');
    stops.forEach((s, i) => {
      console.log(`📌 Adding marker ${i + 1} for ${s.city_or_area} at [${s.latitude}, ${s.longitude}]`);
      
      const isHighlighted = highlightedStopId === s.stop_id;
      const pulseClass = isHighlighted ? 'animate-pulse' : '';
      
      const icon = Leaflet.divIcon({
        className: 'custom-map-marker',
        html: `<div class="w-8 h-8 bg-primary text-primary-foreground rounded-full flex items-center justify-center text-sm font-medium border-2 border-white shadow-lg ${pulseClass}">${i + 1}</div>`,
        iconSize: MAP_CONFIG.MARKER_SIZE,
        iconAnchor: MAP_CONFIG.MARKER_ANCHOR
      });

      const marker = Leaflet.marker([s.latitude, s.longitude], { icon })
        .bindTooltip(createStopTooltip(s, i), TOOLTIP_CONFIG)
        .bindPopup(createStopPopup(s))
        .on('click', () => {
          console.log('🖱️ Stop marker clicked:', s.stop_id);
          // Use onStopMarkerClick for stop marker clicks - it handles both selection and zoom
          onStopMarkerClick?.(s.stop_id);
        })
        .addTo(mapInstanceRef.current);

      markersRef.current.push(marker);
      console.log(`✅ Marker ${i + 1} added successfully`);
    });
    
    console.log('🎉 All', stops.length, 'markers added. Total markers in ref:', markersRef.current.length);

    // Create route group for bounds calculation
    routeGroupRef.current = Leaflet.featureGroup().addTo(mapInstanceRef.current);

    const drawFallbackLeg = (a: any, b: any, isDashed: boolean = true) => {
      const lineOptions = isDashed ? MAP_CONFIG.FALLBACK_LINE : MAP_CONFIG.ROUTE_LINE;
      const line = Leaflet.polyline([a, b], lineOptions).addTo(routeGroupRef.current);
      fallbackLinesRef.current.push(line);
    };

    const drawCachedRoute = (coordinates: [number, number][], isSuccess: boolean) => {
      const lineOptions = isSuccess ? MAP_CONFIG.CACHED_SUCCESS_LINE : MAP_CONFIG.CACHED_FAILED_LINE;
      const line = Leaflet.polyline(coordinates, lineOptions).addTo(routeGroupRef.current);
      fallbackLinesRef.current.push(line);
    };

    // Create legs for main routing between stops
    const legs = [];
    for (let i = 0; i < waypoints.length - 1; i++) {
      legs.push([waypoints[i], waypoints[i + 1]]);
    }

    if (legs.length === 0) {
      // Single stop - just fit to marker
      const bounds = Leaflet.latLngBounds(waypoints);
      if (bounds.isValid()) {
        mapInstanceRef.current.fitBounds(bounds, { padding: MAP_CONFIG.SINGLE_STOP_PADDING });
      }
      updateActivityMarkers().catch(console.error);
      return;
    }

    if (!routingMachineLoadedRef.current || !(window as any).L?.Routing) {
      // No routing available, draw all fallback legs
      console.warn('❌ Routing machine not available, using straight lines for all legs');
      legs.forEach(([a, b]) => drawFallbackLeg(a, b, true));
      fitToRouteGroup();
      updateActivityMarkers().catch(console.error);
      return;
    }

    const RoutingMachine = (window as any).L.Routing;
    let routesProcessed = 0;
    const totalRoutes = legs.length;
    let cachedRoutesUsed = 0;
    
    console.log('🗺️ Starting route processing:', {
      totalRoutes,
      cacheEntries: Object.keys(routeCacheRef.current).length,
      legs: legs.map(([a, b]) => `${a.lat.toFixed(4)},${a.lng.toFixed(4)} → ${b.lat.toFixed(4)},${b.lng.toFixed(4)}`)
    });

    // Process each leg individually for main route
    for (const [a, b] of legs) {
      const legIndex = legs.indexOf([a, b]);
      const profile = 'driving';
      
      // Check cache first
      const cachedRoute = getCachedRoute(routeCacheRef.current, a, b, profile);
      if (cachedRoute) {
        cachedRoutesUsed++;
        
        if (cachedRoute.success && cachedRoute.coordinates.length > 0) {
          drawCachedRoute(cachedRoute.coordinates, true);
        } else {
          drawFallbackLeg(a, b, true);
        }
        
        routesProcessed++;
        if (routesProcessed === totalRoutes) {
          console.log(`🎉 All routes processed (${cachedRoutesUsed} from cache), fitting to bounds`);
          setTimeout(() => {
            fitToRouteGroup();
            updateActivityMarkers().catch(console.error);
          }, MAP_CONFIG.ROUTE_PROCESSING_DELAY_MS);
        }
        continue;
      }
      
      try {
        const router = createOSRMRouter(profile);
        
        if (!router) {
          console.warn(`No router available for leg ${legIndex + 1}, using fallback`);
          setCachedRoute(routeCacheRef.current, a, b, profile, [[a.lat, a.lng], [b.lat, b.lng]], false);
          drawFallbackLeg(a, b, true);
          routesProcessed++;
          if (routesProcessed === totalRoutes) {
            setTimeout(() => { fitToRouteGroup(); updateActivityMarkers().catch(console.error); }, MAP_CONFIG.ROUTE_PROCESSING_DELAY_MS);
          }
          continue;
        }

        const rc = RoutingMachine.control({
          waypoints: [a, b],
          router: router,
          show: false,
          addWaypoints: false,
          draggableWaypoints: false,
          fitSelectedRoutes: false,
          routeWhileDragging: false,
          lineOptions: { 
            styles: [MAP_CONFIG.ROUTE_LINE]
          },
          createMarker: () => null
        });

        // Enhanced event handling with debugging and caching
        rc.on('routesfound', (e: any) => {
          try {
            const route = e.routes[0];
            if (route && route.coordinates) {
              const coords = route.coordinates.map((coord: any) => [coord.lat, coord.lng] as [number, number]);
              setCachedRoute(routeCacheRef.current, a, b, profile, coords, true);
              console.log(`✅ Route found and cached for leg ${legIndex + 1}`);
            }
          } catch (error) {
            console.error(`❌ Error processing route for leg ${legIndex + 1}:`, error);
            setCachedRoute(routeCacheRef.current, a, b, profile, [[a.lat, a.lng], [b.lat, b.lng]], false);
            drawFallbackLeg(a, b, true);
          }
          
          routesProcessed++;
          if (routesProcessed === totalRoutes) {
            console.log(`🎉 All routes processed, fitting to bounds`);
            setTimeout(() => {
              fitToRouteGroup();
              updateActivityMarkers().catch(console.error);
            }, MAP_CONFIG.ROUTE_PROCESSING_DELAY_MS);
          }
        });

        rc.on('routingerror', (e: any) => {
          console.error(`❌ Routing error for leg ${legIndex + 1}:`, e);
          setCachedRoute(routeCacheRef.current, a, b, profile, [[a.lat, a.lng], [b.lat, b.lng]], false);
          drawFallbackLeg(a, b, true);
          
          routesProcessed++;
          if (routesProcessed === totalRoutes) {
            setTimeout(() => {
              fitToRouteGroup();
              updateActivityMarkers().catch(console.error);
            }, MAP_CONFIG.ROUTE_PROCESSING_DELAY_MS);
          }
        });

        rc.addTo(mapInstanceRef.current);
        routeControlsRef.current.push(rc);
      } catch (error) {
        console.error(`❌ Error creating route control for leg ${legIndex + 1}:`, error);
        setCachedRoute(routeCacheRef.current, a, b, profile, [[a.lat, a.lng], [b.lat, b.lng]], false);
        drawFallbackLeg(a, b, true);
        
        routesProcessed++;
        if (routesProcessed === totalRoutes) {
          setTimeout(() => {
            fitToRouteGroup();
            updateActivityMarkers().catch(console.error);
          }, MAP_CONFIG.ROUTE_PROCESSING_DELAY_MS);
        }
      }
    }
  };

  const fitToRouteGroup = () => {
    if (routeGroupRef.current && mapInstanceRef.current) {
      const bounds = routeGroupRef.current.getBounds();
      if (bounds.isValid()) {
        mapInstanceRef.current.fitBounds(bounds, { padding: MAP_CONFIG.BOUNDS_PADDING });
      }
    }
  };

  const updateActivityMarkers = async () => {
    // Clear existing activity markers
    activityMarkersRef.current.forEach(marker => {
      try {
        mapInstanceRef.current.removeLayer(marker);
      } catch (err) {
        // Marker might already be removed
      }
    });
    activityMarkersRef.current = [];

    if (!showActivityMarkers || !selectedOption) {
      console.log('🎯 Activity markers disabled or no option selected');
      return;
    }

    const L = await import('leaflet');
    const Leaflet = L.default || L;

    console.log('🎯 Updating activity markers for', selectedOption.stops.length, 'stops');

    // Add activity markers for each stop
    selectedOption.stops.forEach((stop, stopIndex) => {
      if (!expandedStops.has(stop.stop_id)) return;

      stop.activitiesByDate.forEach(dayActivities => {
        dayActivities.activities.forEach(activity => {
          // Only show activities with valid coordinates
          if (!activity.latitude || !activity.longitude) return;

          const isHighlighted = highlightedActivityId === activity.activity_id;
          const isForSelectedStop = selectedStopId === stop.stop_id;
          
          // Create activity icon using the utility function
          const iconHtml = createActivityMapIcon(activity.type, {
            isHighlighted,
            isForSelectedStop,
            size: 24
          });

          const icon = Leaflet.divIcon({
            className: 'custom-activity-marker',
            html: iconHtml,
            iconSize: [28, 28],
            iconAnchor: [14, 14]
          });

          const marker = Leaflet.marker([activity.latitude, activity.longitude], { icon })
            .bindTooltip(createActivityTooltip(activity), TOOLTIP_CONFIG)
            .on('click', () => {
              console.log('🖱️ Activity marker clicked:', activity.title);
              onActivityMarkerClick?.(activity);
            })
            .addTo(mapInstanceRef.current);

          activityMarkersRef.current.push(marker);
        });
      });
    });

    console.log('✅ Activity markers updated:', activityMarkersRef.current.length, 'markers added');
  };

  const addLocalRoutes = async (stop: any) => {
    console.log('🛣️ Adding local routes for stop:', stop.city_or_area);
    
    if (!routingMachineLoadedRef.current || !(window as any).L?.Routing) {
      console.warn('❌ Routing machine not available for local routes');
      return;
    }

    const L = await import('leaflet');
    const Leaflet = L.default || L;
    const RoutingMachine = (window as any).L.Routing;

    // Clear existing local routes first
    clearLocalRoutes();

    // Get activities for this stop that have coordinates
    const activitiesWithCoords: any[] = [];
    stop.activitiesByDate.forEach((dayActivities: any) => {
      // Only add routes for days that have day routing enabled
      const dayRouteKey = `${stop.stop_id}-${dayActivities.date}`;
      if (!dayRouteEnabled[dayRouteKey]) return;

      dayActivities.activities.forEach((activity: any) => {
        if (activity.latitude && activity.longitude) {
          activitiesWithCoords.push({
            ...activity,
            date: dayActivities.date
          });
        }
      });
    });

    if (activitiesWithCoords.length < 2) {
      console.log('🛣️ Not enough activities with coordinates for routing');
      return;
    }

    // Group activities by date for daily routing
    const activitiesByDate = activitiesWithCoords.reduce((acc: any, activity: any) => {
      if (!acc[activity.date]) acc[activity.date] = [];
      acc[activity.date].push(activity);
      return acc;
    }, {});

    // Create routes for each day that has routing enabled
    Object.entries(activitiesByDate).forEach(([date, activities]: [string, any]) => {
      const dayRouteKey = `${stop.stop_id}-${date}`;
      if (!dayRouteEnabled[dayRouteKey] || activities.length < 2) return;

      // Sort activities by time if available
      const sortedActivities = activities.sort((a: any, b: any) => {
        if (!a.start_time || !b.start_time) return 0;
        return a.start_time.localeCompare(b.start_time);
      });

      // Create waypoints including the stop (hotel) as starting point
      const waypoints = [
        Leaflet.latLng(stop.latitude, stop.longitude), // Start at hotel
        ...sortedActivities.map((activity: any) => 
          Leaflet.latLng(activity.latitude, activity.longitude)
        )
      ];

      const router = createOSRMRouter(dayRouteProfile);
      if (!router) {
        console.warn('❌ Could not create router for local routes');
        return;
      }

      const rc = RoutingMachine.control({
        waypoints: waypoints,
        router: router,
        show: false,
        addWaypoints: false,
        draggableWaypoints: false,
        fitSelectedRoutes: false,
        routeWhileDragging: false,
        lineOptions: { 
          styles: [{
            color: getActivityColor('route'),
            weight: 3,
            opacity: 0.7,
            dashArray: '5,5'
          }]
        },
        createMarker: () => null // Don't create markers for waypoints
      });

      rc.on('routesfound', (e: any) => {
        console.log(`✅ Local route found for ${date} with ${waypoints.length} waypoints`);
      });

      rc.on('routingerror', (e: any) => {
        console.error(`❌ Local routing error for ${date}:`, e);
      });

      rc.addTo(mapInstanceRef.current);
      localRouteControlsRef.current.push(rc);
    });

    console.log(`✅ Added ${localRouteControlsRef.current.length} local route controls`);
  };

  return (
    <div className="relative h-full w-full">
      <div ref={mapRef} className="h-full w-full" />
      
      {/* Map Controls */}
      <div className="absolute top-4 right-4 z-10 bg-background border border-border rounded-lg shadow-lg">
        <div className="p-2 space-y-2">
          <div className="flex items-center justify-between">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setControlsVisible(!controlsVisible)}
            >
              {controlsVisible ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </Button>
          </div>
          
          {controlsVisible && (
            <>
              <div className="flex items-center space-x-2">
                <Switch
                  checked={showActivityMarkers}
                  onCheckedChange={onToggleActivityMarkers}
                />
                <span className="text-sm">Activity Markers</span>
              </div>
              
              <div className="flex items-center space-x-2">
                <Switch
                  checked={showLocalRoutes}
                  onCheckedChange={onToggleLocalRoutes}
                />
                <span className="text-sm">Local Routes</span>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
});