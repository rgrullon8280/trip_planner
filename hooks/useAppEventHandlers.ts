import { useCallback } from 'react';
import { StopWithActivities, TripStop } from '../types/trip';

interface UseAppEventHandlersProps {
  tripState: any;
  mapState: any;
  modalState: any;
}

export function useAppEventHandlers({ tripState, mapState, modalState }: UseAppEventHandlersProps) {
  // Simple event handlers
  const handleOptionSelect = useCallback((optionId: string) => {
    tripState.setSelectedOptionId(optionId);
    mapState.resetMapState();
    tripState.markAsDirty();
  }, [tripState, mapState]);

  const handleToggleStop = useCallback((stopId: string) => {
    mapState.toggleStop(stopId);
    tripState.markAsDirty();
  }, [mapState, tripState]);

  const handleToggleDayRoute = useCallback((stopId: string, date: string) => {
    mapState.toggleDayRoute(stopId, date);
    tripState.markAsDirty();
  }, [mapState, tripState]);

  const handleDayRouteProfileChange = useCallback((profile: 'walk' | 'drive') => {
    mapState.setDayRouteProfile(profile);
    tripState.markAsDirty();
  }, [mapState, tripState]);

  // Modal handlers for adding new items
  const handleAddStop = useCallback(() => {
    tripState.ensureOptionSelected();
    modalState.openStopModal();
  }, [tripState, modalState]);

  const handleAddActivity = useCallback((stopId?: string) => {
    tripState.ensureOptionSelected();
    modalState.openActivityModal(undefined, stopId);
  }, [tripState, modalState]);

  const handleAddOption = useCallback(() => {
    const newOptionId = tripState.addOption();
    mapState.resetMapState();
    mapState.invalidateRouteCache();
  }, [tripState, mapState]);

  // Clear handlers with confirmations
  const handleClearAllOptions = useCallback(() => {
    if (!confirm('Are you sure you want to clear all options? This will remove all data and cannot be undone.')) {
      return;
    }
    console.log('🧹 Clearing all options and invalidating route cache');
    tripState.clearAllOptions();
    mapState.resetMapState();
    mapState.invalidateRouteCache();
  }, [tripState, mapState]);

  const handleClearAllStopsInOption = useCallback(() => {
    if (!tripState.selectedOptionId || !tripState.selectedOption) return;

    const stopCount = tripState.selectedOption.stops.length;
    if (stopCount === 0) return;

    if (!confirm(`Are you sure you want to clear all ${stopCount} stops in "${tripState.selectedOption.title}"? This will also remove all associated activities and cannot be undone.`)) {
      return;
    }

    console.log(`🧹 Clearing all stops in option "${tripState.selectedOption.title}" and invalidating route cache`);
    if (tripState.clearAllStopsInOption()) {
      mapState.resetMapState();
      mapState.invalidateRouteCache();
    }
  }, [tripState, mapState]);

  const handleClearAllActivitiesInStop = useCallback((stopId: string) => {
    const stop = tripState.selectedOption?.stops.find(s => s.stop_id === stopId);
    if (!stop) return;

    const activityCount = stop.activitiesByDate.reduce((count, day) => count + day.activities.length, 0);
    if (activityCount === 0) return;

    if (!confirm(`Are you sure you want to clear all ${activityCount} activities in "${stop.city_or_area}"? This cannot be undone.`)) {
      return;
    }

    if (tripState.clearAllActivitiesInStop(stopId)) {
      // Clear day routes for this stop
      mapState.setDayRouteEnabled(prev => {
        const updated = { ...prev };
        Object.keys(updated).forEach(key => {
          if (key.startsWith(`${stopId}-`)) {
            delete updated[key];
          }
        });
        return updated;
      });

      // Clear selected activity if it was in this stop
      if (mapState.selectedActivity?.stop_id === stopId) {
        mapState.setSelectedActivity(null);
        mapState.setHighlightedActivityId(null);
      }
    }
  }, [tripState, mapState]);

  // Modal edit handlers
  const handleEditStop = useCallback((stop: StopWithActivities) => {
    // Convert StopWithActivities to TripStop for the modal
    const stopData: TripStop = {
      option_id: stop.option_id,
      stop_id: stop.stop_id,
      order_index: stop.order_index,
      start_date: stop.start_date,
      end_date: stop.end_date,
      city_or_area: stop.city_or_area,
      latitude: stop.latitude,
      longitude: stop.longitude,
      hotel_name: stop.hotel_name,
      hotel_url: stop.hotel_url,
      notes: stop.notes,
      travel_mode: stop.travel_mode,
      est_drive_minutes_to_next: stop.est_drive_minutes_to_next,
      nightly_rate: stop.nightly_rate,
      nights: stop.nights
    };
    modalState.openStopModal(stopData);
  }, [modalState]);

  const handleEditActivity = useCallback((activity) => {
    modalState.openActivityModal(activity);
  }, [modalState]);

  return {
    handleOptionSelect,
    handleToggleStop,
    handleToggleDayRoute,
    handleDayRouteProfileChange,
    handleAddStop,
    handleAddActivity,
    handleAddOption,
    handleClearAllOptions,
    handleClearAllStopsInOption,
    handleClearAllActivitiesInStop,
    handleEditStop,
    handleEditActivity,
  };
}