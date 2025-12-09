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
  id: string;
  user_id: string | null;
  organization_id: string | null;
  title: string;
  description: string | null;
  status: ReminderStatus
  priority: ReminderPriority
  due_date: string | null;
  completed_at: string | null;
  recurrence_rule: string | null;
  location_name: string | null;
  location_lat: number | null;
  location_lng: number | null;
  location_radius: number;
  assigned_to: string[] | null;
  tags: string[] | null;
  ai_context: any;
  ai_score: number | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
  timezone: string;
  next_trigger_at: string | null;
  last_triggered_at: string | null;
  channels: string[];
}

export enum ReminderPriority {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
  URGENT = 'urgent'
}

export enum ReminderStatus {
  PENDING = 'pending',
  IN_PROGRESS = 'in_progress',
  COMPLETED = 'completed',
  CANCELLED = 'cancelled'
}

export interface ReminderTaskBlockProps {
  variant?: string;
  markComplete?: (taskId: string) => void;
  setTaskStatus?: (taskId: string) => void;
  taskId: string;
  taskDesc?: string;
  taskTitle: string;
  taskDate: string;
  taskPriority: ReminderPriority;
  taskStatus: ReminderStatus;
  taskCompleted?: boolean;
}

// Helper type for partial updates
export type ReminderUpdate = Partial<ReminderData> & {
  completed_at?: string | null;
};