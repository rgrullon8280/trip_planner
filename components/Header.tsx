import { useRef, useState } from 'react';
import { Button } from './ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Badge } from './ui/badge';
import { Upload, Download, AlertCircle, Calendar, MapPin, Plus, Save, Clock, Trash2, X, FileText, Copy, CheckCircle } from 'lucide-react';
import { TripOption, EditingState } from '../types/trip';
import { Alert, AlertDescription } from './ui/alert';
import { generateItinerarySampleCSV, generateActivitiesSampleCSV } from '../utils/csvParser';
import { toast } from 'sonner@2.0.3';

interface HeaderProps {
  options: TripOption[];
  selectedOptionId: string | null;
  onOptionSelect: (optionId: string) => void;
  onItineraryUpload: (file: File) => void;
  onActivitiesUpload: (file: File) => void;
  onAddStop: () => void;
  onAddActivity: () => void;
  onAddOption: () => void;
  onClearAllOptions: () => void;
  onClearAllStopsInOption: () => void;
  onSaveCSVs: () => void;
  onCopyToNotes: (selectedOption: TripOption | null) => Promise<boolean>;
  errors: string[];
  activitiesErrors: string[];
  isProcessing: boolean;
  hasActivities: boolean;
  editingState: EditingState;
}

export function Header({ 
  options, 
  selectedOptionId, 
  onOptionSelect, 
  onItineraryUpload,
  onActivitiesUpload,
  onAddStop,
  onAddActivity,
  onAddOption,
  onClearAllOptions,
  onClearAllStopsInOption,
  onSaveCSVs,
  onCopyToNotes,
  errors,
  activitiesErrors,
  isProcessing,
  hasActivities,
  editingState
}: HeaderProps) {
  const itineraryInputRef = useRef<HTMLInputElement>(null);
  const activitiesInputRef = useRef<HTMLInputElement>(null);
  const [isCopying, setIsCopying] = useState(false);

  const handleItineraryUploadClick = () => {
    if (isProcessing) return;
    itineraryInputRef.current?.click();
  };

  const handleActivitiesUploadClick = () => {
    if (isProcessing) return;
    activitiesInputRef.current?.click();
  };

  const handleItineraryFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file && !isProcessing) {
      onItineraryUpload(file);
    }
    event.target.value = '';
  };

  const handleActivitiesFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file && !isProcessing) {
      onActivitiesUpload(file);
    }
    event.target.value = '';
  };

  const downloadItineraryTemplate = () => {
    const csvContent = generateItinerarySampleCSV();
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'itinerary-template.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const downloadActivitiesTemplate = () => {
    const csvContent = generateActivitiesSampleCSV();
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'activities-template.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const formatLastSaved = (date: Date | null): string => {
    if (!date) return 'Never';
    
    const now = new Date();
    const diffMinutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60));
    
    if (diffMinutes < 1) return 'Just now';
    if (diffMinutes < 60) return `${diffMinutes}m ago`;
    
    const diffHours = Math.floor(diffMinutes / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    
    return date.toLocaleDateString();
  };

  const handleCopyToNotesClick = async () => {
    if (!selectedOption || isCopying) return;
    
    setIsCopying(true);
    try {
      const success = await onCopyToNotes(selectedOption);
      if (success) {
        toast.success('Itinerary copied to clipboard!', {
          description: 'You can now paste it into your notes app or documents.',
          duration: 3000,
        });
      } else {
        toast.error('Failed to copy to clipboard', {
          description: 'Please try again or check your browser permissions.',
          duration: 4000,
        });
      }
    } catch (error) {
      toast.error('Failed to copy to clipboard', {
        description: 'An unexpected error occurred.',
        duration: 4000,
      });
    } finally {
      setIsCopying(false);
    }
  };

  const selectedOption = options.find(option => option.id === selectedOptionId);

  return (
    <header className="sticky top-0 z-10 bg-background border-b border-border p-4">
      <div className="flex flex-col gap-4">
        {/* Main header row */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <h1 className="text-xl font-semibold">Trip Option Mapper</h1>
            
            {/* Status indicator */}
            <Badge 
              variant={editingState.isDirty ? "secondary" : "default"}
              className="flex items-center gap-1"
            >
              {editingState.isDirty ? (
                <>
                  <Clock className="w-3 h-3" />
                  Unsaved changes
                </>
              ) : (
                <>
                  <Save className="w-3 h-3" />
                  All saved
                </>
              )}
            </Badge>
            
            {editingState.lastSaved && !editingState.isDirty && (
              <span className="text-xs text-muted-foreground">
                Last saved: {formatLastSaved(editingState.lastSaved)}
              </span>
            )}
          </div>
          
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full sm:w-auto">
            {options.length > 0 && (
              <Select 
                value={selectedOptionId || ''} 
                onValueChange={onOptionSelect}
                disabled={isProcessing}
              >
                <SelectTrigger className="w-full sm:w-48">
                  <SelectValue placeholder="Select option" />
                </SelectTrigger>
                <SelectContent>
                  {options.map(option => (
                    <SelectItem key={option.id} value={option.id}>
                      {option.id} {hasActivities && '🗓️'}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>
        </div>

        {/* Action buttons row */}
        <div className="flex flex-col sm:flex-row gap-3">
          {/* Upload section */}
          <div className="flex-1 space-y-2">
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-muted-foreground" />
              <span className="text-sm font-medium">CSV Import</span>
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={downloadItineraryTemplate}
                disabled={isProcessing}
              >
                <Download className="w-4 h-4 mr-1" />
                Template
              </Button>
              <Button
                onClick={handleItineraryUploadClick}
                disabled={isProcessing}
                variant="secondary"
                className="flex-1"
              >
                <Upload className="w-4 h-4 mr-1" />
                Import Itinerary
              </Button>
              <Button
                onClick={handleActivitiesUploadClick}
                disabled={isProcessing || options.length === 0}
                variant="secondary"
                size="sm"
              >
                <Calendar className="w-4 h-4 mr-1" />
                Import Activities
              </Button>
            </div>
          </div>

          {/* Options management section */}
          <div className="flex-1 space-y-2">
            <div className="flex items-center gap-2">
              <Plus className="w-4 h-4 text-muted-foreground" />
              <span className="text-sm font-medium">Options</span>
            </div>
            <div className="flex gap-2">
              <Button
                onClick={onAddOption}
                disabled={isProcessing}
                size="sm"
                variant="outline"
              >
                <Plus className="w-4 h-4 mr-1" />
                Add Option
              </Button>
              <Button
                onClick={onClearAllStopsInOption}
                disabled={isProcessing || !selectedOption || selectedOption.stops.length === 0}
                size="sm"
                variant="outline"
              >
                <Trash2 className="w-4 h-4 mr-1" />
                Clear Stops
              </Button>
              <Button
                onClick={onClearAllOptions}
                disabled={isProcessing || options.length === 0}
                size="sm"
                variant="destructive"
              >
                <X className="w-4 h-4 mr-1" />
                Clear All
              </Button>
            </div>
          </div>

          {/* Editing section */}
          {options.length > 0 && (
            <div className="flex-1 space-y-2">
              <div className="flex items-center gap-2">
                <Plus className="w-4 h-4 text-muted-foreground" />
                <span className="text-sm font-medium">Edit Trip</span>
              </div>
              <div className="flex gap-2">
                <Button
                  onClick={onAddStop}
                  disabled={isProcessing || options.length === 0}
                  size="sm"
                >
                  <Plus className="w-4 h-4 mr-1" />
                  Add Stop
                </Button>
                <Button
                  onClick={onAddActivity}
                  disabled={isProcessing || options.length === 0}
                  size="sm"
                  variant="outline"
                >
                  <Plus className="w-4 h-4 mr-1" />
                  Add Activity
                </Button>
                <Button
                  onClick={onSaveCSVs}
                  disabled={isProcessing || options.length === 0}
                  variant={editingState.isDirty ? "default" : "outline"}
                  size="sm"
                >
                  <Save className="w-4 h-4 mr-1" />
                  Export CSVs
                </Button>
              </div>
            </div>
          )}
           
          {/* Export section */}
          {options.length > 0 && selectedOption && (
            <div className="flex-1 space-y-2">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-muted-foreground" />
                <span className="text-sm font-medium">Share</span>
              </div>
              <div className="flex gap-2">
                <Button
                  onClick={handleCopyToNotesClick}
                  disabled={isProcessing || !selectedOption || isCopying}
                  size="sm"
                  variant="outline"
                  className="flex-1"
                >
                  {isCopying ? (
                    <>
                      <CheckCircle className="w-4 h-4 mr-1 animate-spin" />
                      Copying...
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4 mr-1" />
                      Copy to Notes
                    </>
                  )}
                </Button>
              </div>
            </div>
          )}
        </div>

        {/* Hidden file inputs */}
        <input
          ref={itineraryInputRef}
          type="file"
          accept=".csv"
          onChange={handleItineraryFileChange}
          className="hidden"
          aria-hidden="true"
        />
        <input
          ref={activitiesInputRef}
          type="file"
          accept=".csv"
          onChange={handleActivitiesFileChange}
          className="hidden"
          aria-hidden="true"
        />
      </div>
      
      {/* Parse Errors */}
      {errors.length > 0 && (
        <div className="mt-4 space-y-2">
          <Alert variant="destructive">
            <AlertCircle className="w-4 h-4" />
            <AlertDescription>
              <div className="space-y-1">
                <p className="font-medium">Itinerary CSV Errors:</p>
                <div className="max-h-24 overflow-y-auto space-y-1">
                  {errors.slice(0, 3).map((error, index) => (
                    <p key={index} className="text-xs">{error}</p>
                  ))}
                  {errors.length > 3 && (
                    <p className="text-xs text-muted-foreground">
                      ...and {errors.length - 3} more errors
                    </p>
                  )}
                </div>
              </div>
            </AlertDescription>
          </Alert>
        </div>
      )}

      {/* Activities Errors */}
      {activitiesErrors.length > 0 && (
        <div className="mt-4">
          <Alert variant="destructive">
            <Calendar className="w-4 h-4" />
            <AlertDescription>
              <div className="space-y-1">
                <p className="font-medium">Activities CSV Errors:</p>
                <div className="max-h-24 overflow-y-auto space-y-1">
                  {activitiesErrors.slice(0, 3).map((error, index) => (
                    <p key={index} className="text-xs">{error}</p>
                  ))}
                  {activitiesErrors.length > 3 && (
                    <p className="text-xs text-muted-foreground">
                      ...and {activitiesErrors.length - 3} more activities errors
                    </p>
                  )}
                </div>
              </div>
            </AlertDescription>
          </Alert>
        </div>
      )}
    </header>
  );
}