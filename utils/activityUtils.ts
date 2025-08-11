import { ActivityType } from '../types/trip';
import { 
  Utensils, MapPin, Camera, Coffee, Wine, ShoppingBag, MoreHorizontal,
  Building, MapIcon, Car, DoorOpen, DoorClosed, Waves, Clapperboard,
  Dumbbell, TreePine, Landmark, Store, Sun
} from 'lucide-react';

export function getActivityIcon(type: ActivityType) {
  switch (type) {
    case 'restaurant':
      return Utensils;
    case 'walk':
      return MapPin;
    case 'attraction':
      return Camera;
    case 'cafe':
      return Coffee;
    case 'bar':
      return Wine;
    case 'shopping':
      return ShoppingBag;
    case 'museum':
      return Building;
    case 'tour':
      return MapIcon;
    case 'transport':
      return Car;
    case 'hotel_checkin':
      return DoorOpen;
    case 'hotel_checkout':
      return DoorClosed;
    case 'spa':
      return Waves;
    case 'entertainment':
      return Clapperboard;
    case 'sports':
      return Dumbbell;
    case 'nature':
      return TreePine;
    case 'cultural':
      return Landmark;
    case 'market':
      return Store;
    case 'beach':
      return Sun;
    case 'other':
    default:
      return MoreHorizontal;
  }
}

export function getActivityColor(type: ActivityType | 'route'): string {
  switch (type) {
    case 'restaurant':
      return '#ef4444'; // red
    case 'walk':
      return '#22c55e'; // green
    case 'attraction':
      return '#3b82f6'; // blue
    case 'cafe':
      return '#a855f7'; // purple
    case 'bar':
      return '#f59e0b'; // amber
    case 'shopping':
      return '#ec4899'; // pink
    case 'museum':
      return '#8b5cf6'; // violet
    case 'tour':
      return '#06b6d4'; // cyan
    case 'transport':
      return '#64748b'; // slate
    case 'hotel_checkin':
      return '#0ea5e9'; // sky
    case 'hotel_checkout':
      return '#f97316'; // orange
    case 'spa':
      return '#14b8a6'; // teal
    case 'entertainment':
      return '#f43f5e'; // rose
    case 'sports':
      return '#84cc16'; // lime
    case 'nature':
      return '#16a34a'; // green-600
    case 'cultural':
      return '#7c3aed'; // violet-600
    case 'market':
      return '#dc2626'; // red-600
    case 'beach':
      return '#0891b2'; // cyan-600
    case 'route':
      return '#8b5cf6'; // violet for day routes
    case 'other':
    default:
      return '#6b7280'; // gray
  }
}

export function getActivityBadgeVariant(type: ActivityType): 'default' | 'secondary' | 'destructive' | 'outline' {
  switch (type) {
    case 'restaurant':
    case 'bar':
    case 'cafe':
      return 'destructive';
    case 'walk':
    case 'attraction':
    case 'nature':
    case 'beach':
      return 'default';
    case 'shopping':
    case 'museum':
    case 'cultural':
    case 'market':
      return 'secondary';
    case 'transport':
    case 'hotel_checkin':
    case 'hotel_checkout':
    case 'other':
    default:
      return 'outline';
  }
}

export function formatTime(time?: string): string {
  if (!time) return '';
  
  const [hours, minutes] = time.split(':');
  const hour24 = parseInt(hours);
  const isPM = hour24 >= 12;
  const hour12 = hour24 === 0 ? 12 : hour24 > 12 ? hour24 - 12 : hour24;
  
  return `${hour12}:${minutes} ${isPM ? 'PM' : 'AM'}`;
}

export function formatTimeRange(startTime?: string, endTime?: string): string {
  if (!startTime && !endTime) return '';
  if (!endTime) return formatTime(startTime);
  if (!startTime) return `Until ${formatTime(endTime)}`;
  
  return `${formatTime(startTime)} - ${formatTime(endTime)}`;
}

export function getActivityDisplayInfo(type: ActivityType): { icon: string; color: string } {
  const iconMap = {
    restaurant: '🍴',
    walk: '👟',
    attraction: '📸',
    cafe: '☕',
    bar: '🍷',
    shopping: '🛍️',
    museum: '🏛️',
    tour: '🗺️',
    transport: '🚗',
    hotel_checkin: '🏨',
    hotel_checkout: '🧳',
    spa: '🧘',
    entertainment: '🎭',
    sports: '⚽',
    nature: '🌲',
    cultural: '🏛️',
    market: '🏪',
    beach: '🏖️',
    other: '📍'
  };

  return {
    icon: iconMap[type] || '📍',
    color: getActivityColor(type)
  };
}

export function createActivityMapIcon(
  type: ActivityType, 
  options: { isHighlighted?: boolean; isForSelectedStop?: boolean; size?: number } = {}
): string {
  const { icon, color } = getActivityDisplayInfo(type);
  const { isHighlighted = false, isForSelectedStop = false, size = 24 } = options;
  
  const highlightClass = isHighlighted ? 'animate-pulse' : '';
  const selectedClass = isForSelectedStop ? 'ring-2 ring-primary' : '';
  
  return `<div class="w-6 h-6 rounded-full flex items-center justify-center text-xs shadow-lg border border-white ${highlightClass} ${selectedClass}" style="background-color: ${color}; color: white;">${icon}</div>`;
}

// Legacy function for backwards compatibility
export function createActivityMapIconLegacy(type: ActivityType, L: any): any {
  const { icon, color } = getActivityDisplayInfo(type);
  
  return L.divIcon({
    className: 'custom-activity-marker',
    html: `<div class="w-6 h-6 rounded-full flex items-center justify-center text-xs shadow-lg border border-white" style="background-color: ${color}; color: white;">${icon}</div>`,
    iconSize: [24, 24],
    iconAnchor: [12, 12]
  });
}