'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
// import { Switch } from '@/components/ui/checkbox'; // No Switch export in checkbox
import { Button } from '@/components/ui/button';
import { NotificationPermission } from '@/components/NotificationPermission';
import { useRouter } from 'next/navigation';
import { X } from 'lucide-react';

export default function NotificationSettingsPage() {
  const { user } = useAuth();
  const [prefs, setPrefs] = useState<any | null>(null);
  const [saving, setSaving] = useState(false);
  const router = useRouter();

  useEffect(() => {
    if (!user) return;
    (async () => {
      const res = await fetch('/api/notifications/preferences', {
        headers: {
          'x-user-id': user.id,
        },
      });
      const json = await res.json();
      setPrefs(json.preferences);
    })();
  }, [user]);

  if (!user) {
    return (
      <div className="p-4 text-sm text-muted-foreground">
        Please sign in to manage notification settings.
      </div>
    );
  }

  if (!prefs) {
    return <div className="p-4 text-sm text-muted-foreground">Loading…</div>;
  }

  const update = (patch: any) => setPrefs((prev: any) => ({ ...(prev ?? {}), ...patch }));

  const save = async () => {
    if (!user) return;
    setSaving(true);
    try {
      const res = await fetch('/api/notifications/preferences', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-id': user.id,
        },
        body: JSON.stringify(prefs),
      });
      if (!res.ok) {
        alert('Failed to save preferences');
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center px-4 py-8">
      <div className="w-full max-w-xl space-y-6 rounded-xl border border-border bg-card p-6 text-sm shadow-sm">
        <div className="relative space-y-1 text-center">
          <button
            type="button"
            aria-label="Close settings"
            onClick={() => router.back()}
            className="absolute right-0 top-0 rounded-full p-1 text-muted-foreground hover:bg-muted/70 hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
          <h1 className="text-xl font-semibold tracking-tight">Notification settings</h1>
          <p className="text-xs text-muted-foreground">
            Choose how Sentinel reminds you across devices and channels.
          </p>
        </div>

        <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <Label>Email notifications</Label>
            <p className="text-xs text-muted-foreground">Remind via email.</p>
          </div>
          <input
            type="checkbox"
            checked={!!prefs.email_enabled}
            onChange={(e) => update({ email_enabled: e.target.checked })}
          />
        </div>
        {prefs.email_enabled && (
          <Input
            placeholder="Email address"
            value={prefs.email ?? ''}
            onChange={(e) => update({ email: e.target.value })}
          />
        )}
      </section>

        <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <Label>WhatsApp notifications</Label>
            <p className="text-xs text-muted-foreground">Messages sent to your WhatsApp.</p>
          </div>
          <input
            type="checkbox"
            checked={!!prefs.whatsapp_enabled}
            onChange={(e) => update({ whatsapp_enabled: e.target.checked })}
          />
        </div>
        {prefs.whatsapp_enabled && (
          <Input
            placeholder="WhatsApp number with country code"
            value={prefs.whatsapp_number ?? ''}
            onChange={(e) => update({ whatsapp_number: e.target.value })}
          />
        )}
      </section>

        <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <Label>Push notifications (PWA)</Label>
            <p className="text-xs text-muted-foreground">
              Desktop / mobile notifications from your browser.
            </p>
          </div>
          <input
            type="checkbox"
            checked={!!prefs.push_enabled}
            onChange={(e) => update({ push_enabled: e.target.checked })}
          />
        </div>
        <NotificationPermission />
      </section>

        <div className="pt-2 text-right">
          <Button onClick={save} disabled={saving}>
            {saving ? 'Saving…' : 'Save settings'}
          </Button>
        </div>
      </div>
    </div>
  );
}
