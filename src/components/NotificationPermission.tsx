'use client';

import { useWebPush } from '@/hooks/useWebPush';

export function NotificationPermission() {
  const { supported, subscribed, loading, subscribe } = useWebPush();

  if (!supported) {
    return (
      <p className="text-xs text-muted-foreground">
        Push notifications are not supported in this browser.
      </p>
    );
  }

  if (subscribed) {
    return (
      <p className="text-xs text-emerald-500">
        Push notifications are enabled on this device.
      </p>
    );
  }

  return (
    <button
      type="button"
      onClick={subscribe}
      disabled={loading}
      className="mt-1 inline-flex items-center rounded-md border border-border bg-secondary px-2 py-1 text-xs text-foreground hover:bg-secondary/80 disabled:opacity-60"
    >
      {loading ? 'Enabling…' : 'Enable push on this device'}
    </button>
  );
}
