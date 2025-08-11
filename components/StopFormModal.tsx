import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from './ui/dialog';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Textarea } from './ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Alert, AlertDescription } from './ui/alert';
import { Separator } from './ui/separator';
import { AlertCircle, MapPin, Search } from 'lucide-react';
import { TripStop, StopFormData, TravelMode, TripOption } from '../types/trip';
import { parseLocalDate, formatLocalDateToString } from '../utils/dataUtils';
import AddressSearchInput from './AddressSearchInput';

interface StopFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (stopData: TripStop) => void;
  existingStop?: TripStop | null;
  options: TripOption[];
  selectedOptionId: string | null;
}

const TRAVEL_MODES: TravelMode[] = ['drive', 'train', 'ferry', 'other'];

export function StopFormModal({
  isOpen,
  onClose,
  onSave,
  existingStop,
  options,
  selectedOptionId
}: StopFormModalProps) {
  const [formData, setFormData] = useState<StopFormData>({
    option_id: selectedOptionId || '',
    stop_id: '',
    city_or_area: '',
    start_date: '',
    end_date: '',
    latitude: '',
    longitude: '',
    hotel_name: '',
    hotel_url: '',
    notes: '',
    travel_mode: 'drive'
  });

  // Address search state
  const [addressQuery, setAddressQuery] = useState('');

  const [errors, setErrors] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Reset form when modal opens/closes or existing stop changes
  useEffect(() => {
    if (isOpen) {
      if (existingStop) {
        const stopFormData: StopFormData = {
          option_id: existingStop.option_id,
          stop_id: existingStop.stop_id,
          city_or_area: existingStop.city_or_area,
          start_date: existingStop.start_date,
          end_date: existingStop.end_date,
          latitude: existingStop.latitude.toString(),
          longitude: existingStop.longitude.toString(),
          hotel_name: existingStop.hotel_name || '',
          hotel_url: existingStop.hotel_url || '',
          notes: existingStop.notes || '',
          travel_mode: (existingStop.travel_mode as TravelMode) || 'drive'
        };
        setFormData(stopFormData);
        
        // Set initial address query to city name for existing stops
        setAddressQuery(existingStop.city_or_area);
      } else {
        // Generate suggested stop_id for new stops
        const selectedOption = options.find(opt => opt.id === (selectedOptionId || formData.option_id));
        const nextIndex = selectedOption ? selectedOption.stops.length + 1 : 1;
        const suggestedStopId = `stop-${nextIndex}`;
        
        setFormData({
          option_id: selectedOptionId || '',
          stop_id: suggestedStopId,
          city_or_area: '',
          start_date: '',
          end_date: '',
          latitude: '',
          longitude: '',
          hotel_name: '',
          hotel_url: '',
          notes: '',
          travel_mode: 'drive'
        });
        
        setAddressQuery('');
      }
      setErrors([]);
    }
  }, [isOpen, existingStop, selectedOptionId, options]);

  const validateForm = (): string[] => {
    const validationErrors: string[] = [];

    // Required fields
    if (!formData.option_id) validationErrors.push('Option ID is required');
    if (!formData.stop_id) validationErrors.push('Stop ID is required');
    if (!formData.city_or_area) validationErrors.push('City/Area is required');
    if (!formData.start_date) validationErrors.push('Start date is required');
    if (!formData.end_date) validationErrors.push('End date is required');
    if (!formData.latitude) validationErrors.push('Latitude is required');
    if (!formData.longitude) validationErrors.push('Longitude is required');

    // Date validation with timezone-safe parsing
    if (formData.start_date && formData.end_date) {
      const startDate = parseLocalDate(formData.start_date);
      const endDate = parseLocalDate(formData.end_date);
      if (startDate > endDate) {
        validationErrors.push('End date must be after start date');
      }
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
    if (formData.hotel_url && formData.hotel_url.trim()) {
      try {
        new URL(formData.hotel_url);
      } catch {
        validationErrors.push('Hotel URL must be a valid URL');
      }
    }

    // Stop ID uniqueness (only for new stops or if changing stop_id)
    if (!existingStop || existingStop.stop_id !== formData.stop_id) {
      const selectedOption = options.find(opt => opt.id === formData.option_id);
      const isStopIdTaken = selectedOption?.stops.some(stop => stop.stop_id === formData.stop_id);
      if (isStopIdTaken) {
        validationErrors.push('Stop ID must be unique within the option');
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
      const stopData: TripStop = {
        option_id: formData.option_id,
        stop_id: formData.stop_id,
        order_index: existingStop?.order_index || 0, // Will be set properly in the parent component
        city_or_area: formData.city_or_area,
        start_date: formData.start_date,
        end_date: formData.end_date,
        latitude: parseFloat(formData.latitude),
        longitude: parseFloat(formData.longitude),
        hotel_name: formData.hotel_name || undefined,
        hotel_url: formData.hotel_url || undefined,
        notes: formData.notes || undefined,
        travel_mode: formData.travel_mode,
        nights: calculateNights(formData.start_date, formData.end_date)
      };

      onSave(stopData);
      onClose();
    } catch (error) {
      setErrors(['Failed to save stop. Please check your data and try again.']);
    } finally {
      setIsSubmitting(false);
    }
  };

  const calculateNights = (startDate: string, endDate: string): number => {
    // Use timezone-safe date parsing
    const start = parseLocalDate(startDate);
    const end = parseLocalDate(endDate);
    const diffTime = end.getTime() - start.getTime();
    return Math.max(0, Math.ceil(diffTime / (1000 * 60 * 60 * 24)));
  };

  const updateField = (field: keyof StopFormData, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (errors.length > 0) {
      setErrors([]); // Clear errors when user starts typing
    }
  };

  const handleAddressPick = (result: { lat: number; lon: number; label: string }) => {
    // Auto-fill coordinates
    updateField('latitude', result.lat.toString());
    updateField('longitude', result.lon.toString());
    
    // Auto-populate city/area field with the first part of the address
    const parts = result.label.split(',');
    const cityName = parts[0]?.trim() || result.label;
    updateField('city_or_area', cityName);
    
    // Clear errors as we now have valid coordinates and city
    if (errors.length > 0) {
      setErrors([]);
    }
  };

  const extractCityFromCoordinates = async (lat: string, lng: string) => {
    // If user enters coordinates manually, try to reverse geocode to get city name
    if (!lat || !lng || !parseFloat(lat) || !parseFloat(lng)) return;
    
    try {
      const response = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`, {
        headers: { 
          'User-Agent': 'Trip Option Mapper (Educational/Personal Use)'
        }
      });
      
      if (response.ok) {
        const data = await response.json();
        if (data && data.display_name && !formData.city_or_area) {
          const parts = data.display_name.split(',');
          const cityName = parts[0]?.trim();
          if (cityName) {
            updateField('city_or_area', cityName);
            setAddressQuery(data.display_name);
          }
        }
      }
    } catch (error) {
      // Silently handle reverse geocoding failures
      console.warn('Reverse geocoding failed:', error);
    }
  };

  const handleCoordinateChange = (field: 'latitude' | 'longitude', value: string) => {
    updateField(field, value);
    
    // Debounce reverse geocoding when both coordinates are available
    if (field === 'latitude' && formData.longitude && value) {
      setTimeout(() => extractCityFromCoordinates(value, formData.longitude), 500);
    } else if (field === 'longitude' && formData.latitude && value) {
      setTimeout(() => extractCityFromCoordinates(formData.latitude, value), 500);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {existingStop ? 'Edit Stop' : 'Add New Stop'}
          </DialogTitle>
          <DialogDescription>
            {existingStop 
              ? 'Modify the details of this stop in your itinerary.'
              : 'Add a new destination to your itinerary. Search for a location to automatically fill coordinates and city details.'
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

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="option_id">Option ID *</Label>
              <Select
                value={formData.option_id}
                onValueChange={(value) => updateField('option_id', value)}
                disabled={!!existingStop} // Can't change option for existing stops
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
              <Label htmlFor="stop_id">Stop ID *</Label>
              <Input
                id="stop_id"
                value={formData.stop_id}
                onChange={(e) => updateField('stop_id', e.target.value)}
                placeholder="e.g., milan-1"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="start_date">Start Date *</Label>
              <Input
                id="start_date"
                type="date"
                value={formData.start_date}
                onChange={(e) => updateField('start_date', e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="end_date">End Date *</Label>
              <Input
                id="end_date"
                type="date"
                value={formData.end_date}
                onChange={(e) => updateField('end_date', e.target.value)}
              />
            </div>
          </div>

          <Separator />

          {/* Location Section - Redesigned for better UX */}
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Search className="w-4 h-4 text-muted-foreground" />
              <Label className="text-base font-medium">Location Search</Label>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="address_search">Find Your Destination *</Label>
              <AddressSearchInput
                value={addressQuery}
                onChange={setAddressQuery}
                onPick={handleAddressPick}
                placeholder="Search for a city or place (e.g., Milan, Sirmione, Ortisei)..."
                className="text-base"
              />
              <p className="text-xs text-muted-foreground">
                Start by searching for your destination. The city name and coordinates will be filled automatically.
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="city_or_area">City/Area *</Label>
              <Input
                id="city_or_area"
                value={formData.city_or_area}
                onChange={(e) => updateField('city_or_area', e.target.value)}
                placeholder="e.g., Milan"
              />
              <p className="text-xs text-muted-foreground">
                This will be automatically filled when you select a location above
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
                    onChange={(e) => handleCoordinateChange('latitude', e.target.value)}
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
                    onChange={(e) => handleCoordinateChange('longitude', e.target.value)}
                    placeholder="e.g., 9.1859"
                  />
                </div>
              </div>
              <p className="text-xs text-muted-foreground">
                These coordinates are automatically filled from your location search, but you can adjust them if needed
              </p>
            </div>
          </div>

          <Separator />

          <div className="space-y-2">
            <Label htmlFor="hotel_name">Hotel Name</Label>
            <Input
              id="hotel_name"
              value={formData.hotel_name}
              onChange={(e) => updateField('hotel_name', e.target.value)}
              placeholder="e.g., Grand Hotel Terme"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="hotel_url">Hotel URL</Label>
            <Input
              id="hotel_url"
              type="url"
              value={formData.hotel_url}
              onChange={(e) => updateField('hotel_url', e.target.value)}
              placeholder="https://www.example.com"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="travel_mode">Travel Mode</Label>
            <Select
              value={formData.travel_mode}
              onValueChange={(value) => updateField('travel_mode', value)}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {TRAVEL_MODES.map(mode => (
                  <SelectItem key={mode} value={mode}>
                    {mode.charAt(0).toUpperCase() + mode.slice(1)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="notes">Notes</Label>
            <Textarea
              id="notes"
              value={formData.notes}
              onChange={(e) => updateField('notes', e.target.value)}
              placeholder="Additional notes about this stop..."
              rows={3}
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'Saving...' : (existingStop ? 'Update Stop' : 'Add Stop')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}