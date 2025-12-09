export enum NotificationType {
  REMINDER_CREATED = 'reminder_created',
  REMINDER_TRIGGERED = 'reminder_triggered',
  REMINDER_UPDATED = 'reminder_updated',
  REMINDER_DELETED = 'reminder_deleted',
  REMINDER_COMPLETED = 'reminder_completed',
  REMINDER_ASSIGNED = 'reminder_assigned',
}

export interface NotificationQueueItem {
  id: string;
  reminder_id?: string;
  user_id: string;
  fcm_token: string;
  title: string;
  body: string;
  notification_type: string;
  scheduled_for: string;
  priority: number;
  status: 'pending' | 'processing' | 'sent' | 'failed';
  retry_count: number;
  max_retries: number;
  data?: Record<string, any>;
  error_message?: string;
  sent_at?: string;
  created_at: string;
}