'use client';

import { useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useReminders } from '@/hooks/useReminders';
import { useLocationReminders } from '@/hooks/useLocationReminders';
import { ReminderCard } from '@/components/ReminderCard';
import { Button } from '@/components/ui/button';

export default function RemindersPage() {
  const { user, loading: authLoading } = useAuth();
  const { reminders, loading, fetchReminders } = useReminders();

  useEffect(() => {
    if (!user) return;
    fetchReminders();
  }, [user, fetchReminders]);

  useLocationReminders(reminders);

  if (authLoading) {
    return <p className="p-4 text-sm text-muted-foreground">Loading…</p>;
  }

  if (!user) {
    return (
      <div className="p-4 text-sm text-muted-foreground">
        Please sign in to view your reminders.
      </div>
    );
  }

  return (
    <div className="p-4 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold">Reminders</h1>
        <Button size="sm" onClick={() => (window.location.href = '/reminders/new')}>
          New reminder
        </Button>
      </div>
      {loading && (
        <p className="text-sm text-muted-foreground">Loading reminders…</p>
      )}
      {!loading && reminders.length === 0 && (
        <p className="text-sm text-muted-foreground">No reminders yet.</p>
      )}
      <div className="space-y-2">
        {reminders.map((r) => (
          <ReminderCard key={r.id} reminder={r} onChanged={fetchReminders} />
        ))}
      </div>
    </div>
  );
}
