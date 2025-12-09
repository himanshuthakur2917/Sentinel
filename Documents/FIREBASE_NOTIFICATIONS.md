# 🔔 Firebase Notifications with QStash Queue - Complete Guide

This document provides comprehensive documentation for the Firebase Cloud Messaging (FCM) notification system integrated with QStash for reliable queuing and scheduling in the Sentinel application.

## 📋 Table of Contents

- [Architecture Overview](#architecture-overview)
- [Foreground Notifications](#foreground-notifications)
- [Background Notifications](#background-notifications)
- [QStash Queue Integration](#qstash-queue-integration)
- [Setup and Configuration](#setup-and-configuration)
- [Usage Examples](#usage-examples)
- [Testing Guide](#testing-guide)
- [Troubleshooting](#troubleshooting)

---

## Architecture Overview

The notification system uses a hybrid approach combining **Firebase Cloud Messaging (FCM)** for push notifications and **QStash** for reliable queuing and scheduling.

### System Components

```
┌──────────────────────────────────────────────────────────────────┐
│                        CLIENT BROWSER                            │
├──────────────────────────────────────────────────────────────────┤
│                                                                  │
│   React App ──uses──► useNotification Hook ──listens──► onForegroundMessage
│                                                                  │
│   Service Worker ──handles──► Background Messages               │
│                                                                  │
└──────────────────────────────────────────────────────────────────┘
                             │ │
                             │ └──receives FCM token from──┐
                             │                              │
┌────────────────────────────▼──────────────────────────────▼──────┐
│                      FIREBASE SERVICES                           │
├──────────────────────────────────────────────────────────────────┤
│                                                                  │
│   FCM Client SDK ───► Firebase Cloud Messaging ◄─── FCM Admin SDK
│                                │                           │     │
│                                │                           │     │
└────────────────────────────────┼───────────────────────────┼─────┘
                                 │                           ▲
                                 │                           │
                  delivers to    │                    sends via
                  foreground &   │                           │
                  background     │                           │
                                 │                           │
┌────────────────────────────────────────────────────────────┼─────┐
│                      NEXT.JS SERVER                        │     │
├────────────────────────────────────────────────────────────┼─────┤
│                                                            │     │
│   /api/notifications/queue ──enqueues──► QStash Service   │     │
│                                               │             │     │
│                                          schedules         │     │
│                                               │             │     │
│                                               ▼             │     │
│                                          QStash Cloud       │     │
│                                               │             │     │
│                                          triggers           │     │
│                                               │             │     │
│                                               ▼             │     │
│   /api/notifications/send ────────────────────┴─────────────┘     │
│                                                                  │
└──────────────────────────────────────────────────────────────────┘
```

<details>
<summary>View as interactive diagram (Mermaid)</summary>

```mermaid
graph TB
    subgraph Client["Client Browser"]
        A[React App] -->|uses| B[useNotification Hook]
        B -->|listens| C[onForegroundMessage]
        D[Service Worker] -->|handles| E[Background Messages]
    end
    
    subgraph Firebase["Firebase Services"]
        F[FCM Client SDK] -->|token| B
        G[FCM Admin SDK] -->|sends| H[Firebase Cloud Messaging]
    end
    
    subgraph Server["Next.js Server"]
        I[/api/notifications/queue] -->|enqueues| J[QStash Service]
        J -->|schedules| K[QStash Cloud]
        K -->|triggers| L[/api/notifications/send]
        L -->|sends via| G
    end
    
    H -->|delivers| C
    H -->|delivers| E
    
    style A fill:#e1f5ff
    style H fill:#ffd700
    style K fill:#ff9800
```
</details>

### Notification Flow Types

| Flow Type | When Used | Delivery Path | Latency |
|-----------|-----------|---------------|---------|
| **Foreground** | App is open and focused | FCM → Browser → onForegroundMessage | Real-time |
| **Background** | App is closed or unfocused | FCM → Service Worker → System Notification | Real-time |
| **Queued** | Scheduled or delayed notifications | QStash → Webhook → FCM → Device | Scheduled |

---

## Foreground Notifications

Foreground notifications are received when the user has the application **open and active** in their browser.

### How It Works

1. **User grants permission** via the `useNotification` hook
2. **FCM token is generated** and registered with the server
3. **Listener is attached** via `onForegroundMessage()` in the hook
4. **Notification arrives** while tab is active
5. **Callback is triggered** with the notification payload
6. **App handles display** (e.g., show toast, update UI)

### Code Flow

```typescript
// 1. Setup in component
const { granted, enable, token } = useNotifications();

useEffect(() => {
  // 2. Request permission
  if (!granted) {
    enable();
  }
}, []);

// 3. Listener is automatically set up in useNotification.ts
// Lines 21-23:
const off = onForegroundMessage((payload) => {
  console.log("Foreground message", payload);
  // Add your custom handling here:
  // - Show toast notification
  // - Update UI state
  // - Play sound
});
```

### Key Files

- [`useNotification.ts`](file:///d:/Himanshu's%20Space/Sentinel/src/hooks/useNotification.ts#L21-L23) - Foreground message listener setup
- [`messaging.ts`](file:///d:/Himanshu's%20Space/Sentinel/src/lib/firebase/messaging.ts#L25-L29) - `onForegroundMessage` wrapper function

### Customizing Foreground Handling

You can customize how foreground notifications are handled by modifying the callback:

```typescript
// In your component
useEffect(() => {
  const unsubscribe = onForegroundMessage((payload) => {
    // Show a toast notification
    toast.success(payload.notification.title, {
      description: payload.notification.body,
      action: payload.fcmOptions?.link ? {
        label: "View",
        onClick: () => router.push(payload.fcmOptions.link)
      } : undefined
    });
  });

  return () => unsubscribe();
}, []);
```

---

## Background Notifications

Background notifications are delivered when the user is **not actively viewing** the application (tab is hidden, browser minimized, or closed).

### How It Works

1. **Service Worker is registered** (`firebase-messaging-sw.js`)
2. **FCM delivers message** to the service worker
3. **Service Worker receives** via `onBackgroundMessage()` listener
4. **System notification is shown** using `showNotification()` API
5. **User clicks notification** → `notificationclick` event fires
6. **App window opens/focuses** at the specified URL

### Service Worker Architecture

```
Firebase Cloud       Service           Browser          Application
Messaging            Worker            System
    │                  │                  │                  │
    │ Push message     │                  │                  │
    ├─────────────────►│                  │                  │
    │                  │                  │                  │
    │                  │ onBackgroundMessage()              │
    │                  │ triggered        │                  │
    │                  │                  │                  │
    │                  │ showNotification()                 │
    │                  ├─────────────────►│                  │
    │                  │                  │                  │
    │                  │          System notification        │
    │                  │          displayed                 │
    │                  │                  │                  │
    │                  │ ◄─────────────── │                  │
    │                  │ User clicks      │                  │
    │                  │                  │                  │
    │                  │ notificationclick                   │
    │                  │ event            │                  │
    │                  │                  │                  │
    │                  │ Focus/open window                   │
    │                  ├─────────────────────────────────────►│
    │                  │                  │                  │
```

<details>
<summary>View as sequence diagram (Mermaid)</summary>

```mermaid
sequenceDiagram
    participant FCM as Firebase Cloud Messaging
    participant SW as Service Worker
    participant Browser as Browser System
    participant App as Application
    
    FCM->>SW: Push message arrives
    SW->>SW: onBackgroundMessage() triggered
    SW->>Browser: showNotification()
    Browser->>Browser: System notification displayed
    Browser->>SW: User clicks notification
    SW->>SW: notificationclick event
    SW->>App: Focus/open window at URL
```
</details>

### Key Implementation

The service worker is located at [`public/firebase-messaging-sw.js`](file:///d:/Himanshu's%20Space/Sentinel/public/firebase-messaging-sw.js):

**Background Message Handler** (Lines 21-38):
```javascript
messaging.onBackgroundMessage((payload) => {
  const link = payload.fcmOptions?.link || payload.data?.link;
  
  const notificationTitle = payload.notification.title;
  const notificationOptions = {
    body: payload.notification.body,
    icon: "./icons/sentinel-logo.ico",
    data: { url: link },
  };
  
  self.registration.showNotification(notificationTitle, notificationOptions);
});
```

**Click Handler** (Lines 40-68):
```javascript
self.addEventListener("notificationclick", function (event) {
  event.notification.close();
  
  const url = event.notification.data.url;
  
  // Focus existing tab or open new window
  clients.matchAll({ type: "window" })
    .then(function (clientList) {
      for (const client of clientList) {
        if (client.url === url && "focus" in client) {
          return client.focus();
        }
      }
      if (clients.openWindow) {
        return clients.openWindow(url);
      }
    });
});
```

### Customizing Background Notifications

To customize the notification appearance, modify the `notificationOptions` in the service worker:

```javascript
const notificationOptions = {
  body: payload.notification.body,
  icon: "./icons/sentinel-logo.ico",
  badge: "./icons/badge.png",           // Small icon shown in system tray
  image: payload.notification.image,     // Large preview image
  vibrate: [200, 100, 200],              // Vibration pattern
  tag: payload.data?.tag || 'default',   // Groups similar notifications
  renotify: true,                        // Re-alert for same tag
  requireInteraction: false,             // Auto-dismiss or persist
  data: { url: link },
  actions: [                             // Action buttons
    { action: 'view', title: 'View' },
    { action: 'dismiss', title: 'Dismiss' }
  ]
};
```

---

## QStash Queue Integration

QStash provides reliable queuing, scheduling, and delivery guarantees for notifications that don't need to be sent immediately.

### Why Use QStash?

- ⏰ **Schedule notifications** for future delivery
- 🔄 **Automatic retries** with exponential backoff
- 📊 **Delivery guarantees** and monitoring
- 🎯 **Rate limiting** to avoid overwhelming FCM
- 🔐 **Webhook signature verification** for security

### Architecture

```
┌────────────┐      1. Queue         ┌──────────────────────┐
│  Client/   │      Request          │ /api/notifications/  │
│   Server   ├──────────────────────►│       queue          │
└────────────┘                        └──────────┬───────────┘
                                                 │
                                         2. Enqueue
                                                 │
                                                 ▼
                                      ┌──────────────────┐
                                      │ QStash Service   │
                                      └─────────┬────────┘
                                                │
                                    3. Store in Queue
                                                │
                                                ▼
                                      ┌──────────────────┐
                                      │  QStash Cloud    │ ⚡ QUEUE
                                      └─────────┬────────┘
                                                │
                                 4. Scheduled Delivery
                                                │
                                                ▼
                                      ┌──────────────────┐
                                      │ /api/            │
                              ┌───────┤ notifications/   │ ✓ WEBHOOK
                              │       │ send             │
                              │       └─────────┬────────┘
                              │                 │
                    5. Verify Signature   6. Send via FCM
                              │                 │
                              │                 ▼
                              │       ┌──────────────────┐
                              │       │ Firebase Admin   │
                              │       │      SDK         │
                              │       └─────────┬────────┘
                              │                 │
                              │           7. Deliver
                              │                 │
                              │                 ▼
                              │       ┌──────────────────┐
                              └──────►│  User Device     │ 📱 DEVICE
                                      └──────────────────┘
```

<details>
<summary>View as flow diagram (Mermaid)</summary>

```mermaid
graph LR
    A[Client/Server] -->|1. Queue Request| B[/api/notifications/queue]
    B -->|2. Enqueue| C[QStash Service]
    C -->|3. Store in Queue| D[QStash Cloud]
    D -->|4. Scheduled Delivery| E[/api/notifications/send]
    E -->|5. Verify Signature| E
    E -->|6. Send via FCM| F[Firebase Admin SDK]
    F -->|7. Deliver| G[User Device]
    
    style D fill:#ff9800
    style E fill:#4caf50
    style G fill:#e1f5ff
```
</details>

### Key Components

#### 1. QStash Service ([`qstash.ts`](file:///d:/Himanshu's%20Space/Sentinel/src/lib/firebase/qstash.ts))

Handles communication with QStash:

```typescript
// Enqueue notification for immediate delivery
export async function enqueueNotification(notificationData: QueuedNotificationPayload)

// Schedule notification for future delivery
export async function scheduleNotification(tokens, payload, scheduledTime)

// Batch enqueue multiple notifications
export async function batchEnqueueNotifications(notifications)
```

#### 2. Queue API Endpoint ([`/api/notifications/queue`](file:///d:/Himanshu's%20Space/Sentinel/src/app/api/notifications/queue/route.ts))

Receives queue requests from clients:

```typescript
POST /api/notifications/queue
{
  "tokens": ["device-token-1", "device-token-2"],
  "title": "Meeting Reminder",
  "bodyText": "Your meeting starts in 5 minutes",
  "scheduledTime": "2025-12-02T20:00:00Z",  // Optional
  "clickAction": "/meetings/123",
  "icon": "/icons/meeting.png",
  "data": { "meetingId": "123" }
}
```

#### 3. Webhook Receiver ([`/api/notifications/send`](file:///d:/Himanshu's%20Space/Sentinel/src/app/api/notifications/send/route.ts))

QStash calls this endpoint to trigger actual notification delivery:

- ✅ **Verifies QStash signature** for security
- 📤 **Sends via Firebase FCM** using `sendToTokens()`
- 📝 **Logs delivery results** (success/failure counts)
- 🔁 **Handles retries** automatically via QStash

---

## Setup and Configuration

### Environment Variables

Add these to your `.env` file:

```bash
# Firebase Client (Public)
NEXT_PUBLIC_FIREBASE_API_KEY=your-api-key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your-project-id
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your-sender-id
NEXT_PUBLIC_FIREBASE_APP_ID=your-app-id
NEXT_PUBLIC_FIREBASE_FCM_VAPID_KEY=your-vapid-key

# Firebase Admin (Server-side only)
FIREBASE_SERVICE_ACCOUNT={"type":"service_account","project_id":"..."}

# QStash Configuration
QSTASH_URL=https://qstash.upstash.io
QSTASH_TOKEN=your-qstash-token
QSTASH_CURRENT_SIGNING_KEY=your-signing-key
QSTASH_NEXT_SIGNING_KEY=your-next-signing-key

# Application URL (for webhooks)
NEXT_PUBLIC_APP_URL=https://yourdomain.com
```

### Getting Credentials

#### Firebase Setup

1. **Go to** [Firebase Console](https://console.firebase.google.com)
2. **Select your project** → Project Settings
3. **Generate VAPID key**:
   - Cloud Messaging tab → Web Push certificates
   - Click "Generate key pair"
4. **Download Service Account**:
   - Service accounts tab
   - Generate new private key (JSON)
   - Copy content to `FIREBASE_SERVICE_ACCOUNT`

#### QStash Setup

1. **Go to** [Upstash Console](https://console.upstash.com/qstash)
2. **Create QStash instance** (if not exists)
3. **Copy credentials**:
   - Token → `QSTASH_TOKEN`
   - Signing Keys → `QSTASH_CURRENT_SIGNING_KEY` and `QSTASH_NEXT_SIGNING_KEY`

---

## Usage Examples

### Example 1: Send Immediate Notification

```typescript
import { sendToTokens } from "@/lib/firebase/fcm";

// Send to specific devices
await sendToTokens(
  ["token1", "token2"],
  {
    title: "New Message",
    body: "You have a new message from Sarah",
    icon: "/icons/message.png",
    clickAction: "/messages/123",
    data: { messageId: "123" }
  }
);
```

### Example 2: Queue Scheduled Notification

```typescript
import { queueNotification } from "@/lib/firebase/fcm";

// Schedule for 1 hour from now
const scheduledTime = new Date(Date.now() + 60 * 60 * 1000);

await queueNotification(
  ["user-token"],
  {
    title: "Reminder: Team Meeting",
    body: "Your team standup starts in 5 minutes",
    clickAction: "/meetings/today"
  },
  scheduledTime
);
```

### Example 3: Using the Hook in React

```typescript
'use client';

import useNotifications from "@/hooks/useNotification";
import { useEffect } from "react";

export default function NotificationDemo() {
  const { granted, enable, queueNotification, sendImmediate } = useNotifications();

  // Request permission on mount
  useEffect(() => {
    if (granted === null) {
      enable();
    }
  }, [granted, enable]);

  // Queue a notification
  const scheduleReminder = async () => {
    const scheduledTime = new Date(Date.now() + 10000); // 10 seconds
    
    await queueNotification(
      "Test Notification",
      "This was scheduled 10 seconds ago",
      scheduledTime,
      {
        icon: "/icons/bell.png",
        clickAction: "/dashboard"
      }
    );
  };

  // Send immediate (foreground only)
  const sendNow = () => {
    sendImmediate("Instant Notification", "This appears immediately");
  };

  return (
    <div>
      <button onClick={scheduleReminder}>Schedule Notification</button>
      <button onClick={sendNow}>Send Immediate</button>
    </div>
  );
}
```

### Example 4: Sending from API Route

```typescript
// app/api/reminders/send/route.ts
import { NextRequest, NextResponse } from "next/server";
import { queueNotification } from "@/lib/firebase/fcm";

export async function POST(req: NextRequest) {
  const { userId, reminderTime, title, message } = await req.json();
  
  // Get user's FCM tokens from database
  const tokens = await getUserTokens(userId);
  
  // Queue the reminder
  const messageId = await queueNotification(
    tokens,
    {
      title,
      body: message,
      clickAction: `/reminders`,
      data: { userId }
    },
    new Date(reminderTime)
  );
  
  return NextResponse.json({ success: true, messageId });
}
```

---

## Testing Guide

### Prerequisites

- ✅ Firebase project configured
- ✅ QStash account set up
- ✅ Environment variables configured
- ✅ HTTPS enabled (required for notifications)

> [!TIP]
> For local development, you can use tools like [ngrok](https://ngrok.com/) or [localtunnel](https://localtunnel.me/) to create HTTPS tunnels.

### Test 1: Foreground Notifications

**Objective**: Verify foreground message handling

**Steps**:
1. Open application in browser
2. Grant notification permission when prompted
3. **Keep the tab active and focused**
4. Open browser DevTools → Console
5. Send a test notification via Firebase Console:
   - Go to Firebase Console → Cloud Messaging → Send test message
   - Enter your FCM token (visible in localStorage: `fcmToken`)
   - Add title and body
   - Click "Test"

**Expected Result**:
- Console log: `"Foreground message"` with payload object
- No system notification appears (handled in-app)
- Custom UI can be triggered from the callback

---

### Test 2: Background Notifications

**Objective**: Verify background message handling via service worker

**Steps**:
1. Open application in browser
2. Grant notification permission
3. **Switch to a different tab or minimize the browser**
4. Send test notification via Firebase Console (same as Test 1)

**Expected Result**:
- System notification appears with title, body, and icon
- Clicking notification opens/focuses the app
- DevTools → Application → Service Workers shows active worker
- Service worker console shows: `"Received background message"`

**Debug Service Worker**:
1. Open DevTools → Application → Service Workers
2. Click on source file (`firebase-messaging-sw.js`)
3. Add breakpoints in `onBackgroundMessage` handler
4. Send test notification
5. Inspect payload and notification options

---

### Test 3: QStash Queue Flow

**Objective**: Verify end-to-end QStash queuing and delivery

**Setup**:
```bash
# Install curl or use Postman/Insomnia
```

**Steps**:

1. **Queue a notification** (immediate delivery):
```bash
curl -X POST http://localhost:3000/api/notifications/queue \
  -H "Content-Type: application/json" \
  -H "x-user-id: test-user" \
  -d '{
    "tokens": ["YOUR_FCM_TOKEN"],
    "title": "QStash Test",
    "bodyText": "Testing QStash queue",
    "clickAction": "/dashboard"
  }'
```

**Expected Response**:
```json
{
  "success": true,
  "messageId": "msg_abc123",
  "message": "Notification queued for immediate delivery"
}
```

2. **Monitor QStash Dashboard**:
   - Go to [Upstash Console → QStash → Messages](https://console.upstash.com/qstash)
   - Verify message appears in queue
   - Check delivery status

3. **Verify webhook was called**:
   - Check server logs for `[QStash Webhook]` entries
   - Should show: "Sending notification to 1 token(s)"
   - Should show: "Success: 1, Failed: 0"

4. **Check notification delivery**:
   - Notification should appear on device
   - Clicking should navigate to `/dashboard`

---

### Test 4: Scheduled Notifications

**Objective**: Test delayed notification delivery

**Steps**:

1. **Schedule notification for 30 seconds in the future**:
```bash
curl -X POST http://localhost:3000/api/notifications/queue \
  -H "Content-Type: application/json" \
  -H "x-user-id: test-user" \
  -d "{
    \"tokens\": [\"YOUR_FCM_TOKEN\"],
    \"title\": \"Scheduled Test\",
    \"bodyText\": \"This was scheduled 30 seconds ago\",
    \"scheduledTime\": \"$(date -u -d '+30 seconds' +'%Y-%m-%dT%H:%M:%SZ')\"
  }"
```

2. **Wait 30 seconds**
3. **Notification should arrive** at the scheduled time

**Monitor**:
- QStash Dashboard shows "Scheduled" status
- After 30s, status changes to "Delivered"
- Server logs show webhook trigger at correct time

---

### Test 5: Service Worker Lifecycle

**Objective**: Verify service worker persists and handles notifications correctly

**Steps**:

1. **Register service worker**:
   - Open app → Grant permission
   - DevTools → Application → Service Workers
   - Verify `firebase-messaging-sw.js` is "Activated and running"

2. **Test persistence**:
   - Close all app tabs
   - Service worker should remain registered
   - Send background notification
   - Notification should still appear

3. **Test updates**:
   - Modify `firebase-messaging-sw.js`
   - Reload page
   - Click "Update" in Service Workers panel if needed
   - Verify new version is active

---

## Troubleshooting

### Common Issues

#### ❌ Issue: "Notification permission denied"

**Cause**: User clicked "Block" on permission prompt

**Solution**:
1. Click padlock icon in browser address bar
2. Reset notification permission
3. Reload page and request permission again

---

#### ❌ Issue: No foreground notifications received

**Cause**: Listener not properly attached

**Debug**:
```typescript
// Check if listener is set up
useEffect(() => {
  const unsubscribe = onForegroundMessage((payload) => {
    console.log("✅ Listener is working", payload);
  });
  
  return () => {
    console.log("🔴 Listener unsubscribed");
    unsubscribe();
  };
}, []);
```

**Solution**:
- Ensure `useNotification` hook is called in component
- Check browser console for errors
- Verify FCM token is generated (check `localStorage.fcmToken`)

---

#### ❌ Issue: Service worker not receiving background messages

**Cause**: Service worker not registered or inactive

**Debug Steps**:
1. Open DevTools → Application → Service Workers
2. Check registration status
3. Look for errors in service worker source
4. Verify Firebase config matches environment variables

**Solution**:
```javascript
// In firebase-messaging-sw.js, verify config:
const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  // ... ensure all values match .env file
};

// Add debug logging
messaging.onBackgroundMessage((payload) => {
  console.log("[SW Debug] Received:", payload);
  // ... rest of handler
});
```

---

#### ❌ Issue: QStash webhook returns 401 Unauthorized

**Cause**: Signature verification failing

**Debug**:
```typescript
// In /api/notifications/send/route.ts
// Temporarily disable verification (DEVELOPMENT ONLY!)
async function handler(req: NextRequest) {
  console.log("🔍 Headers:", Object.fromEntries(req.headers));
  console.log("🔍 Body:", await req.json());
  // ... rest of handler
}

// Remove verification wrapper temporarily:
export const POST = handler; // Instead of verifySignatureAppRouter(handler)
```

**Solution**:
- Verify `QSTASH_CURRENT_SIGNING_KEY` is correct
- Check QStash dashboard for webhook delivery logs
- Ensure `NEXT_PUBLIC_APP_URL` is accessible from internet (use ngrok for local dev)

---

#### ❌ Issue: Scheduled notifications not sending

**Cause**: Webhook URL unreachable or time calculation error

**Debug**:
```typescript
// Test time calculation
const scheduledTime = new Date(yourTimestamp);
const delayInSeconds = Math.floor((scheduledTime.getTime() - Date.now()) / 1000);
console.log("Delay in seconds:", delayInSeconds);
// Should be positive number
```

**Solution**:
- Verify `NEXT_PUBLIC_APP_URL` in .env is correct
- Check QStash dashboard for failed deliveries
- Ensure webhook endpoint is publicly accessible
- Verify time calculations are correct (UTC vs local time)

---

#### ❌ Issue: FCM error "mismatched-credential"

**Cause**: Service account credentials don't match project

**Solution**:
1. Download fresh service account JSON from Firebase Console
2. Verify `project_id` matches your Firebase project
3. Update `FIREBASE_SERVICE_ACCOUNT` environment variable
4. Restart dev server

---

### Debug Checklist

When notifications aren't working, check:

- [ ] Notification permission granted in browser
- [ ] FCM token successfully generated (check console/storage)
- [ ] Service worker registered and active
- [ ] Environment variables all set correctly
- [ ] Firebase config matches between client and service worker
- [ ] HTTPS enabled (required for notifications)
- [ ] Network requests succeeding (check Network tab)
- [ ] QStash webhook endpoint publicly accessible
- [ ] Server logs showing expected behavior

---

## Additional Resources

- 📚 [Firebase Cloud Messaging Documentation](https://firebase.google.com/docs/cloud-messaging)
- 📚 [Web Push Notifications Guide](https://web.dev/push-notifications-overview/)
- 📚 [QStash Documentation](https://docs.upstash.com/qstash)
- 📚 [Service Workers API](https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API)

---

## Summary

This notification system provides:

✅ **Real-time foreground notifications** for active users  
✅ **Background system notifications** via service worker  
✅ **Reliable queuing** with QStash for scheduled delivery  
✅ **Automatic retries** and delivery guarantees  
✅ **Webhook security** with signature verification  

Use foreground/background for immediate notifications, and QStash queue for scheduled reminders and guaranteed delivery.
