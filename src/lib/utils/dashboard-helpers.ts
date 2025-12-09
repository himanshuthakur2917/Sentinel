import { Reminder } from "@/types/reminder";

/**
 * Get formatted date string for today
 * Example: "Monday, December 3, 2025"
 */
export function getTodayFormatted(): string {
  const today = new Date();
  const options: Intl.DateTimeFormatOptions = {
    weekday: "long",
    month: "long",
    day: "numeric",
  };
  return `${today.toLocaleDateString(
    "en-US",
    options
  )}, ${today.getFullYear()}`;
}

/**
 * Get time-based salutation
 * Returns: "Good morning", "Good afternoon", or "Good evening"
 */
export function getSalutation(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

/**
 * Check if reminder is completed
 */
export function isCompleted(reminder: Reminder): boolean {
  return !!reminder.completed_at;
}

/**
 * Check if reminder is urgent priority
 */
export function isUrgent(reminder: Reminder): boolean {
  return reminder.priority === "high" || reminder.priority === "urgent";
}

/**
 * Check if date is today
 */
export function isToday(dateStr: string | undefined | null): boolean {
  if (!dateStr) return false;
  const date = new Date(dateStr);
  const today = new Date();
  return date.toDateString() === today.toDateString();
}

/**
 * Check if date is in the future (after today)
 */
export function isUpcoming(dateStr: string | undefined | null): boolean {
  if (!dateStr) return false;
  const date = new Date(dateStr);
  const today = new Date();
  today.setHours(23, 59, 59, 999);
  return date > today;
}

/**
 * Check if date is today, past, or no date
 */
export function isTodayOrPastOrNoDate(
  dateStr: string | undefined | null
): boolean {
  if (!dateStr) return true;
  const date = new Date(dateStr);
  const today = new Date();
  today.setHours(23, 59, 59, 999);
  return date <= today;
}

/**
 * Format time from ISO string
 * Returns: "2:00 PM" or null
 */
export function formatTime(dateStr: string | undefined | null): string | null {
  if (!dateStr) return null;
  return new Date(dateStr).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}

/**
 * Format date from ISO string
 * Returns: "12/3/2025" or "No date"
 */
export function formatDate(dateStr: string | undefined | null): string {
  if (!dateStr) return "No date";
  return new Date(dateStr).toLocaleDateString();
}
