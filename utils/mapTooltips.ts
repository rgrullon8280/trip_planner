import { Activity } from '../types/trip';
import { formatDateRange } from './mapHelpers';

export const createStopTooltip = (stop: any, index: number): string => {
  const googleMapsUrl = `https://www.google.com/maps/search/?api=1&query=${stop.latitude},${stop.longitude}`;
  
  return `
    <div class="space-y-2">
      <div>
        <div class="font-medium text-sm">${stop.city_or_area}</div>
        <div class="text-xs text-muted-foreground">Stop ${index + 1}</div>
      </div>
      <div class="text-xs">
        <div>${formatDateRange(stop.start_date, stop.end_date)}</div>
        <div class="text-muted-foreground">${stop.hotel_name}</div>
      </div>
      <div class="pt-1 border-t border-border">
        <a 
          href="${googleMapsUrl}" 
          target="_blank" 
          class="inline-flex items-center gap-1 text-xs text-primary hover:underline"
          onclick="event.stopPropagation();"
        >
          <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"/>
          </svg>
          Open in Google Maps
        </a>
      </div>
    </div>
  `;
};

export const createActivityTooltip = (activity: Activity): string => {
  const googleMapsUrl = `https://www.google.com/maps/search/?api=1&query=${activity.latitude},${activity.longitude}`;
  const dateObj = new Date(activity.date + 'T00:00:00');
  const dateDisplay = dateObj.toLocaleDateString('en-US', { 
    weekday: 'short', 
    month: 'short', 
    day: 'numeric' 
  });
  
  const timeDisplay = activity.start_time ? 
    `${activity.start_time}${activity.end_time ? ` - ${activity.end_time}` : ''}` : 
    '';

  return `
    <div class="space-y-2">
      <div>
        <div class="font-medium text-sm">${activity.title}</div>
        <div class="text-xs text-muted-foreground capitalize">${activity.type}</div>
      </div>
      <div class="text-xs">
        <div>${dateDisplay}</div>
        ${timeDisplay ? `<div class="text-muted-foreground">${timeDisplay}</div>` : ''}
        ${activity.address ? `<div class="text-muted-foreground">${activity.address}</div>` : ''}
      </div>
      <div class="pt-1 border-t border-border">
        <a 
          href="${googleMapsUrl}" 
          target="_blank" 
          class="inline-flex items-center gap-1 text-xs text-primary hover:underline"
          onclick="event.stopPropagation();"
        >
          <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"/>
          </svg>
          Open in Google Maps
        </a>
      </div>
    </div>
  `;
};

export const createStopPopup = (stop: any): string => {
  return `
    <div class="max-w-xs">
      <h3 class="font-medium mb-1">${stop.city_or_area}</h3>
      <p class="text-sm text-muted-foreground mb-1">${formatDateRange(stop.start_date, stop.end_date)}</p>
      <p class="text-sm mb-1">${stop.hotel_name}</p>
      ${stop.notes ? `<p class="text-sm text-muted-foreground">${stop.notes}</p>` : ''}
      ${stop.hotel_url ? `<a href="${stop.hotel_url}" target="_blank" class="text-sm text-primary hover:underline">View Hotel</a>` : ''}
    </div>
  `;
};