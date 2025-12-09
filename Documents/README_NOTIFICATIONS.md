# 🔔 Notification System Documentation

This document explains the current structure of the notification system in Sentinel and outlines what is needed to make it production-ready.

## 🚀 Current Architecture

The system uses a combination of **Web Push API**, **Supabase**, and **Upstash Redis** to handle notifications.

### **1. Components**

- **Client-Side (`src/hooks/useWebPush.ts`)**:
  - Handles browser permission requests.
  - Subscribes the user to push notifications using the browser's `PushManager`.
  - Sends the subscription object to the backend.

- **Server-Side (`src/lib/notifications/`)**:
  - `pushService.ts`: Uses the `web-push` library to send actual notifications. It retrieves subscriptions from the `push_subscriptions` table in Supabase.
  - `notificationQueue.ts`: Implements a job queue using **Upstash Redis** to handle high volumes of notifications asynchronously.
  - `router.ts`: Likely routes notifications to different channels (Email, WhatsApp, Push).

### **2. How to Use It**

#### **Step 1: Client Subscription**
Use the `NotificationPermission` component or `useWebPush` hook in your React components to get user permission.

```tsx
import { NotificationPermission } from '@/components/NotificationPermission';

export default function Page() {
  return (
    <div>
      <h1>Enable Notifications</h1>
      <NotificationPermission />
    </div>
  );
}
```

#### **Step 2: Sending a Notification**
You can send a notification directly or queue it.

**Direct Send (Immediate):**
```typescript
import { sendWebPushToUser } from '@/lib/notifications/pushService';

await sendWebPushToUser('user-uuid', {
  title: 'Hello!',
  body: 'This is a test notification',
});
```

**Queued Send (Recommended for Production):**
```typescript
import { enqueueNotification } from '@/lib/notifications/notificationQueue';

await enqueueNotification({
  reminderId: '123',
  userId: 'user-uuid',
  channels: ['push'],
  triggerAt: new Date().toISOString(),
});
```

---

## ⚠️ Missing for Production

While the core logic is present, several key pieces are missing for a robust production system:

### **1. Queue Worker (CRITICAL)**
You have `enqueueNotification` and `dequeueBatch` in `notificationQueue.ts`, but **there is no active worker processing the queue**.
- **What's missing**: A background process (e.g., a Vercel Cron Job, a separate Node.js worker, or a serverless function) that periodically calls `dequeueBatch()` and processes the jobs.
- **Fix**: Create a Vercel Cron function (e.g., `app/api/cron/process-notifications/route.ts`) that runs every minute to process the queue.

### **2. Retry Logic**
- **Current**: If sending fails, the error is caught, but the notification is lost (except for 410/404 errors which correctly remove invalid subscriptions).
- **Fix**: Implement a "dead letter queue" or a retry mechanism with exponential backoff for transient errors (e.g., network issues).

### **3. User Preferences**
- **Current**: Users are either subscribed or not.
- **Fix**: Add a `notification_preferences` table to allow users to:
  - Opt-out of specific notification types (Marketing vs. Security).
  - Set "Quiet Hours" (e.g., don't disturb between 10 PM - 8 AM).

### **4. Analytics**
- **Current**: No tracking of delivery success or click-through rates.
- **Fix**: Update the `notification_logs` table to track:
  - `delivered_at`
  - `clicked_at` (requires handling the `notificationclick` event in the Service Worker).

### **5. Security**
- **Current**: The `/api/push/subscribe` endpoint should be protected to ensure users can only register their own devices.
- **Fix**: Ensure robust RLS (Row Level Security) policies on the Supabase `push_subscriptions` table.

---

## 🛠 Recommended Next Steps

1.  **Implement the Queue Worker**: Create an API route that calls `dequeueBatch` and processes jobs, then set it up as a Cron Job.
2.  **Add Preferences**: Create a settings page for users to toggle notification types.
3.  **Test**: Verify the flow from "Click Enable" -> "Queue Job" -> "Worker Processes" -> "Notification Received".
