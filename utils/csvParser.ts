import { TripStop, Activity, TripOption, ParsedCSV, ParsedActivitiesCSV, StopWithActivities, DayActivities } from '../types/trip';

const REQUIRED_ITINERARY_COLUMNS = [
  'option_id',
  'stop_id',
  'order_index', 
  'start_date',
  'end_date',
  'city_or_area',
  'latitude',
  'longitude'
];

const REQUIRED_ACTIVITIES_COLUMNS = [
  'option_id',
  'stop_id',
  'activity_id',
  'date',
  'title',
  'type',
  'latitude',
  'longitude'
];

export function parseItineraryCSV(csvText: string): ParsedCSV {
  const errors: string[] = [];
  const rows = csvText.trim().split('\n');
  
  if (rows.length < 2) {
    return { options: [], errors: ['CSV must contain at least a header row and one data row'] };
  }

  const headers = rows[0].split(',').map(h => h.trim().toLowerCase());
  
  // Check for required columns
  const missingColumns = REQUIRED_ITINERARY_COLUMNS.filter(col => !headers.includes(col));
  if (missingColumns.length > 0) {
    errors.push(`Missing required columns: ${missingColumns.join(', ')}`);
    return { options: [], errors };
  }

  const stops: TripStop[] = [];
  
  for (let i = 1; i < rows.length; i++) {
    const values = parseCSVRow(rows[i]);
    if (values.length !== headers.length) {
      errors.push(`Row ${i + 1}: Column count mismatch`);
      continue;
    }

    try {
      const stop = parseStopFromRow(headers, values, i + 1);
      if (stop) {
        stops.push(stop);
      }
    } catch (error) {
      errors.push(`Row ${i + 1}: ${error}`);
    }
  }

  if (stops.length === 0) {
    return { options: [], errors: errors.length > 0 ? errors : ['No valid stops found'] };
  }

  const options = groupStopsIntoOptions(stops);
  
  return { options, errors };
}

export function parseActivitiesCSV(csvText: string): ParsedActivitiesCSV {
  const errors: string[] = [];
  const rows = csvText.trim().split('\n');
  
  if (rows.length < 2) {
    return { activities: [], errors: ['CSV must contain at least a header row and one data row'] };
  }

  const headers = rows[0].split(',').map(h => h.trim().toLowerCase());
  
  // Check for required columns
  const missingColumns = REQUIRED_ACTIVITIES_COLUMNS.filter(col => !headers.includes(col));
  if (missingColumns.length > 0) {
    errors.push(`Missing required columns: ${missingColumns.join(', ')}`);
    return { activities: [], errors };
  }

  const activities: Activity[] = [];
  
  for (let i = 1; i < rows.length; i++) {
    const values = parseCSVRow(rows[i]);
    if (values.length !== headers.length) {
      errors.push(`Row ${i + 1}: Column count mismatch`);
      continue;
    }

    try {
      const activity = parseActivityFromRow(headers, values, i + 1);
      if (activity) {
        activities.push(activity);
      }
    } catch (error) {
      errors.push(`Row ${i + 1}: ${error}`);
    }
  }

  return { activities, errors };
}

