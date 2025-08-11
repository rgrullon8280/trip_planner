import { useState, useCallback } from 'react';
import { TripStop, Activity } from '../types/trip';

export function useModalState() {
  const [isStopModalOpen, setStopModalOpen] = useState(false);
  const [isActivityModalOpen, setActivityModalOpen] = useState(false);
  const [editingStop, setEditingStop] = useState<TripStop | null>(null);
  const [editingActivity, setEditingActivity] = useState<Activity | null>(null);
  const [preselectedStopId, setPreselectedStopId] = useState<string | null>(null);

  const openStopModal = useCallback((stop?: TripStop) => {
    setEditingStop(stop || null);
    setStopModalOpen(true);
  }, []);

  const closeStopModal = useCallback(() => {
    setStopModalOpen(false);
    setEditingStop(null);
  }, []);

  const openActivityModal = useCallback((activity?: Activity, stopId?: string) => {
    setEditingActivity(activity || null);
    setPreselectedStopId(stopId || null);
    setActivityModalOpen(true);
  }, []);

  const closeActivityModal = useCallback(() => {
    setActivityModalOpen(false);
    setEditingActivity(null);
    setPreselectedStopId(null);
  }, []);

  return {
    // State
    isStopModalOpen,
    isActivityModalOpen,
    editingStop,
    editingActivity,
    preselectedStopId,
    
    // Actions
    openStopModal,
    closeStopModal,
    openActivityModal,
    closeActivityModal
  };
}