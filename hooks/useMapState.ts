import { useState, useCallback } from 'react';
import { Activity } from '../types/trip';

export function useMapState() {
  const [expandedStops, setExpandedStops] = useState<Set<string>>(new Set());
  const [dayRouteEnabled, setDayRouteEnabled] = useState<Record<string, boolean>>({});
  const [dayRouteProfile, setDayRouteProfile] = useState<'walk' | 'drive'>('walk');
  const [selectedActivity, setSelectedActivity] = useState<Activity | null>(null);
  
  // Enhanced map state
  const [focusedStopId, setFocusedStopId] = useState<string | null>(null);
  const [selectedStopId, setSelectedStopId] = useState<string | null>(null);
  const [showActivityMarkers, setShowActivityMarkers] = useState<boolean>(true);
  const [showLocalRoutes, setShowLocalRoutes] = useState<boolean>(true);
  const [highlightedStopId, setHighlightedStopId] = useState<string | null>(null);
  const [highlightedActivityId, setHighlightedActivityId] = useState<string | null>(null);
  
  // Cache invalidation trigger
  const [cacheInvalidationKey, setCacheInvalidationKey] = useState(0);

  const invalidateRouteCache = useCallback(() => {
    setCacheInvalidationKey(prev => prev + 1);
  }, []);

  const toggleStop = useCallback((stopId: string) => {
    setExpandedStops(prev => {
      const newSet = new Set(prev);
      if (newSet.has(stopId)) {
        newSet.delete(stopId);
        
        // Clear day routes for this stop
        setDayRouteEnabled(prev => {
          const updated = { ...prev };
          Object.keys(updated).forEach(key => {
            if (key.startsWith(`${stopId}-`)) {
              delete updated[key];
            }
          });
          return updated;
        });
        
        // Clear focus if collapsing the focused stop
        if (focusedStopId === stopId) {
          setFocusedStopId(null);
        }
      } else {
        newSet.add(stopId);
        // Focus on the stop when expanding
        setFocusedStopId(stopId);
      }
      return newSet;
    });
  }, [focusedStopId]);

  const toggleDayRoute = useCallback((stopId: string, date: string) => {
    const key = `${stopId}-${date}`;
    setDayRouteEnabled(prev => ({
      ...prev,
      [key]: !prev[key]
    }));
  }, []);

  const toggleSelectedStop = useCallback((stopId: string) => {
    console.log('🔄 toggleSelectedStop called with:', stopId);
    setSelectedStopId(prev => {
      console.log('🔄 Previous selectedStopId:', prev);
      if (prev === stopId) {
        // If clicking the same stop, deselect it (zoom out to full trip)
        console.log('🔄 Deselecting stop (same stop clicked)');
        return null;
      } else {
        // Select the new stop (zoom in)
        console.log('🔄 Selecting new stop:', stopId);
        return stopId;
      }
    });
  }, []);

  const clearStopRelatedState = useCallback((stopId: string) => {
    setExpandedStops(prev => {
      const newSet = new Set(prev);
      newSet.delete(stopId);
      return newSet;
    });

    setDayRouteEnabled(prev => {
      const updated = { ...prev };
      Object.keys(updated).forEach(key => {
        if (key.startsWith(`${stopId}-`)) {
          delete updated[key];
        }
      });
      return updated;
    });

    if (focusedStopId === stopId) {
      setFocusedStopId(null);
    }
    if (selectedStopId === stopId) {
      setSelectedStopId(null);
    }
    if (highlightedStopId === stopId) {
      setHighlightedStopId(null);
    }
  }, [focusedStopId, selectedStopId, highlightedStopId]);

  const clearActivityRelatedState = useCallback((activityId: string) => {
    if (selectedActivity?.activity_id === activityId) {
      setSelectedActivity(null);
      setHighlightedActivityId(null);
    }
  }, [selectedActivity]);

  const resetMapState = useCallback(() => {
    setExpandedStops(new Set());
    setDayRouteEnabled({});
    setSelectedActivity(null);
    setFocusedStopId(null);
    setSelectedStopId(null);
    setHighlightedStopId(null);
    setHighlightedActivityId(null);
  }, []);

  return {
    // State
    expandedStops,
    setExpandedStops,
    dayRouteEnabled,
    setDayRouteEnabled,
    dayRouteProfile,
    setDayRouteProfile,
    selectedActivity,
    setSelectedActivity,
    focusedStopId,
    setFocusedStopId,
    selectedStopId,
    setSelectedStopId,
    showActivityMarkers,
    setShowActivityMarkers,
    showLocalRoutes,
    setShowLocalRoutes,
    highlightedStopId,
    setHighlightedStopId,
    highlightedActivityId,
    setHighlightedActivityId,
    cacheInvalidationKey,
    
    // Actions
    invalidateRouteCache,
    toggleStop,
    toggleDayRoute,
    toggleSelectedStop,
    clearStopRelatedState,
    clearActivityRelatedState,
    resetMapState
  };
}