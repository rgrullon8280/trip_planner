import { useState, useCallback } from 'react';
import { TripOption, Activity, EditingState, StopWithActivities } from '../types/trip';
import { recalculateOptionTotals } from '../utils/dataUtils';
import { groupActivitiesByDate } from '../utils/csvParser';

export function useTripState() {
  const [options, setOptions] = useState<TripOption[]>([]);
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [activitiesErrors, setActivitiesErrors] = useState<string[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  
  const [editingState, setEditingState] = useState<EditingState>({
    isDirty: false,
    lastSaved: null
  });

  const selectedOption = options.find(option => option.id === selectedOptionId) || null;
  const hasActivities = selectedOption?.stops.some(stop => 
    stop.activitiesByDate.some(day => day.activities.length > 0)
  ) || false;

  const markAsDirty = useCallback(() => {
    setEditingState(prev => ({ ...prev, isDirty: true }));
  }, []);

  const markAsSaved = useCallback(() => {
    setEditingState({
      isDirty: false,
      lastSaved: new Date()
    });
  }, []);

  const ensureOptionSelected = useCallback(() => {
    if (!selectedOptionId && options.length > 0) {
      setSelectedOptionId(options[0].id);
      return options[0].id;
    }
    return selectedOptionId;
  }, [selectedOptionId, options]);

  const addOption = useCallback(() => {
    const newOptionId = `option_${Date.now()}`;
    const newOption: TripOption = {
      id: newOptionId,
      stops: [],
      totalCost: 0,
      totalNights: 0,
      totalDriveMinutes: 0,
      arrivalCity: '',
      departureCity: ''
    };

    setOptions(prev => [...prev, newOption]);
    setSelectedOptionId(newOptionId);
    markAsDirty();
    
    return newOptionId;
  }, [options.length, markAsDirty]);

  const clearAllOptions = useCallback(() => {
    setOptions([]);
    setSelectedOptionId(null);
    setErrors([]);
    setActivitiesErrors([]);
    setEditingState({ isDirty: false, lastSaved: null });
    localStorage.removeItem('trip-mapper-autosave');
  }, []);

  const clearAllStopsInOption = useCallback(() => {
    if (!selectedOptionId || !selectedOption) return false;

    const stopCount = selectedOption.stops.length;
    if (stopCount === 0) return false;

    setOptions(prevOptions => {
      return prevOptions.map(option => {
        if (option.id !== selectedOptionId) return option;

        return recalculateOptionTotals({
          ...option,
          stops: []
        });
      });
    });

    markAsDirty();
    return true;
  }, [selectedOptionId, selectedOption, markAsDirty]);

  const clearAllActivitiesInStop = useCallback((stopId: string) => {
    const stop = selectedOption?.stops.find(s => s.stop_id === stopId);
    if (!stop) return false;

    const activityCount = stop.activitiesByDate.reduce((count, day) => count + day.activities.length, 0);
    if (activityCount === 0) return false;

    setOptions(prevOptions => {
      return prevOptions.map(option => {
        if (option.id !== selectedOption?.id) return option;

        const updatedStops = option.stops.map(s => {
          if (s.stop_id !== stopId) return s;

          const activitiesByDate = groupActivitiesByDate([], s.start_date, s.end_date);
          return { ...s, activitiesByDate };
        });

        return { ...option, stops: updatedStops };
      });
    });

    markAsDirty();
    return true;
  }, [selectedOption, markAsDirty]);

  return {
    // State
    options,
    setOptions,
    selectedOptionId,
    setSelectedOptionId,
    selectedOption,
    errors,
    setErrors,
    activitiesErrors,
    setActivitiesErrors,
    isProcessing,
    setIsProcessing,
    editingState,
    setEditingState,
    hasActivities,
    
    // Actions
    markAsDirty,
    markAsSaved,
    ensureOptionSelected,
    addOption,
    clearAllOptions,
    clearAllStopsInOption,
    clearAllActivitiesInStop
  };
}