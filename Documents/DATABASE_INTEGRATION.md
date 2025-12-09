# Database Integration for Firebase Notifications

## Overview

The Firebase notification system is now fully integrated with Supabase database tables for tracking devices, notifications, and delivery statuses.

## Database Schema

### Tables

#### `user_devices`
Stores FCM tokens and device information:
- `id` - Primary key
- `user_id` - Foreign key to auth.users
- `fcm_token` - Unique FCM device token
- `device_type` - mobile, tablet, or desktop
- `browser` - Browser name (Chrome, Firefox, etc.)
- `ip_address` - IP address when registered
- `is_valid` - Whether token is still valid
- `last_used_at` - Last time device was used
- `created_at`, `updated_at` - Timestamps

#### `notifications`
Stores notification records:
- `id` - Primary key
- `title`, `body` - Notification content
- `icon_url`, `image_url` - Media URLs
- `click_action_url` - URL to open on click
- `created_by` - Foreign key to auth.users
- `reminder_id` - Foreign key to reminders (optional)
- `created_at`, `updated_at` - Timestamps

#### `notification_deliveries`
Tracks delivery status for each device:
- `id` - Primary key
- `notification_id` - Foreign key to notifications
- `device_id` - Foreign key to user_devices
- `status` - pending, sent, delivered, or failed
- `error_message` - Error details if failed
- `qstash_job_id` - QStash message ID
- `created_at`, `updated_at` - Timestamps

## Updated Components

### Database Helper Functions (`src/lib/firebase/db.ts`)

**Device Management:**
```typescript
// Register/update a device
await upsertUserDevice({
  userId: "user-uuid",
  fcmToken: "token-string",
  deviceType: "desktop",
  browser: "Chrome",
  ipAddress: "192.168.1.1"
});

// Get user's devices
const devices = await getUserDevices("user-uuid");

// Get user's FCM tokens
const tokens = await getUserFCMTokens("user-uuid");

// Mark device as invalid
await invalidateDevice("token-string");
```

**Notification Management:**
```typescript
// Create notification record
const notification = await createNotification({
  title: "Meeting Reminder",
  body: "Your meeting starts in 5 minutes",
  clickActionUrl: "/meetings/123",
  createdBy: "user-uuid",
  reminderId: "reminder-uuid"
});

// Create delivery records
await createNotificationDeliveries(
  notificationId,
  deviceIds,
  qstashJobId
);

// Update delivery status
await updateDeliveryStatus(
  deviceId,
  notificationId,
  "sent"
);
```

### API Endpoints

#### `/api/notifications/register`
**Updated:** Now stores device information in `user_devices` table
- Detects browser and device type from user agent
- Captures IP address
- Returns device ID

**Request:**
```json
{
  "token": "fcm-token-string",
  "userId": "user-uuid"
}
```

**Response:**
```json
{
  "success": true,
  "message": "FCM token registered successfully",
  "deviceId": "device-uuid"
}
```

---

#### `/api/notifications/queue`
**Updated:** Creates notification record and delivery tracking
- Creates entry in `notifications` table
- Creates entries in `notification_deliveries` for each device
- Links to QStash job ID

**Request:**
```json
{
  "tokens": ["token1", "token2"],
  "title": "Test Notification",
  "bodyText": "This is a test",
  "icon": "/icon.png",
  "clickAction": "/page",
  "reminderId": "reminder-uuid",
  "scheduledTime": "2025-12-02T20:00:00Z"
}
```

**Response:**
```json
{
  "success": true,
  "notificationId": "notification-uuid",
  "messageId": "qstash-msg-id",
  "message": "Notification queued for immediate delivery"
}
```

---

#### `/api/notifications/send`
**Updated:** Tracks delivery statuses in database
- Updates `notification_deliveries` with success/failure status
- Automatically invalidates failed/expired tokens
- Logs detailed error messages

**Features:**
- Marks devices as invalid if token errors occur
- Tracks which devices received notifications successfully
- Stores error messages for debugging

