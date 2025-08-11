import { useEffect, useMemo, useCallback } from 'react';
import { Toaster } from './components/ui/sonner';
import { Header } from './components/Header';
import { MainContent } from './components/MainContent';
import { ModalsSection } from './components/ModalsSection';
import { loadFromLocalStorage, autosave } from './utils/dataUtils';
import { createScrollHelpers } from './utils/scrollHelpers';
import { useTripState } from './hooks/useTripState';
import { useMapState } from './hooks/useMapState';
import { useModalState } from './hooks/useModalState';
import { useAppEventHandlers } from './hooks/useAppEventHandlers';
import { createFileHandlers } from './handlers/fileHandlers';
import { createMapHandlers } from './handlers/mapHandlers';
import { createCrudHandlers } from './handlers/crudHandlers';

// Debounce utility for performance optimization
function debounce<T extends (...args: any[]) => any>(func: T, wait: number): T {
  let timeout: NodeJS.Timeout;
  return ((...args: any[]) => {
    clearTimeout(timeout);
    timeout = setTimeout(() => func.apply(this, args), wait);
  }) as T;
}

export default function App() {
  // Custom hooks for state management
  const tripState = useTripState();
  const mapState = useMapState();
  const modalState = useModalState();
  
  // Memoize helper functions to prevent unnecessary re-renders
  const scrollHelpers = useMemo(() => 
    createScrollHelpers(mapState.setExpandedStops), 
    [mapState.setExpandedStops]
  );
  
  const fileHandlers = useMemo(() => 
    createFileHandlers(tripState, mapState), 
    [tripState, mapState]
  );
  
  const mapHandlers = useMemo(() => 
    createMapHandlers(tripState, mapState, scrollHelpers), 
    [tripState, mapState, scrollHelpers]
  );
  
  const crudHandlers = useMemo(() => 
    createCrudHandlers(tripState, mapState, modalState), 
    [tripState, mapState, modalState]
  );
  
  // Extract event handlers
  const eventHandlers = useAppEventHandlers({ tripState, mapState, modalState });

  // Load from localStorage on startup
  useEffect(() => {
    const stored = loadFromLocalStorage();
    if (stored && stored.options.length > 0) {
      tripState.setOptions(stored.options);
      tripState.setSelectedOptionId(stored.selectedOptionId);
      mapState.setExpandedStops(new Set(stored.expandedStops));
      mapState.setDayRouteEnabled(stored.dayRouteEnabled);
      tripState.setEditingState({
        isDirty: false,
        lastSaved: new Date(stored.lastSaved)
      });
    }
  }, []);

  // Debounced auto-save to improve performance
  const debouncedAutosave = useCallback(
    debounce((data: any) => {
      autosave(data);
    }, 1000), // 1 second debounce
    []
  );

  // Auto-save when data changes
  useEffect(() => {
    if (tripState.options.length > 0 && tripState.editingState.isDirty) {
      debouncedAutosave({
        options: tripState.options,
        selectedOptionId: tripState.selectedOptionId,
        expandedStops: Array.from(mapState.expandedStops),
        dayRouteEnabled: mapState.dayRouteEnabled,
        lastSaved: new Date().toISOString()
      });
    }
  }, [tripState.options, tripState.selectedOptionId, mapState.expandedStops, mapState.dayRouteEnabled, tripState.editingState.isDirty, debouncedAutosave]);

  return (
    <div className="h-screen flex flex-col bg-background">
      <Header
        options={tripState.options}
        selectedOptionId={tripState.selectedOptionId}
        onOptionSelect={eventHandlers.handleOptionSelect}
        onItineraryUpload={fileHandlers.handleItineraryUpload}
        onActivitiesUpload={fileHandlers.handleActivitiesUpload}
        onAddStop={eventHandlers.handleAddStop}
        onAddActivity={() => eventHandlers.handleAddActivity()}
        onAddOption={eventHandlers.handleAddOption}
        onClearAllOptions={eventHandlers.handleClearAllOptions}
        onClearAllStopsInOption={eventHandlers.handleClearAllStopsInOption}
        onSaveCSVs={fileHandlers.handleSaveCSVs}
        onCopyToNotes={fileHandlers.handleCopyToNotes}
        errors={tripState.errors}
        activitiesErrors={tripState.activitiesErrors}
        isProcessing={tripState.isProcessing}
        hasActivities={tripState.hasActivities}
        editingState={tripState.editingState}
      />
      
      <MainContent
        selectedOption={tripState.selectedOption}
        expandedStops={mapState.expandedStops}
        dayRouteEnabled={mapState.dayRouteEnabled}
        dayRouteProfile={mapState.dayRouteProfile}
        selectedActivity={mapState.selectedActivity}
        focusedStopId={mapState.focusedStopId}
        selectedStopId={mapState.selectedStopId}
        showActivityMarkers={mapState.showActivityMarkers}
        showLocalRoutes={mapState.showLocalRoutes}
        highlightedStopId={mapState.highlightedStopId}
        highlightedActivityId={mapState.highlightedActivityId}
        cacheInvalidationKey={mapState.cacheInvalidationKey}
        onToggleStop={eventHandlers.handleToggleStop}
        onToggleDayRoute={eventHandlers.handleToggleDayRoute}
        onDayRouteProfileChange={eventHandlers.handleDayRouteProfileChange}
        onEditStop={eventHandlers.handleEditStop}
        onDeleteStop={crudHandlers.handleDeleteStop}
        onEditActivity={eventHandlers.handleEditActivity}
        onDeleteActivity={crudHandlers.handleDeleteActivity}
        onAddActivity={(stopId) => eventHandlers.handleAddActivity(stopId)}
        onClearAllActivitiesInStop={eventHandlers.handleClearAllActivitiesInStop}
        onReorderStops={crudHandlers.handleReorderStops}
        mapHandlers={mapHandlers}
      />

      <ModalsSection
        isStopModalOpen={modalState.isStopModalOpen}
        isActivityModalOpen={modalState.isActivityModalOpen}
        editingStop={modalState.editingStop}
        editingActivity={modalState.editingActivity}
        preselectedStopId={modalState.preselectedStopId}
        options={tripState.options}
        selectedOptionId={tripState.selectedOptionId}
        onCloseStopModal={modalState.closeStopModal}
        onCloseActivityModal={modalState.closeActivityModal}
        onSaveStop={crudHandlers.handleSaveStop}
        onSaveActivity={crudHandlers.handleSaveActivity}
      />
      
      {/* Toast notifications */}
      <Toaster />
    </div>
  );
}