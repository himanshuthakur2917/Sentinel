'use client';

import { useCallback, useState } from 'react';
import { useAuth } from '@/context/AuthContext';

export function useReminders() {
  const { user } = useAuth();
  const [reminders, setReminders] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchReminders = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const res = await fetch('/api/reminders', {
        headers: {
          'x-user-id': user.id,
        },
      });
      const json = await res.json();
      setReminders(json.reminders ?? []);
    } catch (err) {
      console.error('Failed to fetch reminders', err);
    } finally {
      setLoading(false);
    }
  }, [user]);

  return { reminders, loading, fetchReminders };
}
