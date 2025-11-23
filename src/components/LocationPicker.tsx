'use client';

import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';

interface Props {
  value: {
    name?: string;
    latitude?: number;
    longitude?: number;
    radiusMeters?: number;
  };
  onChange: (value: Props['value']) => void;
}

export function LocationPicker({ value, onChange }: Props) {
  const set = (patch: Partial<Props['value']>) =>
    onChange({ ...value, ...patch });

  const useCurrent = () => {
    if (!navigator.geolocation) {
      alert('Geolocation is not available in this browser.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        set({
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
        });
      },
      (err) => alert(err.message),
      { enableHighAccuracy: true },
    );
  };

  return (
    <div className="space-y-2 text-xs">
      <Label htmlFor="location_name">Location</Label>
      <Input
        id="location_name"
        placeholder="Office, Home, etc."
        value={value.name ?? ''}
        onChange={(e) => set({ name: e.target.value })}
      />
      <div className="mt-2 flex gap-2">
        <Input
          className="flex-1"
          placeholder="Latitude"
          value={value.latitude ?? ''}
          onChange={(e) =>
            set({ latitude: e.target.value ? parseFloat(e.target.value) : undefined })
          }
        />
        <Input
          className="flex-1"
          placeholder="Longitude"
          value={value.longitude ?? ''}
          onChange={(e) =>
            set({ longitude: e.target.value ? parseFloat(e.target.value) : undefined })
          }
        />
      </div>
      <div className="mt-2 flex items-center gap-2">
        <Input
          className="w-24"
          type="number"
          placeholder="Radius m"
          value={value.radiusMeters ?? 500}
          onChange={(e) =>
            set({
              radiusMeters: e.target.value ? parseInt(e.target.value) : undefined,
            })
          }
        />
        <Button type="button" variant="outline" size="sm" onClick={useCurrent}>
          Use current location
        </Button>
      </div>
    </div>
  );
}
