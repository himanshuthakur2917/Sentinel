import { Reminder } from "@/types/reminder";
import {
  isCompleted,
  isUrgent,
  isUpcoming,
  isTodayOrPastOrNoDate,
} from "./dashboard-helpers";

/**
 * Filter reminders by category for dashboard display
 */
export function filterRemindersByCategory(reminders: Reminder[]) {
  const urgentTasks = reminders.filter(
    (r) => isUrgent(r) && !isCompleted(r) && isTodayOrPastOrNoDate(r.due_date)
  );

  const todayTasks = reminders.filter(
    (r) => !isUrgent(r) && isTodayOrPastOrNoDate(r.due_date)
  );

  const upcomingTasks = reminders.filter(
    (r) => !isCompleted(r) && isUpcoming(r.due_date)
  );

  const completedTasks = reminders.filter((r) => isCompleted(r));

  return {
    urgentTasks,
    todayTasks,
    upcomingTasks,
    completedTasks,
  };
}
