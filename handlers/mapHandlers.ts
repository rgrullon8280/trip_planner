import { Activity } from '../types/trip';

export function createMapHandlers(
  tripState: any,
  mapState: any,
  scrollHelpers: any
) {
  const handleStopClick = (stopIndex: number) => {
    if (tripState.selectedOption && tripState.selectedOption.stops[stopIndex]) {
      const stopId = tripState.selectedOption.stops[stopIndex].stop_id;
      console.log('🖱️ Stop clicked from details panel:', stopId);
      
      // Toggle selection for zoom behavior
      mapState.toggleSelectedStop(stopId);
      
      // Toggle expansion (separate from zoom selection)
      mapState.setExpandedStops((prev: Set<string>) => {
        const newSet = new Set(prev);
        const wasExpanded = newSet.has(stopId);
        
        if (wasExpanded) {
          newSet.delete(stopId);
          
          // Clear day routes for this stop
          mapState.setDayRouteEnabled((prev: Record<string, boolean>) => {
            const updated = { ...prev };
            Object.keys(updated).forEach(key => {
              if (key.startsWith(`${stopId}-`)) {
                delete updated[key];
              }
            });
            return updated;
          });
        } else {
          newSet.add(stopId);
        }
        
        return newSet;
      });
    }
  };

  const handleStopMarkerClick = (stopId: string) => {
    console.log('🖱️ Stop marker clicked:', stopId);
    mapState.setHighlightedStopId(stopId);
    
    // Toggle selection for zoom behavior
    mapState.toggleSelectedStop(stopId);
    
    // Always expand the stop when clicked for zoom (so activities are visible)
    mapState.setExpandedStops((prev: Set<string>) => {
      const newSet = new Set(prev);
      newSet.add(stopId);
      return newSet;
    });
    
    // Scroll to the stop in the panel
    scrollHelpers.scrollToStopInPanel(stopId);
    
    // Clear highlighting after a delay
    setTimeout(() => {
      mapState.setHighlightedStopId(null);
    }, 3000);
  };

  const handleActivityMarkerClick = (activity: Activity) => {
    mapState.setSelectedActivity(activity);
    mapState.setHighlightedActivityId(activity.activity_id);
    
    // Scroll to the activity in the panel
    scrollHelpers.scrollToActivityInPanel(activity.activity_id, activity.stop_id);
    
    // Clear highlighting after a delay
    setTimeout(() => {
      mapState.setHighlightedActivityId(null);
    }, 3000);
  };

  const handleActivityClick = (activity: Activity) => {
    mapState.setSelectedActivity(activity);
    mapState.setHighlightedActivityId(activity.activity_id);
    
    // Clear highlighting after a delay
    setTimeout(() => {
      mapState.setHighlightedActivityId(null);
    }, 2000);
  };

  const handleToggleActivityMarkers = () => {
    mapState.setShowActivityMarkers((prev: boolean) => !prev);
  };

  const handleToggleLocalRoutes = () => {
    mapState.setShowLocalRoutes((prev: boolean) => !prev);
  };

  return {
    handleStopClick,
    handleStopMarkerClick,
    handleActivityMarkerClick,
    handleActivityClick,
    handleToggleActivityMarkers,
    handleToggleLocalRoutes
  };
}