function parseCSVRow(row: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  
  for (let i = 0; i < row.length; i++) {
    const char = row[i];
    
    if (char === '"') {
      inQuotes = !inQuotes;
    } else if (char === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }
  
  result.push(current.trim());
  return result;
}

function parseStopFromRow(headers: string[], values: string[], rowNum: number): TripStop {
  const getValue = (column: string) => {
    const index = headers.indexOf(column);
    return index >= 0 ? values[index]?.trim() : '';
  };

  const getNumberValue = (column: string): number | undefined => {
    const value = getValue(column);
    if (!value) return undefined;
    const num = parseFloat(value);
    return isNaN(num) ? undefined : num;
  };

  const start_date = getValue('start_date');
  const end_date = getValue('end_date');
  
  if (!isValidDate(start_date) || !isValidDate(end_date)) {
    throw new Error('Invalid date format. Use YYYY-MM-DD');
  }

  const latitude = getNumberValue('latitude');
  const longitude = getNumberValue('longitude');
  
  if (latitude === undefined || longitude === undefined) {
    throw new Error('Invalid latitude/longitude');
  }

  const order_index = getNumberValue('order_index');
  if (order_index === undefined) {
    throw new Error('Invalid order_index');
  }

  // Calculate nights if not provided
  const providedNights = getNumberValue('nights');
  const calculatedNights = providedNights ?? calculateNights(start_date, end_date);

  return {
    option_id: getValue('option_id'),
    stop_id: getValue('stop_id'),
    order_index,
    start_date,
    end_date,
    city_or_area: getValue('city_or_area'),
    latitude,
    longitude,
    hotel_name: getValue('hotel_name') || undefined,
    hotel_url: getValue('hotel_url') || undefined,
    notes: getValue('notes') || undefined,
    travel_mode: getValue('travel_mode') || 'drive',
    est_drive_minutes_to_next: getNumberValue('est_drive_minutes_to_next'),
    nightly_rate: getNumberValue('nightly_rate'),
    nights: calculatedNights
  };
}

function parseActivityFromRow(headers: string[], values: string[], rowNum: number): Activity {
  const getValue = (column: string) => {
    const index = headers.indexOf(column);
    return index >= 0 ? values[index]?.trim() : '';
  };

  const getNumberValue = (column: string): number | undefined => {
    const value = getValue(column);
    if (!value) return undefined;
    const num = parseFloat(value);
    return isNaN(num) ? undefined : num;
  };

  const date = getValue('date');
  if (!isValidDate(date)) {
    throw new Error('Invalid date format. Use YYYY-MM-DD');
  }

  const latitude = getNumberValue('latitude');
  const longitude = getNumberValue('longitude');
  
  if (latitude === undefined || longitude === undefined) {
    throw new Error('Invalid latitude/longitude');
  }

  const type = getValue('type').toLowerCase();
  const validTypes = [
    'restaurant', 'walk', 'attraction', 'cafe', 'bar', 'shopping', 'museum', 'tour',
    'transport', 'hotel_checkin', 'hotel_checkout', 'spa', 'entertainment', 'sports',
    'nature', 'cultural', 'market', 'beach', 'other'
  ];
  if (!validTypes.includes(type)) {
    throw new Error(`Invalid activity type. Must be one of: ${validTypes.join(', ')}`);
  }

  const start_time = getValue('start_time');
  const end_time = getValue('end_time');
  
  if (start_time && !isValidTime(start_time)) {
    throw new Error('Invalid start_time format. Use HH:MM');
  }
  
  if (end_time && !isValidTime(end_time)) {
    throw new Error('Invalid end_time format. Use HH:MM');
  }

  return {
    option_id: getValue('option_id'),
    stop_id: getValue('stop_id'),
    activity_id: getValue('activity_id'),
    date,
    title: getValue('title'),
    type: type as any,
    latitude,
    longitude,
    start_time: start_time || undefined,
    end_time: end_time || undefined,
    website_url: getValue('website_url') || undefined,
    reservation_url: getValue('reservation_url') || undefined,
    address: getValue('address') || undefined,
    notes: getValue('notes') || undefined,
    cost_estimate: getNumberValue('cost_estimate')
  };
}

function isValidDate(dateString: string): boolean {
  const date = new Date(dateString);
  return !isNaN(date.getTime()) && dateString.match(/^\d{4}-\d{2}-\d{2}$/);
}

function isValidTime(timeString: string): boolean {
  return timeString.match(/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/);
}

function calculateNights(startDate: string, endDate: string): number {
  // Parse dates without timezone conversion
  const start = new Date(startDate + 'T00:00:00');
  const end = new Date(endDate + 'T00:00:00');
  const diffTime = end.getTime() - start.getTime();
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
}

function groupStopsIntoOptions(stops: TripStop[]): TripOption[] {
  const grouped = stops.reduce((acc, stop) => {
    if (!acc[stop.option_id]) {
      acc[stop.option_id] = [];
    }
    acc[stop.option_id].push(stop);
    return acc;
  }, {} as Record<string, TripStop[]>);

  return Object.entries(grouped).map(([id, stops]) => {
    const sortedStops = stops.sort((a, b) => a.order_index - b.order_index);
    
    const stopsWithActivities: StopWithActivities[] = sortedStops.map(stop => ({
      ...stop,
      activitiesByDate: []
    }));
    
    const totalNights = sortedStops.reduce((sum, stop) => sum + (stop.nights || 0), 0);
    const totalDriveMinutes = sortedStops.reduce((sum, stop) => sum + (stop.est_drive_minutes_to_next || 0), 0);
    const totalCost = sortedStops.every(stop => stop.nightly_rate && stop.nights)
      ? sortedStops.reduce((sum, stop) => sum + (stop.nightly_rate! * stop.nights!), 0)
      : undefined;

    return {
      id,
      stops: stopsWithActivities,
      totalNights,
      totalDriveMinutes,
      totalCost,
      arrivalCity: sortedStops[0]?.city_or_area || '',
      departureCity: sortedStops[sortedStops.length - 1]?.city_or_area || ''
    };
  });
}

export function mergeActivitiesIntoOptions(options: TripOption[], activities: Activity[]): TripOption[] {
  return options.map(option => {
    const stops = option.stops.map(stop => {
      const stopActivities = activities.filter(
        activity => activity.option_id === option.id && activity.stop_id === stop.stop_id
      );

      const activitiesByDate = groupActivitiesByDate(stopActivities, stop.start_date, stop.end_date);

      return {
        ...stop,
        activitiesByDate
      };
    });

    return {
      ...option,
      stops
    };
  });
}

export function groupActivitiesByDate(activities: Activity[], startDate: string, endDate: string): DayActivities[] {
  const grouped: Record<string, Activity[]> = {};
  
  // Initialize all dates in the stop's range without timezone conversion
  const start = new Date(startDate + 'T00:00:00');
  const end = new Date(endDate + 'T00:00:00');
  for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    const dateStr = `${year}-${month}-${day}`;
    grouped[dateStr] = [];
  }

  // Group activities by date
  activities.forEach(activity => {
    if (!grouped[activity.date]) {
      grouped[activity.date] = [];
    }
    grouped[activity.date].push(activity);
  });

  // Sort activities within each date by start_time
  Object.values(grouped).forEach(dayActivities => {
    dayActivities.sort((a, b) => {
      const timeA = a.start_time || '00:00';
      const timeB = b.start_time || '00:00';
      return timeA.localeCompare(timeB);
    });
  });

  // Convert to array and sort by date
  return Object.entries(grouped)
    .map(([date, activities]) => ({ date, activities }))
    .sort((a, b) => a.date.localeCompare(b.date));
}

