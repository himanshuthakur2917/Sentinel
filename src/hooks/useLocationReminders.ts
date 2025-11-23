'use client';

import { useEffect } from 'react';
import { distanceMeters } from '@/lib/utils/location';

export function useLocationReminders(reminders: any[]) {
  useEffect(() => {
    if (!('geolocation' in navigator)) return;
    if (!reminders || reminders.length === 0) return;

    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;

        const toTrigger = reminders.filter((r) => {
          if (!r.location_lat || !r.location_lng || !r.location_radius) return false;
          const d = distanceMeters(
            latitude,
            longitude,
            r.location_lat,
            r.location_lng,
          );
          return d <= r.location_radius;
        });

        if (toTrigger.length) {
          fetch('/api/reminders/location-trigger', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ reminderIds: toTrigger.map((r) => r.id) }),
          }).catch((err) => console.error('location-trigger failed', err));
        }
      },
      (err) => console.error('geolocation error', err),
      { enableHighAccuracy: true, maximumAge: 60000, timeout: 20000 },
    );

    return () => navigator.geolocation.clearWatch(watchId);
  }, [reminders]);
}
