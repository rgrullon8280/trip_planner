import { useState, useRef, forwardRef, memo } from 'react';
import { TripOption, StopWithActivities, Activity } from '../types/trip';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { Switch } from './ui/switch';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from './ui/collapsible';
import { ExternalLink, MapPin, Clock, Calendar, DollarSign, ChevronDown, ChevronRight, 
         Edit, Trash2, GripVertical, Plus, X } from 'lucide-react';
import { getActivityIcon, getActivityBadgeVariant, formatTimeRange } from '../utils/activityUtils';

interface DetailsPanelProps {
  selectedOption: TripOption | null;
  expandedStops: Set<string>;
  selectedStopId: string | null;
  onToggleStop: (stopId: string) => void;
  onStopClick: (index: number) => void;
  dayRouteEnabled: Record<string, boolean>;
  onToggleDayRoute: (stopId: string, date: string) => void;
  dayRouteProfile: 'walk' | 'drive';
  onDayRouteProfileChange: (profile: 'walk' | 'drive') => void;
  onActivityClick: (activity: Activity) => void;
  onEditStop: (stop: StopWithActivities) => void;
  onDeleteStop: (stop: StopWithActivities) => void;
  onEditActivity: (activity: Activity) => void;
  onDeleteActivity: (activity: Activity) => void;
  onAddActivity: (stopId?: string) => void;
  onClearAllActivitiesInStop: (stopId: string) => void;
  onReorderStops: (fromIndex: number, toIndex: number) => void;
  highlightedStopId?: string | null;
  highlightedActivityId?: string | null;
}

