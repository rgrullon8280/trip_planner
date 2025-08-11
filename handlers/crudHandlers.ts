import { TripStop, Activity, StopWithActivities } from '../types/trip';
import { recalculateOptionTotals, reorderStops } from '../utils/dataUtils';
import { groupActivitiesByDate } from '../utils/csvParser';

export function createCrudHandlers(
  tripState: any,
  mapState: any,
  modalState: any
) {
  const handleSaveStop = (stopData: TripStop) => {
    const targetOptionId = stopData.option_id;
    let routeCacheNeedsInvalidation = false;
    
    tripState.setOptions((prevOptions: any[]) => {
      const next = structuredClone(prevOptions);
      const opt = next.find(o => o.id === targetOptionId);
      if (!opt) return prevOptions;

      const existingIndex = opt.stops.findIndex((s: any) => s.stop_id === stopData.stop_id);
      
      if (existingIndex >= 0) {
        // Check if coordinates changed
        const existing = opt.stops[existingIndex];
        if (existing.latitude !== stopData.latitude || existing.longitude !== stopData.longitude) {
          routeCacheNeedsInvalidation = true;
        }
        
        // Update existing stop
        opt.stops[existingIndex] = { 
          ...opt.stops[existingIndex], 
          ...stopData,
          activitiesByDate: opt.stops[existingIndex].activitiesByDate
        };
      } else {
        // Add new stop - invalidate cache as stop order changes
        routeCacheNeedsInvalidation = true;
        const newStopWithActivities: StopWithActivities = {
          ...stopData,
          activitiesByDate: []
        };
        opt.stops.push(newStopWithActivities);
      }

      // Resequence order_index - this changes route order so invalidate cache
      const oldOrder = opt.stops.map((s: any) => s.stop_id).join(',');
      opt.stops.sort((a: any, b: any) => (a.order_index || 9999) - (b.order_index || 9999));
      opt.stops.forEach((s: any, i: number) => (s.order_index = i + 1));
      const newOrder = opt.stops.map((s: any) => s.stop_id).join(',');
      
      if (oldOrder !== newOrder) {
        routeCacheNeedsInvalidation = true;
      }

      // Recalculate totals
      const updatedOption = recalculateOptionTotals({
        ...opt,
        stops: opt.stops
      });
      
      const optionIndex = next.findIndex(o => o.id === targetOptionId);
      if (optionIndex >= 0) {
        next[optionIndex] = updatedOption;
      }

      return next;
    });

    if (routeCacheNeedsInvalidation) {
      mapState.invalidateRouteCache();
    }

    tripState.markAsDirty();
    modalState.closeStopModal();
  };

  const handleSaveActivity = (activityData: Activity) => {
    const targetOptionId = activityData.option_id;
    
    tripState.setOptions((prevOptions: any[]) => {
      return prevOptions.map(option => {
        if (option.id !== targetOptionId) return option;

        const updatedStops = option.stops.map((stop: any) => {
          if (stop.stop_id !== activityData.stop_id) return stop;

          // Remove existing activity if editing
          let allActivities = stop.activitiesByDate.flatMap((day: any) => day.activities);
          if (modalState.editingActivity) {
            allActivities = allActivities.filter((a: Activity) => a.activity_id !== modalState.editingActivity.activity_id);
          }

          // Add new/updated activity
          allActivities.push(activityData);

          // Group by date and sort
          const activitiesByDate = groupActivitiesByDate(allActivities, stop.start_date, stop.end_date);

          return { ...stop, activitiesByDate };
        });

        return { ...option, stops: updatedStops };
      });
    });

    tripState.markAsDirty();
    modalState.closeActivityModal();
  };

  const handleDeleteStop = (stop: StopWithActivities) => {
    if (!confirm(`Are you sure you want to delete the stop "${stop.city_or_area}"?`)) return;

    tripState.setOptions((prevOptions: any[]) => {
      return prevOptions.map(option => {
        if (option.id !== tripState.selectedOptionId) return option;

        const updatedStops = option.stops
          .filter((s: any) => s.stop_id !== stop.stop_id)
          .map((s: any, index: number) => ({ ...s, order_index: index + 1 }));

        return recalculateOptionTotals({
          ...option,
          stops: updatedStops
        });
      });
    });

    // Clear stop-related state
    mapState.clearStopRelatedState(stop.stop_id);

    // Invalidate cache since stop order changes
    mapState.invalidateRouteCache();
    tripState.markAsDirty();
  };

  const handleDeleteActivity = (activity: Activity) => {
    if (!confirm(`Are you sure you want to delete "${activity.title}"?`)) return;

    tripState.setOptions((prevOptions: any[]) => {
      return prevOptions.map(option => {
        if (option.id !== activity.option_id) return option;

        const updatedStops = option.stops.map((stop: any) => {
          if (stop.stop_id !== activity.stop_id) return stop;

          const activitiesByDate = stop.activitiesByDate.map((day: any) => ({
            ...day,
            activities: day.activities.filter((a: Activity) => a.activity_id !== activity.activity_id)
          }));

          return { ...stop, activitiesByDate };
        });

        return { ...option, stops: updatedStops };
      });
    });

    // Clear activity-related state
    mapState.clearActivityRelatedState(activity.activity_id);
    tripState.markAsDirty();
  };

  const handleReorderStops = (fromIndex: number, toIndex: number) => {
    if (!tripState.selectedOptionId) return;

    tripState.setOptions((prevOptions: any[]) => {
      return prevOptions.map(option => {
        if (option.id !== tripState.selectedOptionId) return option;

        const reorderedStops = reorderStops(option.stops, fromIndex, toIndex);
        
        return recalculateOptionTotals({
          ...option,
          stops: reorderedStops
        });
      });
    });

    // Invalidate cache since stop order changed
    mapState.invalidateRouteCache();
    tripState.markAsDirty();
  };

  return {
    handleSaveStop,
    handleSaveActivity,
    handleDeleteStop,
    handleDeleteActivity,
    handleReorderStops
  };
}