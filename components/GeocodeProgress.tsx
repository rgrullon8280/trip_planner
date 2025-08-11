import { Progress } from './ui/progress';
import { MapPin, Loader2 } from 'lucide-react';
import { GeocodeProgress as GeocodeProgressType } from '../types/trip';

interface GeocodeProgressProps {
  progress: GeocodeProgressType;
}

export function GeocodeProgress({ progress }: GeocodeProgressProps) {
  const percentage = (progress.current / progress.total) * 100;

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3">
        <Loader2 className="w-4 h-4 animate-spin text-primary" />
        <div className="flex-1">
          <p className="text-sm font-medium">
            Geocoding addresses... {progress.current} of {progress.total}
          </p>
          <p className="text-xs text-muted-foreground truncate">
            <MapPin className="w-3 h-3 inline mr-1" />
            {progress.currentAddress}
          </p>
        </div>
      </div>
      <Progress value={percentage} className="w-full" />
    </div>
  );
}