import { TripOption, Activity, EditingState } from '../types/trip';

// Utility function to parse dates without timezone conversion
export function parseLocalDate(dateString: string): Date {
  return new Date(dateString + 'T00:00:00');
}

// Utility function to format date for display without timezone conversion
export function formatLocalDateToString(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

const LOCALSTORAGE_KEY = 'trip-mapper-data';
const AUTOSAVE_DEBOUNCE_MS = 1000;

let autosaveTimeout: NodeJS.Timeout | null = null;

export interface StoredData {
  options: TripOption[];
  selectedOptionId: string | null;
  expandedStops: string[];
  dayRouteEnabled: Record<string, boolean>;
  lastSaved: string;
}

export function saveToLocalStorage(data: StoredData): void {
  try {
    localStorage.setItem(LOCALSTORAGE_KEY, JSON.stringify(data));
  } catch (error) {
    console.warn('Failed to save to localStorage:', error);
  }
}

export function loadFromLocalStorage(): StoredData | null {
  try {
    const stored = localStorage.getItem(LOCALSTORAGE_KEY);
    return stored ? JSON.parse(stored) : null;
  } catch (error) {
    console.warn('Failed to load from localStorage:', error);
    return null;
  }
}

export function autosave(data: StoredData): void {
  if (autosaveTimeout) {
    clearTimeout(autosaveTimeout);
  }
  
  autosaveTimeout = setTimeout(() => {
    saveToLocalStorage({
      ...data,
      lastSaved: new Date().toISOString()
    });
  }, AUTOSAVE_DEBOUNCE_MS);
}

export function clearLocalStorage(): void {
  try {
    localStorage.removeItem(LOCALSTORAGE_KEY);
  } catch (error) {
    console.warn('Failed to clear localStorage:', error);
  }
}

export function exportItineraryCSV(options: TripOption[]): string {
  const headers = [
    'option_id',
    'stop_id',
    'order_index',
    'start_date',
    'end_date',
    'city_or_area',
    'latitude',
    'longitude',
    'hotel_name',
    'hotel_url',
    'notes',
    'travel_mode',
    'est_drive_minutes_to_next',
    'nightly_rate',
    'nights'
  ];

  const rows: string[][] = [];
  
  options.forEach(option => {
    option.stops.forEach(stop => {
      rows.push([
        stop.option_id,
        stop.stop_id,
        stop.order_index.toString(),
        stop.start_date,
        stop.end_date,
        stop.city_or_area,
        stop.latitude.toString(),
        stop.longitude.toString(),
        stop.hotel_name || '',
        stop.hotel_url || '',
        stop.notes || '',
        stop.travel_mode || 'drive',
        stop.est_drive_minutes_to_next ? stop.est_drive_minutes_to_next.toString() : '',
        stop.nightly_rate ? stop.nightly_rate.toString() : '',
        stop.nights ? stop.nights.toString() : ''
      ]);
    });
  });

  // Sort by option_id then order_index
  rows.sort((a, b) => {
    if (a[0] !== b[0]) return a[0].localeCompare(b[0]);
    return parseInt(a[2]) - parseInt(b[2]);
  });

  return [headers, ...rows].map(row => 
    row.map(cell => {
      // Escape quotes and wrap in quotes if contains comma or quotes
      const escaped = cell.replace(/"/g, '""');
      return /[",\n\r]/.test(escaped) ? `"${escaped}"` : escaped;
    }).join(',')
  ).join('\n');
}

export function exportActivitiesCSV(options: TripOption[]): string {
  const headers = [
    'option_id',
    'stop_id',
    'activity_id',
    'date',
    'title',
    'type',
    'latitude',
    'longitude',
    'start_time',
    'end_time',
    'website_url',
    'reservation_url',
    'address',
    'notes',
    'cost_estimate'
  ];

  const rows: string[][] = [];
  
  options.forEach(option => {
    option.stops.forEach(stop => {
      stop.activitiesByDate.forEach(day => {
        day.activities.forEach(activity => {
          rows.push([
            activity.option_id,
            activity.stop_id,
            activity.activity_id,
            activity.date,
            activity.title,
            activity.type,
            activity.latitude.toString(),
            activity.longitude.toString(),
            activity.start_time || '',
            activity.end_time || '',
            activity.website_url || '',
            activity.reservation_url || '',
            activity.address || '',
            activity.notes || '',
            activity.cost_estimate ? activity.cost_estimate.toString() : ''
          ]);
        });
      });
    });
  });

  // Sort by option_id, stop_id, date, then activity_id
  rows.sort((a, b) => {
    if (a[0] !== b[0]) return a[0].localeCompare(b[0]);
    if (a[1] !== b[1]) return a[1].localeCompare(b[1]);
    if (a[3] !== b[3]) return a[3].localeCompare(b[3]);
    return a[2].localeCompare(b[2]);
  });

  return [headers, ...rows].map(row => 
    row.map(cell => {
      // Escape quotes and wrap in quotes if contains comma or quotes
      const escaped = cell.replace(/"/g, '""');
      return /[",\n\r]/.test(escaped) ? `"${escaped}"` : escaped;
    }).join(',')
  ).join('\n');
}

export function downloadCSV(content: string, filename: string): void {
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  
  if (link.download !== undefined) {
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }
}

export function reorderStops(stops: any[], fromIndex: number, toIndex: number): any[] {
  const newStops = [...stops];
  const [movedStop] = newStops.splice(fromIndex, 1);
  newStops.splice(toIndex, 0, movedStop);
  
  // Update order_index for all stops
  return newStops.map((stop, index) => ({
    ...stop,
    order_index: index + 1
  }));
}

export function generateUniqueStopId(optionId: string, options: TripOption[]): string {
  const option = options.find(opt => opt.id === optionId);
  if (!option) return 'stop-1';
  
  const existingIds = option.stops.map(stop => stop.stop_id);
  let counter = 1;
  let newId = `stop-${counter}`;
  
  while (existingIds.includes(newId)) {
    counter++;
    newId = `stop-${counter}`;
  }
  
  return newId;
}

export function generateUniqueActivityId(stopId: string, option: TripOption): string {
  const stop = option.stops.find(s => s.stop_id === stopId);
  if (!stop) return `${stopId}-act-1`;
  
  const existingIds = stop.activitiesByDate
    .flatMap(day => day.activities)
    .map(activity => activity.activity_id);
  
  let counter = 1;
  let newId = `${stopId}-act-${counter}`;
  
  while (existingIds.includes(newId)) {
    counter++;
    newId = `${stopId}-act-${counter}`;
  }
  
  return newId;
}

export function recalculateOptionTotals(option: TripOption): TripOption {
  const totalNights = option.stops.reduce((sum, stop) => sum + (stop.nights || 0), 0);
  const totalDriveMinutes = option.stops.reduce((sum, stop) => sum + (stop.est_drive_minutes_to_next || 0), 0);
  const totalCost = option.stops.every(stop => stop.nightly_rate && stop.nights)
    ? option.stops.reduce((sum, stop) => sum + (stop.nightly_rate! * stop.nights!), 0)
    : undefined;

  return {
    ...option,
    totalNights,
    totalDriveMinutes,
    totalCost,
    arrivalCity: option.stops[0]?.city_or_area || '',
    departureCity: option.stops[option.stops.length - 1]?.city_or_area || ''
  };
}