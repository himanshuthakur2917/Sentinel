import React, { useState, useEffect, useMemo } from "react";
import { TrendingUp, Zap, Target, ChevronRight, Voicemail, Mic } from "lucide-react";
import { useLoading } from "@/context/LoadingContext";
import { Button } from "../ui/button";
import CreateVoiceInputReminderModal from "../create-voice-input";
import { QuickCreateWizard } from "../quick-create-wizard";
import { useAuth } from "@/context/AuthContext";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import TaskBlock from "../reminders/reminder-task-block";
import { useReminderStore } from "@/store/reminderStore";
import {
  getTodayFormatted,
  getSalutation,
  isCompleted,
  formatTime,
} from "@/lib/utils/dashboard-helpers";
import { filterRemindersByCategory } from "@/lib/utils/reminder-filters";

const DashboardHome = () => {
  // Use Zustand store for reminders state
  const reminders = useReminderStore((state) => state.reminders);
  const fetchReminders = useReminderStore((state) => state.fetchReminders);
  const toggleReminderStatus = useReminderStore(
    (state) => state.toggleReminderStatus
  );
  const error = useReminderStore((state) => state.error);

  // global loading handled by LoadingContext
  const { show, hide } = useLoading();
  const [open, setOpen] = useState(false);
  const [wizardOpen, setWizardOpen] = useState(false);
  const { user } = useAuth();
  const name = user?.user_metadata?.first_name ?? "there";

  const router = useRouter();

  const supabase = useMemo(() => createClient(), []);

  useEffect(() => {
    if (!user) return;

    // Fetch reminders using the store
    const loadReminders = async () => {
      show();
      await fetchReminders(user.id);
      hide();
    };

    loadReminders();

    // Keep Supabase realtime subscription for live updates
    const channel = supabase
      .channel("reminders-changes")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "reminders",
          filter: `user_id=eq.${user.id}`,
        },
        () => {
          // Re-fetch reminders on any change to keep store in sync
          fetchReminders(user.id);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, supabase, show, hide, fetchReminders]);

  const markComplete = async (id: string) => {
    if (!user) return;
    show();
    await toggleReminderStatus(id, user.id);
    hide();
  };

  // Filter reminders into sections
  const { urgentTasks, todayTasks, upcomingTasks, completedTasks } =
    filterRemindersByCategory(reminders);

  // Global loading overlay handles loading states now

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-7xl mx-auto">
        {error && (
          <div className="mb-4 p-4 bg-destructive/10 text-destructive rounded-lg">
            {error}
          </div>
        )}
           <div className="flex justify-between mb-5 items-center">
            <div className="space-y-1">
              <h1 className="text-3xl font-bold text-foreground">
                {`${getSalutation()}, ${name}!`}
              </h1>
              <p className="text-muted-foreground">{getTodayFormatted()}</p>
            </div>

            <div className="flex gap-3">
              <Button variant="default" onClick={() => setOpen(true)}>
                <Mic/> Voice Input
              </Button>
            </div>
           </div>

        {open && (
              <CreateVoiceInputReminderModal
                openMainDialog={open}
                setOpenMainDialog={setOpen}
              />
            )}
            <QuickCreateWizard
              open={wizardOpen}
              onOpenChange={setWizardOpen}
              onSuccess={async () => {
                if (user) {
                  show();
                  await fetchReminders(user.id);
                  hide();
                }
              }}
            />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">

            {/* Today Section */}
            <div className="space-y-3 bg-card border border-border rounded-lg p-4 text-center text-muted-foreground">
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-foreground">
                  Today
                </span>
                <span className="text-xs bg-card-foreground/5 border px-1 rounded-[5px] border-border text-muted-foreground ">
                  {todayTasks.length}{" "}
                </span>
              </div>
              {todayTasks.length === 0 ? (
                <div className="bg-card  p-4 text-center text-muted-foreground">
                  No tasks for today
                </div>
              ) : (
                todayTasks.map((task) => (
                  <TaskBlock
                    key={task.id}
                    taskId={task.id}
                    markComplete={markComplete}
                    variant="today"
                    taskDesc={task.description || ""}
                    taskTitle={task.title}
                    taskDate={task.due_date!}
                    taskPriority={task.priority!}
                    taskStatus={task.status!}
                    taskCompleted={isCompleted(task)}
                  />
                ))
              )}
            </div>

            {/* Upcoming Section */}
            <div className="space-y-3 bg-card border border-border rounded-lg p-4  text-muted-foreground">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-foreground">
                    Upcoming
                  </span>
                  <span className="text-xs bg-card-foreground/5 border px-1 rounded-[5px] border-border text-muted-foreground ">
                    {upcomingTasks.length}
                  </span>
                </div>
                <button
                  className="text-xs text-primary cursor-pointer flex items-center gap-1"
                  onClick={() => {
                    router.push("/dashboard/reminders");
                  }}
                >
                  View All <ChevronRight className="w-3 h-3" />
                </button>
              </div>
              <div className="bg-card p-4 space-y-2">
                {upcomingTasks.length === 0 ? (
                  <p className="text-center text-muted-foreground">
                    No upcoming tasks
                  </p>
                ) : (
                  upcomingTasks
                    .slice(0, 5)
                    .map((task) => (
                      <TaskBlock
                        key={task.id}
                        taskId={task.id}
                        variant="upcoming"
                        taskDesc={task.description || ""}
                        taskTitle={task.title}
                        taskDate={task.due_date!}
                        taskPriority={task.priority!}
                        taskStatus={task.status!}
                      />
                    ))
                )}
              </div>
            </div>

            {/* Completed Section */}
            <div className="space-y-3 bg-card border border-border rounded-lg p-4 ">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-foreground">
                    Completed
                  </span>
                  <span className="text-xs bg-card-foreground/5 border px-1 rounded-[5px] border-border text-muted-foreground ">
                    {completedTasks.length}
                  </span>
                </div>
                <button
                  className="text-xs flex items-center gap-1 cursor-pointer text-primary"
                  onClick={() => {
                    router.push("/dashboard/reminders");
                  }}
                >
                  Show All <ChevronRight className="w-3 h-3" />
                </button>
              </div>
              <div className="space-y-2">
                {completedTasks.length === 0 ? (
                  <p className=" p-4 text-center text-muted-foreground">
                    No completed tasks yet
                  </p>
                ) : (
                  completedTasks.slice(0, 5).map((task) => (
                    <div
                      key={task.id}
                      className="flex items-center gap-2 py-2 text-muted-foreground"
                    >
                      <span className="text-sm line-through">
                        ✓ {task.title}
                      </span>
                      {task.completed_at && (
                        <span className="text-xs">
                          • {formatTime(task.completed_at)}
                        </span>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* AI Insights Panel */}
          <div className="space-y-6">
            <div className="bg-card border border-border rounded-lg p-5 space-y-4">
              <div className="flex items-center gap-2">
                <Zap className="w-5 h-5 text-yellow-500" />
                <h2 className="text-sm font-semibold text-foreground">
                  AI INSIGHTS
                </h2>
              </div>
              <div className="space-y-3">
                <h3 className="text-xs font-medium text-muted-foreground">
                  💡 Smart Suggestions
                </h3>
                <p className="text-sm text-muted-foreground">
                  Add more reminders to get personalized suggestions.
                </p>
              </div>
            </div>

            <div className="bg-card border border-border rounded-lg p-5 space-y-4">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-green-500" />
                <h2 className="text-sm font-semibold text-foreground">
                  PRODUCTIVITY
                </h2>
              </div>
              <div className="space-y-3">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs text-muted-foreground">
                      Completion Rate
                    </span>
                    <span className="text-lg font-bold text-foreground">
                      {reminders.length > 0
                        ? Math.round(
                            (completedTasks.length / reminders.length) * 100
                          )
                        : 0}
                      %
                    </span>
                  </div>
                  <div className="w-full bg-secondary rounded-full h-2">
                    <div
                      className="bg-primary h-2 rounded-full transition-all"
                      style={{
                        width: `${
                          reminders.length > 0
                            ? (completedTasks.length / reminders.length) * 100
                            : 0
                        }%`,
                      }}
                    />
                  </div>
                </div>
                <p className="text-xs text-muted-foreground">
                  {completedTasks.length} of {reminders.length} tasks completed
                </p>
              </div>
            </div>

            <div className="bg-card border border-border rounded-lg p-5 space-y-4">
              <div className="flex items-center gap-2">
                <Target className="w-5 h-5 text-blue-500" />
                <h2 className="text-sm font-semibold text-foreground">
                  SUMMARY
                </h2>
              </div>
              <ul className="space-y-2 text-sm list-disc px-2">
                <li className="text-muted-foreground">
                  Urgent: {urgentTasks.length}
                </li>
                <li className="text-muted-foreground">
                  Today: {todayTasks.length}
                </li>
                <li className="text-muted-foreground">
                  Upcoming: {upcomingTasks.length}
                </li>
                <li className="text-muted-foreground">
                  Completed: {completedTasks.length}
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DashboardHome;
