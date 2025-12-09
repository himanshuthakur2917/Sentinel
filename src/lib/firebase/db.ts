import { supabaseAdmin } from "@/lib/supabase/admin";

/**
 * Database types based on Supabase schema
 */
export type UserDevice = {
  id: string;
  user_id: string | null;
  fcm_token: string;
  device_type: string | null;
  browser: string | null;
  ip_address: string | null;
  is_valid: boolean;
  last_used_at: string | null;
  created_at: string;
  updated_at: string | null;
};

export type Notification = {
  id: string;
  title: string;
  body: string | null;
  icon_url: string | null;
  image_url: string | null;
  click_action_url: string | null;
  created_by: string | null;
  reminder_id: string | null;
  created_at: string;
  updated_at: string | null;
};

export type NotificationDelivery = {
  id: string;
  notification_id: string;
  device_id: string;
  status: "pending" | "sent" | "delivered" | "failed";
  error_message: string | null;
  qstash_job_id: string | null;
  created_at: string;
  updated_at: string | null;
};

/**
 * Register or update a user device with FCM token
 */
export async function upsertUserDevice(data: {
  userId: string | null;
  fcmToken: string | null;
  deviceType?: string;
  browser?: string;
  ipAddress?: string;
}) {
  const { data: device, error } = await supabaseAdmin
    .from("user_devices")
    .upsert(
      {
        user_id: data.userId,
        fcm_token: data.fcmToken,
        device_type: data.deviceType,
        browser: data.browser,
        ip_address: data.ipAddress,
        is_valid: true,
        last_used_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
      {
        onConflict: "fcm_token",
        ignoreDuplicates: false,
      }
    )
    .select()
    .single();

  if (error) {
    console.error("Error upserting user device:", error);
    throw error;
  }

  return device as UserDevice;
}

export async function deleteTokenUserDevice(fcmToken: string) {
  const { error } = await supabaseAdmin
    .from("user_devices")
    .delete()
    .in("fcm_token", [fcmToken])
    

  if (error) {
    console.error("Error deleting user device:", error);
    throw error;
  }
}

export async function deleteNullUserDevice(userId: string) {
  const { error } = await supabaseAdmin
    .from("user_devices")
    .delete()
    .eq("user_id", userId)
    .is("fcm_token", null)

  if (error) {
    console.error("Error deleting user device:", error);
    throw error;
  }
}

/**
 * Get all valid devices for a user
 */
export async function getUserDevices(userId: string) {
  const { data, error } = await supabaseAdmin
    .from("user_devices")
    .select("*")
    .eq("user_id", userId)
    .eq("is_valid", true);

  if (error) {
    console.error("Error fetching user devices:", error);
    throw error;
  }

  return data as UserDevice[];
}

/**
 * Get FCM tokens for a user
 */
export async function getUserFCMTokens(userId: string): Promise<string[]> {
  const devices = await getUserDevices(userId);
  return devices.map((device) => device.fcm_token);
}

/**
 * Mark a device as invalid (when token is expired or fails)
 */
export async function invalidateDevice(fcmToken: string) {
  const { error } = await supabaseAdmin
    .from("user_devices")
    .update({
      is_valid: false,
      updated_at: new Date().toISOString(),
    })
    .eq("fcm_token", fcmToken);

  if (error) {
    console.error("Error invalidating device:", error);
    throw error;
  }
}

/**
 * Create a notification record
 */
export async function createNotification(data: {
  title: string;
  body?: string;
  iconUrl?: string;
  imageUrl?: string;
  clickActionUrl?: string;
  createdBy?: string;
  reminderId?: string;
}) {
  const { data: notification, error } = await supabaseAdmin
    .from("notifications")
    .insert({
      title: data.title,
      body: data.body,
      icon_url: data.iconUrl,
      image_url: data.imageUrl,
      click_action_url: data.clickActionUrl,
      created_by: data.createdBy,
      reminder_id: data.reminderId,
    })
    .select()
    .single();

  if (error) {
    console.error("Error creating notification:", error);
    throw error;
  }

  return notification as Notification;
}

/**
 * Create notification delivery records for devices
 */
export async function createNotificationDeliveries(
  notificationId: string,
  deviceIds: string[],
  qstashJobId?: string
) {
  const deliveries = deviceIds.map((deviceId) => ({
    notification_id: notificationId,
    device_id: deviceId,
    status: "pending" as const,
    qstash_job_id: qstashJobId,
  }));

  const { data, error } = await supabaseAdmin
    .from("notification_deliveries")
    .insert(deliveries)
    .select();

  if (error) {
    console.error("Error creating notification deliveries:", error);
    throw error;
  }

  return data as NotificationDelivery[];
}

/**
 * Update delivery status
 */
export async function updateDeliveryStatus(
  deviceId: string,
  notificationId: string,
  status: "sent" | "delivered" | "failed",
  errorMessage?: string
) {
  const { error } = await supabaseAdmin
    .from("notification_deliveries")
    .update({
      status,
      error_message: errorMessage,
      updated_at: new Date().toISOString(),
    })
    .eq("device_id", deviceId)
    .eq("notification_id", notificationId);

  if (error) {
    console.error("Error updating delivery status:", error);
    throw error;
  }
}

/**
 * Get device by FCM token
 */
export async function getDeviceByToken(fcmToken: string) {
  const { data, error } = await supabaseAdmin
    .from("user_devices")
    .select("*")
    .eq("fcm_token", fcmToken)
    .eq("is_valid", true)
    .single();

  if (error) {
    if (error.code === "PGRST116") {
      // No rows returned
      return null;
    }
    console.error("Error fetching device by token:", error);
    throw error;
  }

  return data as UserDevice;
}

/**
 * Batch update delivery statuses for multiple tokens
 */
export async function batchUpdateDeliveryStatuses(
  notificationId: string,
  results: Array<{
    token: string;
    success: boolean;
    error?: string;
  }>
) {
  const updates = await Promise.allSettled(
    results.map(async (result) => {
      const device = await getDeviceByToken(result.token);
      if (!device) return;

      if (result.success) {
        await updateDeliveryStatus(device.id, notificationId, "sent");
      } else {
        await updateDeliveryStatus(
          device.id,
          notificationId,
          "failed",
          result.error
        );

        // Invalidate device if token is invalid
        if (
          result.error?.includes("NotRegistered") ||
          result.error?.includes("InvalidRegistration")
        ) {
          await invalidateDevice(result.token);
        }
      }
    })
  );

  return updates;
}
