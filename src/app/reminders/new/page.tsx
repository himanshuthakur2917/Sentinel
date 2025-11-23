'use client';

import { FormEvent, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { LocationPicker } from '@/components/LocationPicker';

export default function NewReminderPage() {
  const { user } = useAuth();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [dueAt, setDueAt] = useState('');
  const [rrule, setRrule] = useState('');
  const [location, setLocation] = useState<{
    name?: string;
    latitude?: number;
    longitude?: number;
    radiusMeters?: number;
  }>({ radiusMeters: 500 });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!user) {
    return (
      <div className="p-4 text-sm text-muted-foreground">
        Please sign in to create reminders.
      </div>
    );
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);

    try {
      const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;

      const body = {
        title,
        description: description || null,
        dueAt,
        timezone,
        rrule: rrule || null,
        location: location.name
          ? {
              name: location.name,
              latitude: location.latitude,
              longitude: location.longitude,
              radiusMeters: location.radiusMeters ?? 500,
            }
          : null,
        channels: ['push'],
      };

      const res = await fetch('/api/reminders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(user?.id ? { 'x-user-id': user.id } : {}),
        },
        body: JSON.stringify(body),
      });

      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to create reminder');

      window.location.href = '/reminders';
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="p-4 max-w-xl space-y-4">
      <h1 className="text-lg font-semibold">New reminder</h1>
      <form onSubmit={onSubmit} className="space-y-4 text-sm">
        <div className="space-y-1">
          <Label htmlFor="title">Title</Label>
          <Input
            id="title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="description">Description</Label>
          <Textarea
            id="description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="dueAt">Due at</Label>
          <Input
            id="dueAt"
            type="datetime-local"
            value={dueAt}
            onChange={(e) => setDueAt(e.target.value)}
            required
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="rrule">Recurrence rule (RRULE)</Label>
          <Input
            id="rrule"
            placeholder="e.g. FREQ=DAILY;INTERVAL=1"
            value={rrule}
            onChange={(e) => setRrule(e.target.value)}
          />
        </div>
        <LocationPicker value={location} onChange={setLocation} />
        {error && <p className="text-xs text-red-500">{error}</p>}
        <Button type="submit" disabled={saving}>
          {saving ? 'Creating…' : 'Create reminder'}
        </Button>
      </form>
    </div>
  );
}
