import { useRef } from 'react';
import { MapPanel } from './MapPanel';
import { DetailsPanel } from './DetailsPanel';
import { StopWithActivities } from '../types/trip';

interface MainContentProps {
  // Trip state
  selectedOption: any;
  
  // Map state
  expandedStops: Set<string>;
  dayRouteEnabled: Record<string, boolean>;
  dayRouteProfile: 'walk' | 'drive';
  selectedActivity: any;
  focusedStopId: string | null;
  selectedStopId: string | null;
  showActivityMarkers: boolean;
  showLocalRoutes: boolean;
  highlightedStopId: string | null;
  highlightedActivityId: string | null;
  cacheInvalidationKey: number;
  
  // Handlers
  onToggleStop: (stopId: string) => void;
  onToggleDayRoute: (stopId: string, date: string) => void;
  onDayRouteProfileChange: (profile: 'walk' | 'drive') => void;
  onEditStop: (stop: StopWithActivities) => void;
  onDeleteStop: (stopId: string) => void;
  onEditActivity: (activity: any) => void;
  onDeleteActivity: (activityId: string) => void;
  onAddActivity: (stopId?: string) => void;
  onClearAllActivitiesInStop: (stopId: string) => void;
  onReorderStops: (stops: StopWithActivities[]) => void;
  
  // Map handlers
  mapHandlers: {
    handleStopClick: (stopIndex: number) => void;
    handleActivityClick: (activity: any) => void;
    handleStopMarkerClick: (stopId: string) => void;
    handleActivityMarkerClick: (activity: any) => void;
    handleToggleActivityMarkers: () => void;
    handleToggleLocalRoutes: () => void;
  };
}

export function MainContent({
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
  cacheInvalidationKey,
  onToggleStop,
  onToggleDayRoute,
  onDayRouteProfileChange,
  onEditStop,
  onDeleteStop,
  onEditActivity,
  onDeleteActivity,
  onAddActivity,
  onClearAllActivitiesInStop,
  onReorderStops,
  mapHandlers
}: MainContentProps) {
  const detailsPanelRef = useRef<HTMLDivElement>(null);

  return (
    <div className="flex-1 flex flex-col lg:flex-row min-h-0">
      {/* Map Panel */}
      <div className="flex-1 lg:flex-2 order-2 lg:order-1 min-h-96 lg:min-h-0">
        <MapPanel
          selectedOption={selectedOption}
          expandedStops={expandedStops}
          dayRouteEnabled={dayRouteEnabled}
          dayRouteProfile={dayRouteProfile}
          selectedActivity={selectedActivity}
          focusedStopId={focusedStopId}
          selectedStopId={selectedStopId}
          showActivityMarkers={showActivityMarkers}
          showLocalRoutes={showLocalRoutes}
          highlightedStopId={highlightedStopId}
          highlightedActivityId={highlightedActivityId}
          onStopClick={mapHandlers.handleStopClick}
          onActivityClick={mapHandlers.handleActivityClick}
          onStopMarkerClick={mapHandlers.handleStopMarkerClick}
          onActivityMarkerClick={mapHandlers.handleActivityMarkerClick}
          onToggleActivityMarkers={mapHandlers.handleToggleActivityMarkers}
          onToggleLocalRoutes={mapHandlers.handleToggleLocalRoutes}
          cacheInvalidationKey={cacheInvalidationKey}
        />
      </div>
      
      {/* Details Panel */}
      <div className="w-full lg:w-96 order-1 lg:order-2 bg-card border-b lg:border-b-0 lg:border-l border-border">
        <DetailsPanel 
          ref={detailsPanelRef}
          selectedOption={selectedOption}
          expandedStops={expandedStops}
          selectedStopId={selectedStopId}
          onToggleStop={onToggleStop}
          onStopClick={mapHandlers.handleStopClick}
          dayRouteEnabled={dayRouteEnabled}
          onToggleDayRoute={onToggleDayRoute}
          dayRouteProfile={dayRouteProfile}
          onDayRouteProfileChange={onDayRouteProfileChange}
          onActivityClick={mapHandlers.handleActivityClick}
          onEditStop={onEditStop}
          onDeleteStop={onDeleteStop}
          onEditActivity={onEditActivity}
          onDeleteActivity={onDeleteActivity}
          onAddActivity={onAddActivity}
          onClearAllActivitiesInStop={onClearAllActivitiesInStop}
          onReorderStops={onReorderStops}
          highlightedStopId={highlightedStopId}
          highlightedActivityId={highlightedActivityId}
        />
      </div>
    </div>
  );
}