---

### Convenience Functions (`src/lib/firebase/notifications.ts`)

#### Send to Single User
Automatically fetches user's devices and sends notification:

```typescript
import { sendNotificationToUser } from "@/lib/firebase/notifications";

await sendNotificationToUser(
  "user-uuid",
  {
    title: "New Message",
    body: "You have a new message",
    clickAction: "/messages",
    icon: "/icons/message.png",
    data: { messageId: "123" },
    reminderId: "reminder-uuid" // optional
  },
  new Date("2025-12-02T20:00:00Z") // optional scheduled time
);
```

#### Send to Multiple Users
Batch send to multiple users:

```typescript
import { sendNotificationToUsers } from "@/lib/firebase/notifications";

const result = await sendNotificationToUsers(
  ["user1-uuid", "user2-uuid"],
  {
    title: "Team Update",
    body: "New announcement posted",
    clickAction: "/announcements"
  }
);

console.log(`Sent to ${result.successful} users, ${result.failed} failed`);
```

## Usage Examples

### Example 1: Register Device on Login

```typescript
// In your login component
const { token, enable } = useNotifications();

useEffect(() => {
  async function registerDevice() {
    const fcmToken = await enable(user.id);
    // Token automatically registered via /api/notifications/register
  }
  
  if (user) {
    registerDevice();
  }
}, [user]);
```

### Example 2: Send Reminder Notification

```typescript
// In reminder service
import { sendNotificationToUser } from "@/lib/firebase/notifications";

async function sendReminderNotification(reminder) {
  await sendNotificationToUser(
    reminder.userId,
    {
      title: reminder.title,
      body: `Reminder: ${reminder.description}`,
      clickAction: `/reminders/${reminder.id}`,
      icon: "/icons/bell.png",
      reminderId: reminder.id
    },
    new Date(reminder.notifyAt) // Schedule for reminder time
  );
}
```

### Example 3: Query Delivery Status

```typescript
import { supabaseAdmin } from "@/lib/supabase/admin";

// Get all deliveries for a notification
const { data: deliveries } = await supabaseAdmin
  .from("notification_deliveries")
  .select(`
    *,
    device:user_devices(browser, device_type),
    notification:notifications(title)
  `)
  .eq("notification_id", notificationId);

// Get failed deliveries
const { data: failed } = await supabaseAdmin
  .from("notification_deliveries")
  .select("*")
  .eq("status", "failed");
```

### Example 4: Cleanup Invalid Devices

```typescript
import { supabaseAdmin } from "@/lib/supabase/admin";

// Delete devices that haven't been used in 90 days
const ninetyDaysAgo = new Date();
ninetyDaysAgo.setDate(ninetyDaysAgo.getDate() - 90);

await supabaseAdmin
  .from("user_devices")
  .delete()
  .eq("is_valid", false)
  .lt("last_used_at", ninetyDaysAgo.toISOString());
```

## Benefits

✅ **Full Audit Trail** - Track every notification and delivery attempt  
✅ **Automatic Token Cleanup** - Invalid tokens are marked automatically  
✅ **Device Management** - See all devices per user with browser/type info  
✅ **Delivery Analytics** - Query success rates, failures, and errors  
✅ **Reminder Integration** - Link notifications to reminder records  
✅ **Error Tracking** - Store detailed error messages for debugging  

## Migration Notes

If you have existing FCM tokens, you can migrate them:

```sql
-- Example migration from old fcm_tokens table (if you had one)
INSERT INTO user_devices (user_id, fcm_token, is_valid, created_at)
SELECT user_id, token, true, created_at
FROM fcm_tokens
ON CONFLICT (fcm_token) DO NOTHING;
```

## Next Steps

1. **Add RLS Policies** - Secure tables with Row Level Security
2. **Create Indexes** - Add indexes on frequently queried columns
3. **Set up Monitoring** - Track notification delivery rates
4. **Analytics Dashboard** - Build UI to view notification stats
