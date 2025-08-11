import { parseItineraryCSV, parseActivitiesCSV, mergeActivitiesIntoOptions } from '../utils/csvParser';
import { exportItineraryCSV, exportActivitiesCSV, downloadCSV } from '../utils/dataUtils';
import { generateMarkdownSummary, copyMarkdownToClipboard } from '../utils/markdownExport';
import { TripOption } from '../types/trip';

export function createFileHandlers(
  tripState: any,
  mapState: any
) {
  const handleItineraryUpload = async (file: File) => {
    tripState.setIsProcessing(true);
    tripState.setErrors([]);
    tripState.setOptions([]);
    tripState.setSelectedOptionId(null);
    mapState.resetMapState();
    tripState.setEditingState({ isDirty: false, lastSaved: null });

    try {
      const text = await file.text();
      const result = parseItineraryCSV(text);
      
      tripState.setOptions(result.options);
      tripState.setErrors(result.errors);
      
      // Auto-select first option if available
      if (result.options.length > 0) {
        tripState.setSelectedOptionId(result.options[0].id);
      }
      
      // Clear cache when new data is uploaded
      mapState.invalidateRouteCache();
      tripState.markAsDirty();
    } catch (error) {
      tripState.setErrors(['Failed to read file. Please ensure it is a valid CSV file.']);
      tripState.setOptions([]);
      tripState.setSelectedOptionId(null);
    } finally {
      tripState.setIsProcessing(false);
    }
  };

  const handleActivitiesUpload = async (file: File) => {
    if (tripState.options.length === 0) {
      tripState.setActivitiesErrors(['Please upload an itinerary CSV first.']);
      return;
    }

    tripState.setIsProcessing(true);
    tripState.setActivitiesErrors([]);

    try {
      const text = await file.text();
      const result = parseActivitiesCSV(text);
      
      if (result.errors.length > 0) {
        tripState.setActivitiesErrors(result.errors);
      }

      // Merge activities into existing options
      const updatedOptions = mergeActivitiesIntoOptions(tripState.options, result.activities);
      tripState.setOptions(updatedOptions);

      // Validate activities against existing stops
      const validationErrors: string[] = [];
      const validOptionStopPairs = new Set();
      
      tripState.options.forEach((option: TripOption) => {
        option.stops.forEach(stop => {
          validOptionStopPairs.add(`${option.id}-${stop.stop_id}`);
        });
      });

      result.activities.forEach((activity, index) => {
        const pairKey = `${activity.option_id}-${activity.stop_id}`;
        if (!validOptionStopPairs.has(pairKey)) {
          validationErrors.push(`Row ${index + 2}: No matching stop found for option_id="${activity.option_id}", stop_id="${activity.stop_id}"`);
        }

        // Check if activity date is within stop date range
        const matchingOption = tripState.options.find((opt: TripOption) => opt.id === activity.option_id);
        const matchingStop = matchingOption?.stops.find(stop => stop.stop_id === activity.stop_id);
        
        if (matchingStop) {
          const activityDate = new Date(activity.date + 'T00:00:00');
          const startDate = new Date(matchingStop.start_date + 'T00:00:00');
          const endDate = new Date(matchingStop.end_date + 'T00:00:00');
          
          if (activityDate < startDate || activityDate > endDate) {
            validationErrors.push(`Row ${index + 2}: Activity date ${activity.date} is outside stop date range ${matchingStop.start_date} to ${matchingStop.end_date}`);
          }
        }
      });

      if (validationErrors.length > 0) {
        tripState.setActivitiesErrors((prev: string[]) => [...prev, ...validationErrors]);
      }

      tripState.markAsDirty();
    } catch (error) {
      tripState.setActivitiesErrors(['Failed to read file. Please ensure it is a valid CSV file.']);
    } finally {
      tripState.setIsProcessing(false);
    }
  };

  const handleSaveCSVs = () => {
    if (tripState.options.length === 0) return;

    // Generate and download itinerary CSV
    const itineraryContent = exportItineraryCSV(tripState.options);
    downloadCSV(itineraryContent, 'itinerary_main_latlng_exact.csv');

    // Generate and download activities CSV
    const activitiesContent = exportActivitiesCSV(tripState.options);
    downloadCSV(activitiesContent, 'itinerary_daily_activities_exact.csv');

    tripState.markAsSaved();
  };

  const handleCopyToNotes = async (selectedOption: TripOption | null): Promise<boolean> => {
    if (!selectedOption) return false;

    try {
      const markdown = generateMarkdownSummary(selectedOption);
      const success = await copyMarkdownToClipboard(markdown);
      return success;
    } catch (error) {
      console.error('Failed to copy to notes:', error);
      return false;
    }
  };

  return {
    handleItineraryUpload,
    handleActivitiesUpload,
    handleSaveCSVs,
    handleCopyToNotes
  };
}