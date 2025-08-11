import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from './ui/dialog';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Textarea } from './ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Alert, AlertDescription } from './ui/alert';
import { Separator } from './ui/separator';
import { AlertTriangle, AlertCircle, MapPin, Search } from 'lucide-react';
import { Activity, ActivityFormData, ActivityType, TripOption, StopWithActivities } from '../types/trip';
import { parseLocalDate } from '../utils/dataUtils';
import AddressSearchInput from './AddressSearchInput';

interface ActivityFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (activityData: Activity) => void;
  existingActivity?: Activity | null;
  options: TripOption[];
  selectedOptionId: string | null;
  preselectedStopId?: string | null;
}

const ACTIVITY_TYPES: ActivityType[] = [
  'restaurant', 
  'walk', 
  'attraction', 
  'cafe', 
  'bar', 
  'shopping', 
  'museum',
  'tour',
  'transport',
  'hotel_checkin',
  'hotel_checkout',
  'spa',
  'entertainment',
  'sports',
  'nature',
  'cultural',
  'market',
  'beach',
  'other'
];

export function ActivityFormModal({
  isOpen,
  onClose,
  onSave,
  existingActivity,
  options,
  selectedOptionId,
  preselectedStopId
}: ActivityFormModalProps) {
  const [formData, setFormData] = useState<ActivityFormData>({
    option_id: selectedOptionId || '',
    stop_id: preselectedStopId || '',
    activity_id: '',
    date: '',
    title: '',
    type: 'restaurant',
    latitude: '',
    longitude: '',
    start_time: '',
    end_time: '',
    website_url: '',
    reservation_url: '',
    address: '',
    notes: '',
    cost_estimate: ''
  });

  // Address search state
  const [addressQuery, setAddressQuery] = useState('');

  const [errors, setErrors] = useState<string[]>([]);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Get available stops for the selected option
  const selectedOption = options.find(opt => opt.id === formData.option_id);
  const availableStops = selectedOption?.stops || [];
  const selectedStop = availableStops.find(stop => stop.stop_id === formData.stop_id);

  // Reset form when modal opens/closes or existing activity changes
  useEffect(() => {
    if (isOpen) {
      if (existingActivity) {
        const activityFormData: ActivityFormData = {
          option_id: existingActivity.option_id,
          stop_id: existingActivity.stop_id,
          activity_id: existingActivity.activity_id,
          date: existingActivity.date,
          title: existingActivity.title,
          type: existingActivity.type,
          latitude: existingActivity.latitude.toString(),
          longitude: existingActivity.longitude.toString(),
          start_time: existingActivity.start_time || '',
          end_time: existingActivity.end_time || '',
          website_url: existingActivity.website_url || '',
          reservation_url: existingActivity.reservation_url || '',
          address: existingActivity.address || '',
          notes: existingActivity.notes || '',
          cost_estimate: existingActivity.cost_estimate?.toString() || ''
        };
        setFormData(activityFormData);
        
        // Set initial address query for existing activities
        setAddressQuery(existingActivity.address || existingActivity.title);
      } else {
        // Generate suggested activity_id for new activities
        const suggestedActivityId = generateActivityId(selectedOptionId || '', preselectedStopId || '');
        
        setFormData({
          option_id: selectedOptionId || '',
          stop_id: preselectedStopId || '',
          activity_id: suggestedActivityId,
          date: '',
          title: '',
          type: 'restaurant',
          latitude: '',
          longitude: '',
          start_time: '',
          end_time: '',
          website_url: '',
          reservation_url: '',
          address: '',
          notes: '',
          cost_estimate: ''
        });
        
        setAddressQuery('');
      }
      setErrors([]);
      setWarnings([]);
    }
  }, [isOpen, existingActivity, selectedOptionId, preselectedStopId]);

  // Update warnings when date or stop changes
  useEffect(() => {
    const newWarnings: string[] = [];
    
    if (formData.date && selectedStop) {
      const activityDate = parseLocalDate(formData.date);
      const startDate = parseLocalDate(selectedStop.start_date);
      const endDate = parseLocalDate(selectedStop.end_date);
      
      if (activityDate < startDate || activityDate > endDate) {
        newWarnings.push(
          `Activity date ${formData.date} is outside stop date range (${selectedStop.start_date} to ${selectedStop.end_date})`
        );
      }
    }
    
    setWarnings(newWarnings);
  }, [formData.date, selectedStop]);

  const generateActivityId = (optionId: string, stopId: string): string => {
    if (!optionId || !stopId) return '';
    
    const option = options.find(opt => opt.id === optionId);
    const stop = option?.stops.find(s => s.stop_id === stopId);
    
    if (!stop) return '';
    
    const existingActivityCount = stop.activitiesByDate.reduce(
      (count, day) => count + day.activities.length, 
      0
    );
    
    return `${stopId}-act-${existingActivityCount + 1}`;
  };

  const validateForm = (): string[] => {
    const validationErrors: string[] = [];

    // Required fields
    if (!formData.option_id) validationErrors.push('Option ID is required');
    if (!formData.stop_id) validationErrors.push('Stop ID is required');
    if (!formData.activity_id) validationErrors.push('Activity ID is required');
    if (!formData.date) validationErrors.push('Date is required');
    if (!formData.title) validationErrors.push('Title is required');
    if (!formData.type) validationErrors.push('Activity type is required');
    if (!formData.latitude) validationErrors.push('Latitude is required');
    if (!formData.longitude) validationErrors.push('Longitude is required');

    // Date validation
    if (formData.date && !formData.date.match(/^\d{4}-\d{2}-\d{2}$/)) {
      validationErrors.push('Date must be in YYYY-MM-DD format');
    }

    // Time validation
    if (formData.start_time && !formData.start_time.match(/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/)) {
      validationErrors.push('Start time must be in HH:MM format');
    }
    if (formData.end_time && !formData.end_time.match(/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/)) {
      validationErrors.push('End time must be in HH:MM format');
    }
    if (formData.start_time && formData.end_time && formData.start_time >= formData.end_time) {
      validationErrors.push('End time must be after start time');
    }

    // Coordinate validation
    const lat = parseFloat(formData.latitude);
    const lng = parseFloat(formData.longitude);
    if (formData.latitude && (isNaN(lat) || lat < -90 || lat > 90)) {
      validationErrors.push('Latitude must be between -90 and 90');
    }
    if (formData.longitude && (isNaN(lng) || lng < -180 || lng > 180)) {
      validationErrors.push('Longitude must be between -180 and 180');
    }

    // URL validation
    if (formData.website_url && formData.website_url.trim()) {
      try {
        new URL(formData.website_url);
      } catch {
        validationErrors.push('Website URL must be a valid URL');
      }
    }
    if (formData.reservation_url && formData.reservation_url.trim()) {
      try {
        new URL(formData.reservation_url);
      } catch {
        validationErrors.push('Reservation URL must be a valid URL');
      }
    }

    // Cost validation
    if (formData.cost_estimate && formData.cost_estimate.trim()) {
      const cost = parseFloat(formData.cost_estimate);
      if (isNaN(cost) || cost < 0) {
        validationErrors.push('Cost estimate must be a positive number');
      }
    }

    // Activity ID uniqueness (only for new activities or if changing activity_id)
    if (!existingActivity || existingActivity.activity_id !== formData.activity_id) {
      const stop = availableStops.find(s => s.stop_id === formData.stop_id);
      const isActivityIdTaken = stop?.activitiesByDate.some(day => 
        day.activities.some(activity => activity.activity_id === formData.activity_id)
      );
      if (isActivityIdTaken) {
        validationErrors.push('Activity ID must be unique within the stop');
      }
    }

    return validationErrors;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    const validationErrors = validateForm();
    if (validationErrors.length > 0) {
      setErrors(validationErrors);
      setIsSubmitting(false);
      return;
    }

    try {
      const activityData: Activity = {
        option_id: formData.option_id,
        stop_id: formData.stop_id,
        activity_id: formData.activity_id,
        date: formData.date,
        title: formData.title,
        type: formData.type,
        latitude: parseFloat(formData.latitude),
        longitude: parseFloat(formData.longitude),
        start_time: formData.start_time || undefined,
        end_time: formData.end_time || undefined,
        website_url: formData.website_url || undefined,
        reservation_url: formData.reservation_url || undefined,
        address: formData.address || undefined,
        notes: formData.notes || undefined,
        cost_estimate: formData.cost_estimate ? parseFloat(formData.cost_estimate) : undefined
      };

      onSave(activityData);
      onClose();
    } catch (error) {
      setErrors(['Failed to save activity. Please check your data and try again.']);
    } finally {
      setIsSubmitting(false);
    }
  };

  const updateField = (field: keyof ActivityFormData, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (errors.length > 0) {
      setErrors([]); // Clear errors when user starts typing
    }
  };

  const handleOptionChange = (optionId: string) => {
    updateField('option_id', optionId);
    updateField('stop_id', ''); // Reset stop when option changes
    updateField('activity_id', ''); // Reset activity ID
  };

  const handleStopChange = (stopId: string) => {
    updateField('stop_id', stopId);
    const newActivityId = generateActivityId(formData.option_id, stopId);
    updateField('activity_id', newActivityId);
  };

  const handleAddressPick = (result: { lat: number; lon: number; label: string }) => {
    // Auto-fill coordinates
    updateField('latitude', result.lat.toString());
    updateField('longitude', result.lon.toString());
    
    // Auto-fill address field
    updateField('address', result.label);
    
    // If title is empty, extract a business name from the result
    if (!formData.title) {
      const parts = result.label.split(',');
      const placeName = parts[0]?.trim();
      if (placeName && placeName !== result.label) {
        updateField('title', placeName);
      }
    }
    
    // Clear errors as we now have valid coordinates
    if (errors.length > 0) {
      setErrors([]);
    }
  };

  const getActivityTypeLabel = (type: ActivityType): string => {
    const labels: Record<ActivityType, string> = {
      restaurant: 'Restaurant/Dining',
      walk: 'Walk/Hike',
      attraction: 'Attraction/Sightseeing',
      cafe: 'Café',
      bar: 'Bar/Nightlife',
      shopping: 'Shopping',
      museum: 'Museum/Gallery',
      tour: 'Guided Tour',
      transport: 'Transportation',
      hotel_checkin: 'Hotel Check-in',
      hotel_checkout: 'Hotel Check-out',
      spa: 'Spa/Wellness',
      entertainment: 'Entertainment/Show',
      sports: 'Sports/Activities',
      nature: 'Nature/Parks',
      cultural: 'Cultural Site',
      market: 'Market/Local Shop',
      beach: 'Beach/Waterfront',
      other: 'Other'
    };
    return labels[type] || type;
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {existingActivity ? 'Edit Activity' : 'Add New Activity'}
          </DialogTitle>
          <DialogDescription>
            {existingActivity 
              ? 'Modify the details of this activity.'
              : 'Create a new activity for your itinerary. Search for a location to automatically fill coordinates and address.'
            }
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {errors.length > 0 && (
            <Alert variant="destructive">
              <AlertCircle className="w-4 h-4" />
              <AlertDescription>
                <ul className="list-disc list-inside space-y-1">
                  {errors.map((error, index) => (
                    <li key={index} className="text-sm">{error}</li>
                  ))}
                </ul>
              </AlertDescription>
            </Alert>
          )}

          {warnings.length > 0 && (
            <Alert>
              <AlertTriangle className="w-4 h-4" />
              <AlertDescription>
                <ul className="list-disc list-inside space-y-1">
                  {warnings.map((warning, index) => (
                    <li key={index} className="text-sm">{warning}</li>
                  ))}
                </ul>
              </AlertDescription>
            </Alert>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="option_id">Option ID *</Label>
              <Select
                value={formData.option_id}
                onValueChange={handleOptionChange}
                disabled={!!existingActivity}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select option" />
                </SelectTrigger>
                <SelectContent>
                  {options.map(option => (
                    <SelectItem key={option.id} value={option.id}>
                      {option.id}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="stop_id">Stop *</Label>
              <Select
                value={formData.stop_id}
                onValueChange={handleStopChange}
                disabled={!formData.option_id}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select stop" />
                </SelectTrigger>
                <SelectContent>
                  {availableStops.map(stop => (
                    <SelectItem key={stop.stop_id} value={stop.stop_id}>
                      {stop.city_or_area} ({stop.stop_id})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="activity_id">Activity ID *</Label>
            <Input
              id="activity_id"
              value={formData.activity_id}
              onChange={(e) => updateField('activity_id', e.target.value)}
              placeholder="e.g., milan-1-restaurant-1"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="date">Date *</Label>
              <Input
                id="date"
                type="date"
                value={formData.date}
                onChange={(e) => updateField('date', e.target.value)}
              />
              {selectedStop && (
                <p className="text-xs text-muted-foreground">
                  Stop dates: {selectedStop.start_date} to {selectedStop.end_date}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="type">Activity Type *</Label>
              <Select
                value={formData.type}
                onValueChange={(value) => updateField('type', value)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {ACTIVITY_TYPES.map(type => (
                    <SelectItem key={type} value={type}>
                      {getActivityTypeLabel(type)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <Separator />

          {/* Location Section - Redesigned for better UX */}
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Search className="w-4 h-4 text-muted-foreground" />
              <Label className="text-base font-medium">Find Activity Location</Label>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="address_search">Search for Restaurant, Attraction, or Place *</Label>
              <AddressSearchInput
                value={addressQuery}
                onChange={setAddressQuery}
                onPick={handleAddressPick}
                placeholder="Search for a specific restaurant, attraction, or place..."
                className="text-base"
              />
              <p className="text-xs text-muted-foreground">
                Search for the specific place where this activity will happen. The location details will be filled automatically.
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="title">Activity Title *</Label>
              <Input
                id="title"
                value={formData.title}
                onChange={(e) => updateField('title', e.target.value)}
                placeholder="e.g., Lunch at La Speranzina, Visit Colosseum"
              />
              <p className="text-xs text-muted-foreground">
                This will be suggested when you search for a location above
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="address">Address</Label>
              <Input
                id="address"
                value={formData.address}
                onChange={(e) => updateField('address', e.target.value)}
                placeholder="e.g., Via Punta Staffalo, 11, Sirmione"
              />
              <p className="text-xs text-muted-foreground">
                Automatically filled from location search
              </p>
            </div>

            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-muted-foreground" />
                <Label className="text-sm font-medium text-muted-foreground">Coordinates</Label>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="latitude">Latitude *</Label>
                  <Input
                    id="latitude"
                    type="number"
                    step="any"
                    value={formData.latitude}
                    onChange={(e) => updateField('latitude', e.target.value)}
                    placeholder="e.g., 45.4654"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="longitude">Longitude *</Label>
                  <Input
                    id="longitude"
                    type="number"
                    step="any"
                    value={formData.longitude}
                    onChange={(e) => updateField('longitude', e.target.value)}
                    placeholder="e.g., 9.1859"
                  />
                </div>
              </div>
              <p className="text-xs text-muted-foreground">
                Automatically filled from location search, but you can adjust if needed
              </p>
            </div>
          </div>

          <Separator />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="start_time">Start Time</Label>
              <Input
                id="start_time"
                type="time"
                value={formData.start_time}
                onChange={(e) => updateField('start_time', e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="end_time">End Time</Label>
              <Input
                id="end_time"
                type="time"
                value={formData.end_time}
                onChange={(e) => updateField('end_time', e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="website_url">Website URL</Label>
              <Input
                id="website_url"
                type="url"
                value={formData.website_url}
                onChange={(e) => updateField('website_url', e.target.value)}
                placeholder="https://www.example.com"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="reservation_url">Reservation URL</Label>
              <Input
                id="reservation_url"
                type="url"
                value={formData.reservation_url}
                onChange={(e) => updateField('reservation_url', e.target.value)}
                placeholder="https://www.opentable.com/..."
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="cost_estimate">Cost Estimate (€)</Label>
            <Input
              id="cost_estimate"
              type="number"
              step="0.01"
              min="0"
              value={formData.cost_estimate}
              onChange={(e) => updateField('cost_estimate', e.target.value)}
              placeholder="e.g., 45.00"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="notes">Notes</Label>
            <Textarea
              id="notes"
              value={formData.notes}
              onChange={(e) => updateField('notes', e.target.value)}
              placeholder="Additional notes about this activity..."
              rows={3}
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'Saving...' : (existingActivity ? 'Update Activity' : 'Add Activity')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}