export function generateItinerarySampleCSV(): string {
  const headers = [
    'option_id', 'stop_id', 'order_index', 'start_date', 'end_date', 'city_or_area',
    'latitude', 'longitude', 'hotel_name', 'hotel_url', 'notes', 'travel_mode',
    'est_drive_minutes_to_next', 'nightly_rate', 'nights'
  ];

  const sampleData = [
    ['Option A', 'sirmione-1', '1', '2025-08-28', '2025-08-30', 'Sirmione', 
     '45.4949', '10.6073', 'Grand Hotel Terme',
     'https://www.termedisirmione.com/en/grand-hotel-terme', 
     'Arrive MXP ~12:00; thermal spa', 'drive', '180', '200', '2'],
    ['Option A', 'ortisei-1', '2', '2025-08-30', '2025-09-02', 'Ortisei',
     '46.5752', '11.6756', 'Hotel Gardena Grödnerhof',
     'https://www.gardena.it/en', 'Seceda, Alpe di Siusi, beginner VF',
     'drive', '210', '180', '3'],
    ['Option A', 'faggeto-1', '3', '2025-09-02', '2025-09-05', 'Faggeto Lario (Lake Como)',
     '45.8536', '9.1586', 'Airbnb Faggeto Lario',
     'https://www.airbnb.com/', 'Lake days; ferry to Como/Bellagio',
     'drive', '90', '150', '3'],
    ['Option A', 'milan-1', '4', '2025-09-05', '2025-09-09', 'Milan',
     '45.4654', '9.1859', 'Hotel (TBD)', '',
     'Monza GP weekend; city dining', 'drive', '', '220', '4']
  ];

  return [headers.join(','), ...sampleData.map(row => row.join(','))].join('\n');
}

export function generateActivitiesSampleCSV(): string {
  const headers = [
    'option_id', 'stop_id', 'activity_id', 'date', 'title', 'type',
    'latitude', 'longitude', 'start_time', 'end_time', 'website_url', 
    'reservation_url', 'address', 'notes', 'cost_estimate'
  ];

  const sampleData = [
    ['Option A', 'sirmione-1', 'sirmione-d1-r1', '2025-08-28', 'Dinner at Osteria al Torcol', 'restaurant',
     '45.4956', '10.6066', '19:30', '21:30', 'https://www.osterialtorcol.it', '',
     'Via San Salvatore, 30, Sirmione', 'Local Lombard cuisine', '45'],
    ['Option A', 'sirmione-1', 'sirmione-d2-a1', '2025-08-29', 'Visit Scaliger Castle', 'attraction',
     '45.4951', '10.6067', '10:00', '11:30', '', '',
     'Piazza Castello, 1, Sirmione', 'Medieval castle with lake views', '15'],
    ['Option A', 'sirmione-1', 'sirmione-d2-r1', '2025-08-29', 'Lunch at La Speranzina', 'restaurant',
     '45.4985', '10.6019', '12:30', '14:00', 'https://www.villasanbiagio.it', '',
     'Via Punta Staffalo, 11, Sirmione', 'Michelin-starred lakeside dining', '85'],
    ['Option A', 'ortisei-1', 'ortisei-d1-a1', '2025-08-30', 'Seceda Cable Car & Hike', 'attraction',
     '46.5752', '11.6756', '09:00', '16:00', 'https://www.ortisei.com', '',
     'Seceda Cable Car Station', 'Iconic Dolomites ridge walk', '35']
  ];

  return [headers.join(','), ...sampleData.map(row => row.join(','))].join('\n');
}