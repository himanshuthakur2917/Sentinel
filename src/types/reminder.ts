// types/reminder.ts

export type Priority = 'low' | 'medium' | 'high' | 'urgent';
export type Status = 'pending' | 'in_progress' | 'completed' | 'cancelled';

// Data structure for creating/updating reminders
export interface ReminderData {
  title: string;
  description?: string;
  due_date?: string; // ISO timestamp e.g., '2024-01-15T10:30:00Z'
  priority?: Priority;
  status?: Status;
  recurrence_rule?: string; // e.g., 'daily', 'weekly', 'monthly', or cron expression
  location_name?: string;
  location_lat?: number;
  location_lng?: number;
  location_radius?: number;
  assigned_to?: string; // UUID reference to user
  tags?: string[];
  ai_context?: Record<string, unknown>;
  ai_score?: number;
}

// Full reminder as returned from Supabase
export interface Reminder {
  id: string; // UUID
  user_id: string; // UUID
  organization_id?: string; // UUID
  title: string;
  description?: string;
  status?: Status;
  priority?: Priority;
  due_date?: string; // timestamptz
  completed_at?: string; // timestamptz
  recurrence_rule?: string;
  location_name?: string;
  location_lat?: number;
  location_lng?: number;
  location_radius?: number;
  assigned_to?: string; // UUID
  tags?: string[];
  ai_context?: Record<string, unknown>; // jsonb
  ai_score?: number;
  created_by?: string; // UUID
  created_at: string; // timestamp
  updated_at: string; // timestamp
}

// Helper type for partial updates
export type ReminderUpdate = Partial<ReminderData> & {
  completed_at?: string | null;
};