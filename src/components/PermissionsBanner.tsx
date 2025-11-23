'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/context/AuthContext';

export function PermissionsBanner() {
  const { user } = useAuth();
  const [needsNotification, setNeedsNotification] = useState(false);
  const [needsLocation, setNeedsLocation] = useState(false);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    if (!user) {
      setVisible(false);
      return;
    }

    const dismissedAtRaw = window.localStorage.getItem('permissionsPromptDismissedAt');
    if (dismissedAtRaw) {
      const dismissedAt = new Date(dismissedAtRaw).getTime();
      const now = Date.now();
      const cooldownMs = 3 * 24 * 60 * 60 * 1000; // 3 days
      if (now - dismissedAt < cooldownMs) {
        setVisible(false);
        return;
      }
    }

    let notifNeeded = false;

    if ('Notification' in window) {
      if (Notification.permission === 'default') {
        notifNeeded = true;
      }
    }

    setNeedsNotification(notifNeeded);

    if ('permissions' in navigator && 'geolocation' in navigator) {
      // Permissions API may not be available in all browsers
      // eslint-disable-next-line @typescript-eslint/ban-ts-comment
      // @ts-ignore
      navigator.permissions
        .query({ name: 'geolocation' })
        .then((status: PermissionStatus) => {
          if (status.state === 'prompt') {
            setNeedsLocation(true);
            setVisible(true);
          } else {
            setNeedsLocation(false);
            setVisible(notifNeeded);
          }
        })
        .catch(() => {
          // Fallback: only notification prompt
          setVisible(notifNeeded);
        });
    } else {
      setNeedsLocation(false);
      setVisible(notifNeeded);
    }
  }, [user]);

  const hide = () => {
    setVisible(false);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem('permissionsPromptDismissedAt', new Date().toISOString());
    }
  };

  const requestNotifications = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    try {
      const result = await Notification.requestPermission();
      if (result === 'granted') {
        setNeedsNotification(false);
      }
    } catch (e) {
      console.error('Notification permission request failed', e);
    }
  };

  const requestLocation = () => {
    if (!('geolocation' in navigator)) return;
    navigator.geolocation.getCurrentPosition(
      () => {
        setNeedsLocation(false);
      },
      () => {
        // If user denies, we still hide location part
        setNeedsLocation(false);
      },
      { enableHighAccuracy: true },
    );
  };

  useEffect(() => {
    if (!needsNotification && !needsLocation) {
      setVisible(false);
    } else if (user) {
      setVisible(true);
    }
  }, [needsNotification, needsLocation, user]);

  if (!visible) return null;

  return (
    <div className="fixed bottom-4 right-4 z-40 max-w-sm rounded-lg border border-border bg-card p-3 text-xs shadow-lg">
      <div className="mb-2 font-medium text-foreground">Enable smart reminders</div>
      <p className="mb-2 text-[11px] text-muted-foreground">
        To deliver reminders even when the app is closed, please enable the permissions below.
      </p>
      <div className="space-y-2">
        {needsNotification && (
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="font-medium text-xs">Notifications</div>
              <div className="text-[11px] text-muted-foreground">
                Show reminders as system notifications.
              </div>
            </div>
            <button
              type="button"
              onClick={requestNotifications}
              className="rounded-md border border-border bg-secondary px-2 py-1 text-[11px] hover:bg-secondary/80"
            >
              Allow
            </button>
          </div>
        )}
        {needsLocation && (
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="font-medium text-xs">Location</div>
              <div className="text-[11px] text-muted-foreground">
                Needed for location-based reminders.
              </div>
            </div>
            <button
              type="button"
              onClick={requestLocation}
              className="rounded-md border border-border bg-secondary px-2 py-1 text-[11px] hover:bg-secondary/80"
            >
              Allow
            </button>
          </div>
        )}
      </div>
      <button
        type="button"
        onClick={hide}
        className="mt-2 text-[11px] text-muted-foreground underline-offset-2 hover:underline"
      >
        Not now
      </button>
    </div>
  );
}
