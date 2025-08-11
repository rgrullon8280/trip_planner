export interface TripStop {
  option_id: string;
  stop_id: string;
  order_index: number;
  start_date: string;
  end_date: string;
  city_or_area: string;
  latitude: number;
  longitude: number;
  hotel_name?: string;
  hotel_url?: string;
  notes?: string;
  travel_mode?: string;
  est_drive_minutes_to_next?: number;
  nightly_rate?: number;
  nights?: number;
}

export interface Activity {
  option_id: string;
  stop_id: string;
  activity_id: string;
  date: string; // YYYY-MM-DD
  title: string;
  type: ActivityType;
  latitude: number;
  longitude: number;
  start_time?: string; // HH:MM
  end_time?: string; // HH:MM
  website_url?: string;
  reservation_url?: string;
  address?: string;
  notes?: string;
  cost_estimate?: number;
}

export type ActivityType = 
  | 'restaurant' 
  | 'walk' 
  | 'attraction' 
  | 'cafe' 
  | 'bar' 
  | 'shopping' 
  | 'museum'
  | 'tour'
  | 'transport'
  | 'hotel_checkin'
  | 'hotel_checkout'
  | 'spa'
  | 'entertainment'
  | 'sports'
  | 'nature'
  | 'cultural'
  | 'market'
  | 'beach'
  | 'other';

export type TravelMode = 'drive' | 'train' | 'ferry' | 'other';

export interface DayActivities {
  date: string;
  activities: Activity[];
}

export interface StopWithActivities extends TripStop {
  activitiesByDate: DayActivities[];
}

export interface TripOption {
  id: string;
  stops: StopWithActivities[];
  totalNights: number;
  totalDriveMinutes: number;
  totalCost?: number;
  arrivalCity: string;
  departureCity: string;
}

export interface ParsedCSV {
  options: TripOption[];
  errors: string[];
}

export interface ParsedActivitiesCSV {
  activities: Activity[];
  errors: string[];
}

export interface GeocodeProgress {
  current: number;
  total: number;
  currentAddress: string;
}

// New editing-related types
export interface EditingState {
  isDirty: boolean;
  lastSaved: Date | null;
}

export interface StopFormData {
  option_id: string;
  stop_id: string;
  city_or_area: string;
  start_date: string;
  end_date: string;
  latitude: string;
  longitude: string;
  hotel_name: string;
  hotel_url: string;
  notes: string;
  travel_mode: TravelMode;
}

export interface ActivityFormData {
  option_id: string;
  stop_id: string;
  activity_id: string;
  date: string;
  title: string;
  type: ActivityType;
  latitude: string;
  longitude: string;
  start_time: string;
  end_time: string;
  website_url: string;
  reservation_url: string;
  address: string;
  notes: string;
  cost_estimate: string;
}

export interface DraggedStop {
  stop: StopWithActivities;
  sourceIndex: number;
}