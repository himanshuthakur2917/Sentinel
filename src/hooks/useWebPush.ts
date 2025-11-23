'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/context/AuthContext';

export function useWebPush() {
  const { user } = useAuth();
  const [supported, setSupported] = useState(false);
  const [subscribed, setSubscribed] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const isSupported =
      'serviceWorker' in navigator && 'PushManager' in window;
    setSupported(isSupported);

    if (!isSupported) return;

    navigator.serviceWorker.ready.then(async (reg) => {
      const sub = await reg.pushManager.getSubscription();
      setSubscribed(!!sub);
    });
  }, []);

  const subscribe = async () => {
    if (!user) {
      alert('Please sign in to enable push notifications.');
      return;
    }
    if (!supported) return;

    setLoading(true);
    try {
      const reg = await navigator.serviceWorker.ready;

      const res = await fetch('/api/push/vapid-key');
      const { publicKey } = await res.json();

      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(publicKey),
      });

      await fetch('/api/push/subscribe', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-id': user.id,
        },
        body: JSON.stringify(sub),
      });

      setSubscribed(true);
    } catch (err) {
      console.error('Failed to subscribe to push', err);
      alert('Failed to enable push notifications.');
    } finally {
      setLoading(false);
    }
  };

  return { supported, subscribed, loading, subscribe };
}

function urlBase64ToUint8Array(base64String: string) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding)
    .replace(/-/g, '+')
    .replace(/_/g, '/');
  const raw = atob(base64);
  const output = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; ++i) output[i] = raw.charCodeAt(i);
  return output;
}
