"use client";

import { useCallback, useEffect, useState, useMemo } from "react";
import { useAuth } from "@/context/AuthContext";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { NotificationPermission } from "@/components/NotificationPermission";
import { Mail, MessageCircle, Bell, Save, Sparkles } from "lucide-react";
import { useToast } from "@/hooks/useToast";
import useNotifications from "@/hooks/useNotification";
import axios from "axios";

export default function NotificationSettingsPage() {
  const { user } = useAuth();
  const toast = useToast();

  interface NotificationPrefs {
    email_enabled?: boolean;
    email?: string;
    whatsapp_enabled?: boolean;
    whatsapp_number?: string;
    push_enabled?: boolean;
  }

  const defaultPrefs: NotificationPrefs = {
    email_enabled: false,
    email: "",
    whatsapp_enabled: false,
    whatsapp_number: "",
    push_enabled: false,
  };

  const [prefs, setPrefs] = useState<NotificationPrefs | null>(null);
  const [originalPrefs, setOriginalPrefs] = useState<NotificationPrefs | null>(
    null
  );
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [pushEnabled, setPushEnabled] = useState(false);
  const [originalPushEnabled, setOriginalPushEnabled] = useState(false);
  const [fcmToken, setFcmToken] = useState<string | null>(null);
  const {token, enable, disable } = useNotifications();

  const fetchDevices = useCallback(
    async (userId: string) => {
      try {
        const { data } = await axios.get("/api/notifications/devices", {
          headers: {
            "x-user-id": userId,
          },
        });

        const device = data.filter((device: any) => device.fcm_token === token ) ;
        const fcmToken = device.length === 0 ? null : device[0].fcm_token;

        console.log("token : ",fcmToken)


        if (fcmToken) {
          setFcmToken(fcmToken);
          setPushEnabled(true);
          setOriginalPushEnabled(true);
          return fcmToken;
        }
      } catch (error) {
        if (axios.isAxiosError(error)) {
          if (error.response?.status === 404) {
            setFcmToken(null);
            setPushEnabled(false);
            setOriginalPushEnabled(false);
            return null;
          }
        }
      }
    },
    [token]
  );

  const fetchPrefs = useCallback(
    async (userId: string) => {
      try {
        setLoading(true);
        const res = await axios.get("/api/notifications/preferences", {
          headers: {
            "x-user-id": userId,
          },
        });

        console.log("preferences : ",res.data)

        setPrefs(res.data.data);
        setOriginalPrefs(res.data.data);
      } catch (error) {
        if (axios.isAxiosError(error)) {
          if (error.response?.status === 404) {
            setPrefs(defaultPrefs);
            setOriginalPrefs(defaultPrefs); // Crucial: Initialize original state so changes can be detected
            return;
          } else {
            toast.error({
              title: "Failed to load settings",
              description: "Please refresh the page to try again.",
            });
          }
        }
      } finally {
        setLoading(false);
      }
    },
    [toast]
  );

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }

    fetchPrefs(user.id);
    fetchDevices(user.id);
  }, [user, fetchPrefs, fetchDevices]);

  useEffect(() => {
    console.log(prefs);
  }, [prefs]);

  const isDirty = useMemo(() => {
    if (!prefs || !originalPrefs) return false;

    const emailChanged =
      prefs.email_enabled !== originalPrefs.email_enabled ||
      prefs.email !== originalPrefs.email;

    const whatsappChanged =
      prefs.whatsapp_enabled !== originalPrefs.whatsapp_enabled ||
      prefs.whatsapp_number !== originalPrefs.whatsapp_number;

    const pushChanged = pushEnabled !== originalPushEnabled;

    return emailChanged || whatsappChanged || pushChanged;
  }, [prefs, originalPrefs, pushEnabled, originalPushEnabled]);

  if (!user) {
    return (
      <div className="p-6 md:p-8 flex items-center justify-center min-h-[400px]">
        <div className="text-center space-y-4">
          <div className="w-16 h-16 mx-auto bg-gradient-to-br from-destructive/20 to-primary/20 rounded-full flex items-center justify-center">
            <Bell className="w-8 h-8 text-destructive" />
          </div>
          <div>
            <h2 className="text-lg font-semibold">Authentication Required</h2>
            <p className="text-sm text-muted-foreground mt-1">
              Please sign in to manage your notification settings.
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="p-6 md:p-8 flex items-center justify-center min-h-[400px]">
        <div className="text-center space-y-4">
          <div className="w-16 h-16 mx-auto bg-gradient-to-br from-primary/20 to-accent/20 rounded-full flex items-center justify-center animate-pulse">
            <Sparkles className="w-8 h-8 text-primary" />
          </div>
          <p className="text-sm text-muted-foreground">
            Loading your settings...
          </p>
        </div>
      </div>
    );
  }

  const update = (patch: Partial<NotificationPrefs>) =>
    setPrefs((prev) => ({ ...(prev ?? {}), ...patch }));

  const validateSettings = () => {
    if (prefs?.email_enabled && !prefs?.email) {
      toast.warning({
        title: "Email address required",
        description:
          "Please enter your email address to enable email notifications.",
      });
      return false;
    }

    if (
      prefs?.email_enabled &&
      prefs?.email &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(prefs.email)
    ) {
      toast.error({
        title: "Invalid email address",
        description: "Please enter a valid email address.",
      });
      return false;
    }

    if (prefs?.whatsapp_enabled && !prefs?.whatsapp_number) {
      toast.warning({
        title: "WhatsApp number required",
        description:
          "Please enter your WhatsApp number to enable WhatsApp notifications.",
      });
      return false;
    }

    if (
      prefs?.whatsapp_enabled &&
      prefs?.whatsapp_number &&
      !/^\+?[1-9]\d{1,14}$/.test(prefs.whatsapp_number.replace(/\s/g, ""))
    ) {
      toast.warning({
        title: "Invalid WhatsApp number",
        description:
          "Please enter a valid WhatsApp number with country code (e.g., +1234567890).",
      });
      return false;
    }

    return true;
  };

  const save = async () => {
    if (!user) return;

    if (!validateSettings()) return;

    setSaving(true);
    try {
      // Handle Push Notifications
      if (pushEnabled && !fcmToken) {
        const newToken = await enable(user.id);
        if (newToken && typeof newToken === "string") {
          setFcmToken(newToken);
        }
      } else if (!pushEnabled && fcmToken) {
        await disable(user.id, fcmToken);
        setFcmToken(null);
      }

      const updatedPrefs = {
        ...prefs,
        push_enabled: pushEnabled,
      };

      if (pushEnabled) {
        setPrefs(updatedPrefs);
      }

      const res = await axios.post(
        "/api/notifications/preferences",
        updatedPrefs,
        {
          headers: {
            "x-user-id": user.id,
          },
        }
      );

      if (res.status === 200) {
        setOriginalPrefs(updatedPrefs);
        setOriginalPushEnabled(pushEnabled);

        toast.success({
          title: "Settings saved successfully! 🎉",
          description: "Your notification preferences have been updated.",
        });
      } else {
        toast.error({
          title: "Failed to save preferences",
          description: "Please try again later.",
        });
      }
    } catch {
      toast.error({
        title: "Something went wrong",
        description:
          "Unable to save your settings. Please check your connection and try again.",
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-6 md:p-8">
      {/* Header */}
      <div className="space-y-3 pb-6 border-b border-border/50">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-gradient-to-br from-primary/20 to-accent/20 rounded-xl">
            <Bell className="h-6 w-6 text-primary" />
          </div>
          <div>
            <h2 className="text-2xl font-bold tracking-tight bg-gradient-to-r from-primary to-accent-foreground bg-clip-text text-transparent">
              Notification Settings
            </h2>
          </div>
        </div>
        <p className="text-sm text-muted-foreground">
          Customize how Sentinel keeps you informed across all your devices and
          preferred channels.
        </p>
      </div>

      {/* Email Section */}
      <section className="space-y-4 p-6 mt-6 rounded-xl bg-gradient-to-br from-chart-4/5 to-accent/5 border border-chart-4/10 transition-all hover:border-chart-4/20">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3 flex-1">
            <div className="p-2 bg-chart-4/10 rounded-lg mt-0.5">
              <Mail className="h-5 w-5 text-chart-4" />
            </div>
            <div className="flex-1">
              <Label className="text-base font-semibold">
                Email Notifications
              </Label>
              <p className="text-sm text-muted-foreground mt-1">
                Receive reminder notifications directly to your inbox.
              </p>
            </div>
          </div>
          <Checkbox
            checked={!!prefs?.email_enabled}
            onCheckedChange={(checked) => {
              const value = checked === true;
              update({ email_enabled: value });
              toast.info({
                title: value
                  ? "Email notifications enabled"
                  : "Email notifications disabled",
                description: value
                  ? "Don't forget to save your changes!"
                  : "Remember to save your settings.",
              });
            }}
            className="mt-1"
          />
        </div>
        {prefs?.email_enabled && (
          <div className="pl-12 animate-in slide-in-from-top-2 duration-300">
            <Input
              type="email"
              placeholder="your.email@example.com"
              value={prefs.email ?? ""}
              onChange={(e) => update({ email: e.target.value })}
              className="bg-background/50 border-chart-4/20 focus:border-chart-4/40"
            />
          </div>
        )}
      </section>

      {/* WhatsApp Section */}
      <section className="space-y-4 p-6 mt-4 rounded-xl bg-gradient-to-br from-chart-1/5 to-accent/5 border border-chart-1/10 transition-all hover:border-chart-1/20">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3 flex-1">
            <div className="p-2 bg-chart-1/10 rounded-lg mt-0.5">
              <MessageCircle className="h-5 w-5 text-chart-1" />
            </div>
            <div className="flex-1">
              <Label className="text-base font-semibold">
                WhatsApp Notifications
              </Label>
              <p className="text-sm text-muted-foreground mt-1">
                Get instant reminders sent directly to your WhatsApp.
              </p>
            </div>
          </div>
          <Checkbox
            checked={!!prefs?.whatsapp_enabled}
            onCheckedChange={(checked) => {
              const value = checked === true;
              update({ whatsapp_enabled: value });
              toast.info({
                title: value
                  ? "WhatsApp notifications enabled"
                  : "WhatsApp notifications disabled",
                description: value
                  ? "Don't forget to save your changes!"
                  : "Remember to save your settings.",
              });
            }}
            className="mt-1"
          />
        </div>
        {prefs?.whatsapp_enabled && (
          <div className="pl-12 animate-in slide-in-from-top-2 duration-300">
            <Input
              type="tel"
              placeholder="+1 234 567 8900"
              value={prefs.whatsapp_number ?? ""}
              onChange={(e) => update({ whatsapp_number: e.target.value })}
              className="bg-background/50 border-chart-1/20 focus:border-chart-1/40"
            />
            <p className="text-xs text-muted-foreground mt-2">
              Include country code (e.g., +1 for US, +91 for India)
            </p>
          </div>
        )}
      </section>

      {/* Push Notifications Section */}
      <section className="space-y-4 p-6 mt-4 rounded-xl bg-gradient-to-br from-chart-2/5 to-primary/5 border border-chart-2/10 transition-all hover:border-chart-2/20">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3 flex-1">
            <div className="p-2 bg-chart-2/10 rounded-lg mt-0.5">
              <Bell className="h-5 w-5 text-chart-2" />
            </div>
            <div className="flex-1">
              <Label className="text-base font-semibold">
                Push Notifications (PWA)
              </Label>
              <p className="text-sm text-muted-foreground mt-1">
                Receive browser notifications on desktop and mobile devices.
              </p>
            </div>
          </div>
          <NotificationPermission
            enabled={pushEnabled}
            onToggle={setPushEnabled}
            disabled={saving}
          />
        </div>
      </section>

      {/* Save Button */}
      <div className="pt-6 flex justify-end gap-3 border-t border-border/50 mt-6">
        <Button
          onClick={save}
          disabled={saving || (isDirty ? false : true)}
          className="bg-gradient-to-r from-primary to-accent-foreground hover:from-primary/90 hover:to-accent-foreground/90 text-primary-foreground shadow-lg shadow-primary/25 transition-all hover:shadow-xl hover:shadow-primary/40 disabled:opacity-50"
        >
          {saving ? (
            <>
              <Sparkles className="h-4 w-4 animate-spin" />
              Saving...
            </>
          ) : (
            <>
              <Save className="h-4 w-4 " />
              Save Settings
            </>
          )}
        </Button>
      </div>
    </div>
  );
}
