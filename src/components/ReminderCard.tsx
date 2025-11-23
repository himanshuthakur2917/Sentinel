'use client';

import { Button } from '@/components/ui/button';

interface ReminderCardProps {
  reminder: any;
  onChanged?: () => void;
}

export function ReminderCard({ reminder, onChanged }: ReminderCardProps) {
  const channels: string[] = reminder.channels ?? [];

  async function post(path: string, body?: any) {
    await fetch(`/api/reminders/${reminder.id}/${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
    });
    onChanged?.();
  }

  return (
    <div className="flex items-start justify-between gap-4 rounded-md border border-border bg-card px-3 py-2 text-sm">
      <div>
        <div className="font-medium text-foreground">{reminder.title}</div>
        {reminder.description && (
          <p className="mt-0.5 text-xs text-muted-foreground">
            {reminder.description}
          </p>
        )}
        <div className="mt-1 flex flex-wrap gap-2 text-xs text-muted-foreground">
          {reminder.next_trigger_at && <span>Next: {reminder.next_trigger_at}</span>}
          {reminder.recurrence_rule && <span>• Recurring</span>}
          {reminder.location_name && <span>• At {reminder.location_name}</span>}
          {channels.length > 0 && <span>• {channels.join(', ')}</span>}
        </div>
      </div>
      <div className="flex flex-col items-end gap-1 text-xs">
        <Button
          size="sm"
          variant="default"
          onClick={() => post('complete')}
        >
          Done
        </Button>
        <Button
          size="sm"
          variant="outline"
          onClick={() => post('snooze', { minutes: 10 })}
        >
          Snooze 10m
        </Button>
      </div>
    </div>
  );
}