export const DetailsPanel = forwardRef<HTMLDivElement, DetailsPanelProps>(({ 
  selectedOption, 
  expandedStops, 
  selectedStopId,
  onToggleStop,
  onStopClick,
  dayRouteEnabled,
  onToggleDayRoute,
  dayRouteProfile,
  onDayRouteProfileChange,
  onActivityClick,
  onEditStop,
  onDeleteStop,
  onEditActivity,
  onDeleteActivity,
  onAddActivity,
  onClearAllActivitiesInStop,
  onReorderStops,
  highlightedStopId,
  highlightedActivityId
}, ref) => {
  const [draggedItem, setDraggedItem] = useState<number | null>(null);
  const dragCounter = useRef(0);

  if (!selectedOption) {
    return (
      <div ref={ref} className="h-full flex items-center justify-center p-6">
        <div className="text-center space-y-4">
          <div className="w-16 h-16 mx-auto bg-muted rounded-full flex items-center justify-center">
            <MapPin className="w-8 h-8 text-muted-foreground" />
          </div>
          <div>
            <h3>Select an Option</h3>
            <p className="text-muted-foreground">Upload CSV files and choose an itinerary option to view details.</p>
          </div>
        </div>
      </div>
    );
  }

  const handleDragStart = (e: React.DragEvent, index: number) => {
    setDraggedItem(index);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/html', e.currentTarget.outerHTML);
    dragCounter.current = 0;
  };

  const handleDragEnd = () => {
    setDraggedItem(null);
    dragCounter.current = 0;
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  const handleDragEnter = (e: React.DragEvent) => {
    e.preventDefault();
    dragCounter.current++;
  };

  const handleDragLeave = (e: React.DragEvent) => {
    dragCounter.current--;
  };

  const handleDrop = (e: React.DragEvent, dropIndex: number) => {
    e.preventDefault();
    
    if (draggedItem !== null && draggedItem !== dropIndex) {
      onReorderStops(draggedItem, dropIndex);
    }
    
    setDraggedItem(null);
    dragCounter.current = 0;
  };

  return (
    <div ref={ref} className="h-full overflow-y-auto p-6 space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-2 gap-4">
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center space-x-2">
              <Calendar className="w-4 h-4 text-muted-foreground" />
              <div>
                <p className="text-sm text-muted-foreground">Total Nights</p>
                <p className="text-lg font-medium">{selectedOption.totalNights}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center space-x-2">
              <Clock className="w-4 h-4 text-muted-foreground" />
              <div>
                <p className="text-sm text-muted-foreground">Est. Drive</p>
                <p className="text-lg font-medium">{formatDriveTime(selectedOption.totalDriveMinutes)}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-4">
            <div>
              <p className="text-sm text-muted-foreground">Arrival</p>
              <p className="text-sm font-medium">{selectedOption.arrivalCity}</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-4">
            <div>
              <p className="text-sm text-muted-foreground">Departure</p>
              <p className="text-sm font-medium">{selectedOption.departureCity}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Cost Summary */}
      {selectedOption.totalCost && (
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center space-x-2">
              <DollarSign className="w-4 h-4 text-muted-foreground" />
              <div>
                <p className="text-sm text-muted-foreground">Total Estimated Cost</p>
                <p className="text-lg font-medium">€{selectedOption.totalCost.toFixed(2)}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Stops List */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span>Itinerary</span>
            <Button
              size="sm"
              onClick={() => onAddActivity()}
              className="flex items-center gap-1"
            >
              <Plus className="w-3 h-3" />
              Add Activity
            </Button>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {selectedOption.stops.map((stop, index) => (
            <MemoizedStopCard
              key={stop.stop_id}
              stop={stop}
              index={index}
              isExpanded={expandedStops.has(stop.stop_id)}
              isHighlighted={highlightedStopId === stop.stop_id}
              isSelected={selectedStopId === stop.stop_id}
              onToggle={() => onToggleStop(stop.stop_id)}
              onStopClick={() => onStopClick(index)}
              dayRouteEnabled={dayRouteEnabled}
              onToggleDayRoute={onToggleDayRoute}
              dayRouteProfile={dayRouteProfile}
              onDayRouteProfileChange={onDayRouteProfileChange}
              onActivityClick={onActivityClick}
              onEditStop={onEditStop}
              onDeleteStop={onDeleteStop}
              onEditActivity={onEditActivity}
              onDeleteActivity={onDeleteActivity}
              onAddActivity={() => onAddActivity(stop.stop_id)}
              onClearAllActivitiesInStop={() => onClearAllActivitiesInStop(stop.stop_id)}
              highlightedActivityId={highlightedActivityId}
              isDragging={draggedItem === index}
              onDragStart={(e) => handleDragStart(e, index)}
              onDragEnd={handleDragEnd}
              onDragOver={handleDragOver}
              onDragEnter={handleDragEnter}
              onDragLeave={handleDragLeave}
              onDrop={(e) => handleDrop(e, index)}
            />
          ))}
        </CardContent>
      </Card>
    </div>
  );
});

DetailsPanel.displayName = 'DetailsPanel';

// Memoize StopCard to prevent unnecessary re-renders
const MemoizedStopCard = memo(StopCard);

// Memoize other card components
const MemoizedDayActivitiesCard = memo(DayActivitiesCard);
const MemoizedActivityCard = memo(ActivityCard);

interface StopCardProps {
  stop: StopWithActivities;
  index: number;
  isExpanded: boolean;
  isHighlighted: boolean;
  isSelected: boolean;
  onToggle: () => void;
  onStopClick: () => void;
  dayRouteEnabled: Record<string, boolean>;
  onToggleDayRoute: (stopId: string, date: string) => void;
  dayRouteProfile: 'walk' | 'drive';
  onDayRouteProfileChange: (profile: 'walk' | 'drive') => void;
  onActivityClick: (activity: Activity) => void;
  onEditStop: (stop: StopWithActivities) => void;
  onDeleteStop: (stop: StopWithActivities) => void;
  onEditActivity: (activity: Activity) => void;
  onDeleteActivity: (activity: Activity) => void;
  onAddActivity: () => void;
  onClearAllActivitiesInStop: () => void;
  highlightedActivityId: string | null | undefined;
  isDragging: boolean;
  onDragStart: (e: React.DragEvent) => void;
  onDragEnd: () => void;
  onDragOver: (e: React.DragEvent) => void;
  onDragEnter: (e: React.DragEvent) => void;
  onDragLeave: (e: React.DragEvent) => void;
  onDrop: (e: React.DragEvent) => void;
}

function StopCard({
  stop,
  index,
  isExpanded,
  isHighlighted,
  isSelected,
  onToggle,
  onStopClick,
  dayRouteEnabled,
  onToggleDayRoute,
  dayRouteProfile,
  onDayRouteProfileChange,
  onActivityClick,
  onEditStop,
  onDeleteStop,
  onEditActivity,
  onDeleteActivity,
  onAddActivity,
  onClearAllActivitiesInStop,
  highlightedActivityId,
  isDragging,
  onDragStart,
  onDragEnd,
  onDragOver,
  onDragEnter,
  onDragLeave,
  onDrop
}: StopCardProps) {
  const hasActivities = stop.activitiesByDate?.some(day => day.activities.length > 0) || false;
  const totalActivities = stop.activitiesByDate?.reduce((sum, day) => sum + day.activities.length, 0) || 0;

  // CRITICAL: Wire list clicks to actually select the stop so the zoom effect triggers
  // Reason: Clicking a stop in the Details panel currently only expands/collapses it; 
  // it doesn't update selectedStopId. The zoom useEffect listens for selectedStopId changes, 
  // so it never fires from list clicks.
  const handleStopHeaderClick = () => {
    // First expand/collapse the stop
    onToggle();
    // Then call onStopClick to set selection and trigger zoom
    onStopClick();
  };

  return (
    <Collapsible open={isExpanded} onOpenChange={handleStopHeaderClick}>
      <div 
        className={`space-y-3 pb-4 border-b border-border last:border-0 ${
          isDragging ? 'opacity-50' : ''
        } ${isHighlighted ? 'bg-accent/50 rounded-lg p-2 border border-primary/30' : ''} ${
          isSelected ? 'bg-muted/70 rounded-lg p-2 border border-primary/20' : ''
        }`}
        draggable
        onDragStart={onDragStart}
        onDragEnd={onDragEnd}
        onDragOver={onDragOver}
        onDragEnter={onDragEnter}
        onDragLeave={onDragLeave}
        onDrop={onDrop}
        data-stop-id={stop.stop_id}
      >
        <div className="flex items-start space-x-3">
          {/* Drag handle */}
          <div className="flex items-center gap-2 mt-0.5">
            <div 
              className="cursor-grab active:cursor-grabbing p-1 hover:bg-muted rounded"
              aria-label="Drag to reorder"
            >
              <GripVertical className="w-4 h-4 text-muted-foreground" />
            </div>
            <Badge 
              variant={isSelected ? "default" : "outline"} 
              className={`shrink-0 ${isSelected ? 'bg-primary text-primary-foreground' : ''}`}
            >
              {index + 1}
            </Badge>
          </div>

          <CollapsibleTrigger asChild>
            <div className="flex-1 cursor-pointer hover:bg-muted/50 -m-2 p-2 rounded">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-medium">{stop.city_or_area}</h4>
                  <p className="text-sm text-muted-foreground">
                    {formatDateRange(stop.start_date, stop.end_date)} • {stop.nights} {stop.nights === 1 ? 'night' : 'nights'}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {hasActivities && (
                    <Badge variant="secondary" className="text-xs">
                      {totalActivities} activities
                    </Badge>
                  )}
                  {isExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                </div>
              </div>
              
              <div className="space-y-1 mt-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm">{stop.hotel_name}</span>
                  {stop.hotel_url && (
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      className="h-auto p-1"
                      onClick={(e) => {
                        e.stopPropagation();
                        window.open(stop.hotel_url, '_blank');
                      }}
                    >
                      <ExternalLink className="w-3 h-3" />
                    </Button>
                  )}
                </div>
                
                {stop.nightly_rate && stop.nights && (
                  <p className="text-sm text-muted-foreground">
                    €{stop.nightly_rate}/night • Total: €{(stop.nightly_rate * stop.nights).toFixed(2)}
                  </p>
                )}
              </div>

              {stop.notes && (
                <p className="text-sm text-muted-foreground bg-muted/50 p-2 rounded mt-2">
                  {stop.notes}
                </p>
              )}
            </div>
          </CollapsibleTrigger>

          {/* Edit/Delete buttons */}
          <div className="flex items-center gap-1 mt-0.5">
            <Button
              variant="ghost"
              size="sm"
              className="h-auto p-1"
              onClick={(e) => {
                e.stopPropagation();
                onEditStop(stop);
              }}
              aria-label="Edit stop"
            >
              <Edit className="w-3 h-3" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="h-auto p-1 text-destructive hover:text-destructive"
              onClick={(e) => {
                e.stopPropagation();
                onDeleteStop(stop);
              }}
              aria-label="Delete stop"
            >
              <Trash2 className="w-3 h-3" />
            </Button>
          </div>
        </div>

        <div className="ml-12 space-y-3">
          {/* Primary Add Activity CTA - Always visible when stop is selected */}
          <Button
            onClick={onAddActivity}
            className="w-full flex items-center justify-center gap-2 h-10"
          >
            <Plus className="w-4 h-4" />
            {totalActivities === 0 ? 'Add first activity' : 'Add activity'}
          </Button>

          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <Button
              variant="outline"
              size="sm"
              onClick={(e) => {
                e.stopPropagation();
                openInMaps(stop.latitude, stop.longitude, stop.city_or_area);
              }}
            >
              <MapPin className="w-3 h-3 mr-1" />
              Open in Maps
            </Button>
            
            {stop.est_drive_minutes_to_next && (
              <span>
                Next: {formatDriveTime(stop.est_drive_minutes_to_next)} drive
              </span>
            )}
          </div>
        </div>

        <CollapsibleContent className="space-y-4 ml-12">
          {/* Activity management - only show Clear button if there are activities */}
          {hasActivities && (
            <div className="flex justify-end">
              <Button
                variant="outline"
                size="sm"
                onClick={onClearAllActivitiesInStop}
                className="flex items-center gap-1 text-destructive hover:text-destructive"
                disabled={totalActivities === 0}
              >
                <X className="w-3 h-3" />
                Clear All Activities
              </Button>
            </div>
          )}

          {hasActivities ? (
            <>
              {/* Day Route Profile Toggle */}
              <div className="flex items-center justify-between bg-muted/30 p-3 rounded">
                <span className="text-sm font-medium">Day Route Profile:</span>
                <div className="flex items-center gap-2">
                  <Button
                    variant={dayRouteProfile === 'walk' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => onDayRouteProfileChange('walk')}
                  >
                    Walk
                  </Button>
                  <Button
                    variant={dayRouteProfile === 'drive' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => onDayRouteProfileChange('drive')}
                  >
                    Drive
                  </Button>
                </div>
              </div>

              {/* Activities by Date */}
              {stop.activitiesByDate.map(dayActivities => (
                <MemoizedDayActivitiesCard
                  key={dayActivities.date}
                  stopId={stop.stop_id}
                  dayActivities={dayActivities}
                  routeEnabled={dayRouteEnabled[`${stop.stop_id}-${dayActivities.date}`] || false}
                  onToggleRoute={onToggleDayRoute}
                  onActivityClick={onActivityClick}
                  onEditActivity={onEditActivity}
                  onDeleteActivity={onDeleteActivity}
                  highlightedActivityId={highlightedActivityId}
                />
              ))}
            </>
          ) : (
            <div className="text-center py-4 text-muted-foreground">
              <Calendar className="w-8 h-8 mx-auto mb-2 opacity-50" />
              <p className="text-sm">No activities planned for this stop yet</p>
              <p className="text-xs text-muted-foreground mt-1">Use the button above to add your first activity</p>
            </div>
          )}
        </CollapsibleContent>
      </div>
    </Collapsible>
  );
}

interface DayActivitiesCardProps {
  stopId: string;
  dayActivities: { date: string; activities: Activity[] };
  routeEnabled: boolean;
  onToggleRoute: (stopId: string, date: string) => void;
  onActivityClick: (activity: Activity) => void;
  onEditActivity: (activity: Activity) => void;
  onDeleteActivity: (activity: Activity) => void;
  highlightedActivityId: string | null | undefined;
}

function DayActivitiesCard({
  stopId,
  dayActivities,
  routeEnabled,
  onToggleRoute,
  onActivityClick,
  onEditActivity,
  onDeleteActivity,
  highlightedActivityId
}: DayActivitiesCardProps) {
  const { date, activities } = dayActivities;
  // Parse date without timezone conversion by explicitly creating in local timezone
  const dateObj = new Date(date + 'T00:00:00');
  const dateDisplay = dateObj.toLocaleDateString('en-US', { 
    weekday: 'short', 
    month: 'short', 
    day: 'numeric' 
  });

  const hasRoutableActivities = activities.filter(a => a.latitude && a.longitude).length >= 2;

  return (
    <div className="space-y-3 border border-border rounded-lg p-4">
      <div className="flex items-center justify-between">
        <h5 className="font-medium">{dateDisplay}</h5>
        {hasRoutableActivities && (
          <div className="flex items-center gap-2">
            <label className="text-sm">Show day route</label>
            <Switch
              checked={routeEnabled}
              onCheckedChange={() => onToggleRoute(stopId, date)}
            />
          </div>
        )}
      </div>

      {activities.length > 0 ? (
        <div className="space-y-3">
          {activities.map(activity => (
            <MemoizedActivityCard
              key={activity.activity_id}
              activity={activity}
              isHighlighted={highlightedActivityId === activity.activity_id}
              onClick={() => onActivityClick(activity)}
              onEdit={() => onEditActivity(activity)}
              onDelete={() => onDeleteActivity(activity)}
            />
          ))}
        </div>
      ) : (
        <p className="text-sm text-muted-foreground italic">No activities planned</p>
      )}
    </div>
  );
}

interface ActivityCardProps {
  activity: Activity;
  isHighlighted: boolean;
  onClick: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

function ActivityCard({ activity, isHighlighted, onClick, onEdit, onDelete }: ActivityCardProps) {
  const Icon = getActivityIcon(activity.type);
  const timeRange = formatTimeRange(activity.start_time, activity.end_time);

  return (
    <div 
      className={`flex items-start gap-3 hover:bg-muted/30 -mx-2 px-2 py-2 rounded group ${
        isHighlighted ? 'bg-accent/50 border border-primary/30' : ''
      }`}
      data-activity-id={activity.activity_id}
    >
      <div 
        className="flex-1 cursor-pointer"
        onClick={onClick}
      >
        <div className="flex items-start gap-3">
          <div className="shrink-0 w-6 h-6 flex items-center justify-center">
            <Icon className="w-4 h-4 text-muted-foreground" />
          </div>
          
          <div className="flex-1 space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <Badge variant={getActivityBadgeVariant(activity.type)} className="text-xs">
                {activity.type}
              </Badge>
              {timeRange && (
                <span className="text-xs text-muted-foreground">{timeRange}</span>
              )}
            </div>
            
            <h6 className="font-medium text-sm">{activity.title}</h6>
            
            {activity.address && (
              <p className="text-xs text-muted-foreground">{activity.address}</p>
            )}
            
            {activity.notes && (
              <p className="text-xs text-muted-foreground italic">{activity.notes}</p>
            )}
            
            <div className="flex items-center gap-2">
              {activity.website_url && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-auto p-0 text-xs"
                  onClick={(e) => {
                    e.stopPropagation();
                    window.open(activity.website_url, '_blank');
                  }}
                >
                  <ExternalLink className="w-3 h-3 mr-1" />
                  Website
                </Button>
              )}
              
              {activity.reservation_url && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-auto p-0 text-xs text-primary"
                  onClick={(e) => {
                    e.stopPropagation();
                    window.open(activity.reservation_url, '_blank');
                  }}
                >
                  Reserve
                </Button>
              )}
              
              {activity.cost_estimate && (
                <span className="text-xs text-muted-foreground">
                  €{activity.cost_estimate}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Edit/Delete buttons - shown on hover */}
      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
        <Button
          variant="ghost"
          size="sm"
          className="h-auto p-1"
          onClick={(e) => {
            e.stopPropagation();
            onEdit();
          }}
          aria-label="Edit activity"
        >
          <Edit className="w-3 h-3" />
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="h-auto p-1 text-destructive hover:text-destructive"
          onClick={(e) => {
            e.stopPropagation();
            onDelete();
          }}
          aria-label="Delete activity"
        >
          <Trash2 className="w-3 h-3" />
        </Button>
      </div>
    </div>
  );
}

function formatDateRange(startDate: string, endDate: string): string {
  // Parse dates without timezone conversion by explicitly creating in local timezone
  const start = new Date(startDate + 'T00:00:00');
  const end = new Date(endDate + 'T00:00:00');
  
  const options: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric' };
  
  if (start.getFullYear() !== end.getFullYear()) {
    return `${start.toLocaleDateString('en-US', { ...options, year: 'numeric' })} – ${end.toLocaleDateString('en-US', { ...options, year: 'numeric' })}`;
  } else if (start.getMonth() !== end.getMonth()) {
    return `${start.toLocaleDateString('en-US', options)} – ${end.toLocaleDateString('en-US', options)}`;
  } else {
    return `${start.toLocaleDateString('en-US', { month: 'short' })} ${start.getDate()}–${end.getDate()}`;
  }
}

function formatDriveTime(minutes: number): string {
  if (minutes === 0) return '0m';
  
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  
  if (hours === 0) {
    return `${remainingMinutes}m`;
  } else if (remainingMinutes === 0) {
    return `${hours}h`;
  } else {
    return `${hours}h ${remainingMinutes}m`;
  }
}

function openInMaps(lat: number, lng: number, name: string) {
  const query = encodeURIComponent(name);
  const url = `https://www.google.com/maps/search/?api=1&query=${lat},${lng}&query=${query}`;
  window.open(url, '_blank');
}