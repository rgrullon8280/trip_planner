import { StopFormModal } from './StopFormModal';
import { ActivityFormModal } from './ActivityFormModal';
import { TripOption, TripStop } from '../types/trip';

interface ModalsSectionProps {
  // Modal state
  isStopModalOpen: boolean;
  isActivityModalOpen: boolean;
  editingStop: any;
  editingActivity: any;
  preselectedStopId?: string;
  
  // Data
  options: TripOption[];
  selectedOptionId: string | null;
  
  // Handlers
  onCloseStopModal: () => void;
  onCloseActivityModal: () => void;
  onSaveStop: (stop: TripStop) => void;
  onSaveActivity: (activity: any) => void;
}

export function ModalsSection({
  isStopModalOpen,
  isActivityModalOpen,
  editingStop,
  editingActivity,
  preselectedStopId,
  options,
  selectedOptionId,
  onCloseStopModal,
  onCloseActivityModal,
  onSaveStop,
  onSaveActivity
}: ModalsSectionProps) {
  return (
    <>
      <StopFormModal
        isOpen={isStopModalOpen}
        onClose={onCloseStopModal}
        onSave={onSaveStop}
        existingStop={editingStop}
        options={options}
        selectedOptionId={selectedOptionId}
      />

      <ActivityFormModal
        isOpen={isActivityModalOpen}
        onClose={onCloseActivityModal}
        onSave={onSaveActivity}
        existingActivity={editingActivity}
        options={options}
        selectedOptionId={selectedOptionId}
        preselectedStopId={preselectedStopId}
      />
    </>
  );
}