import React, { useState, useEffect, useMemo } from "react";
import {
    Clock,
    TrendingUp,
    Zap,
    Target,
    Users,
    MapPin,
    ChevronRight,
} from "lucide-react";
import { useLoading } from "@/context/LoadingContext";
import { Button } from "../ui/button";
import { Reminder } from "@/types/reminder";
import CreateVoiceInputReminderModal from "../create-voice-input";
import { useAuth } from "@/context/AuthContext";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";

const DashboardHome = () => {
    const [reminders, setReminders] = useState<Reminder[]>([]);
    // global loading handled by LoadingContext
    const { show, hide } = useLoading();
    const [error, setError] = useState<string | null>(null);
    const [open, setOpen] = useState(false);
    const { user } = useAuth();
    const name = user?.user_metadata?.full_name?.split(" ")[0] ?? "there";

    const router = useRouter()

    const supabase = useMemo(() => createClient(), []);

    useEffect(() => {
        if (!user) return;

        const fetchReminders = async () => {
            try {
                show();
                setError(null);

                const { data, error: fetchError } = await supabase
                    .from("reminders")
                    .select("*")
                    .eq("user_id", user.id)
                    .order("created_at", { ascending: false });

                if (fetchError) throw fetchError;
                setReminders(data || []);
            } catch (err) {
                console.error("Error fetching reminders:", err);
                setError("Failed to load reminders");
            } finally {
                hide();
            }
        };

        fetchReminders();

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
                (payload) => {
                    if (payload.eventType === "INSERT") {
                        setReminders((prev) => [payload.new as Reminder, ...prev]);
                    } else if (payload.eventType === "UPDATE") {
                        setReminders((prev) =>
                            prev.map((r) =>
                                r.id === payload.new.id ? (payload.new as Reminder) : r
                            )
                        );
                    } else if (payload.eventType === "DELETE") {
                        setReminders((prev) =>
                            prev.filter((r) => r.id !== payload.old.id)
                        );
                    }
                }
            )
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, [user, supabase, show, hide]);

    const updateReminder = async (id: string, updates: Partial<Reminder>) => {
        try {
            show();
            const { error: updateError } = await supabase
                .from("reminders")
                .update(updates)
                .eq("id", id);
            if (updateError) throw updateError;
        } catch (err) {
            console.error("Error updating reminder:", err);
        } finally { hide(); }
    };

    const markComplete = async (id: string) => {
        await updateReminder(id, { 
            completed_at: new Date().toISOString(),
            status: "completed"
        });
    };

    // Helper functions
    const getTodayFormatted = () => {
        const today = new Date();
        const options: Intl.DateTimeFormatOptions = {
            weekday: "long",
            month: "long",
            day: "numeric",
        };
        return `${today.toLocaleDateString("en-US", options)}, ${today.getFullYear()}`;
    };

    const getSalutation = () => {
        const hour = new Date().getHours();
        if (hour < 12) return "Good morning";
        if (hour < 18) return "Good afternoon";
        return "Good evening";
    };

    // Date helper functions using due_date field
    const isCompleted = (r: Reminder) => !!r.completed_at;

    const isUrgent = (r: Reminder) => r.priority === "high" || r.priority === "urgent";

    const isToday = (dateStr: string | undefined | null) => {
        if (!dateStr) return false;
        const date = new Date(dateStr);
        const today = new Date();
        return date.toDateString() === today.toDateString();
    };

    const isUpcoming = (dateStr: string | undefined | null) => {
        if (!dateStr) return false;
        const date = new Date(dateStr);
        const today = new Date();
        today.setHours(23, 59, 59, 999);
        return date > today;
    };

    const isTodayOrPastOrNoDate = (dateStr: string | undefined | null) => {
        if (!dateStr) return true;
        const date = new Date(dateStr);
        const today = new Date();
        today.setHours(23, 59, 59, 999);
        return date <= today;
    };

    const formatTime = (dateStr: string | undefined | null) => {
        if (!dateStr) return null;
        return new Date(dateStr).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    };

    const formatDate = (dateStr: string | undefined | null) => {
        if (!dateStr) return "No date";
        return new Date(dateStr).toLocaleDateString();
    };

    // Filter reminders into sections using correct schema fields
    const urgentTasks = reminders.filter(
        (r) => isUrgent(r) && !isCompleted(r) && isTodayOrPastOrNoDate(r.due_date)
    );
    const todayTasks = reminders.filter(
        (r) => !isUrgent(r) && !isCompleted(r) && isTodayOrPastOrNoDate(r.due_date)
    );
    const upcomingTasks = reminders.filter(
        (r) => !isCompleted(r) && isUpcoming(r.due_date)
    );
    const completedTasks = reminders.filter((r) => isCompleted(r));

    // Global loading overlay handles loading states now

    return (
        <div className="min-h-screen bg-background p-6">
            <div className="max-w-7xl mx-auto">
                {error && (
                    <div className="mb-4 p-4 bg-destructive/10 text-destructive rounded-lg">
                        {error}
                    </div>
                )}

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <div className="lg:col-span-2 space-y-6">
                        <div className="space-y-1">
                            <h1 className="text-3xl font-bold text-foreground">
                                {`${getSalutation()}, ${name}!`}
                            </h1>
                            <p className="text-muted-foreground">{getTodayFormatted()}</p>
                        </div>

                        <div className="flex gap-3">
                            <Button variant="default" onClick={() => setOpen(true)}>
                                Voice Reminder
                            </Button>
                        </div>
                        {open && <CreateVoiceInputReminderModal
                            openMainDialog={open}
                            setOpenMainDialog={setOpen}
                        />}

                        {/* Urgent Section */}
                        {urgentTasks.length > 0 && (
                            <div className="space-y-3">
                                <div className="flex items-center gap-2">
                                    <span className="text-sm font-semibold text-destructive">URGENT</span>
                                    <span className="text-xs text-muted-foreground">({urgentTasks.length})</span>
                                </div>
                                {urgentTasks.map((task) => (
                                    <div key={task.id} className="bg-card border border-destructive/20 rounded-lg p-4 space-y-3">
                                        <div className="flex items-start justify-between">
                                            <div className="flex-1">
                                                <h3 className="font-medium text-foreground">⚠️ {task.title}</h3>
                                                {task.description && (
                                                    <p className="text-sm text-muted-foreground mt-1">{task.description}</p>
                                                )}
                                                {task.location_name && (
                                                    <div className="flex items-center gap-1 mt-2 text-sm text-muted-foreground">
                                                        <MapPin className="w-4 h-4" />
                                                        {task.location_name}
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                        <div className="flex gap-2">
                                            <button onClick={() => markComplete(task.id)} className="px-3 py-1.5 text-xs bg-primary text-primary-foreground rounded-md hover:bg-primary/90">
                                                Complete
                                            </button>
                                            <button className="px-3 py-1.5 text-xs bg-secondary text-secondary-foreground rounded-md hover:bg-secondary/80">
                                                Snooze 15m
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}

                        {/* Today Section */}
                        <div className="space-y-3">
                            <div className="flex items-center gap-2">
                                <span className="text-sm font-semibold text-foreground">TODAY</span>
                                <span className="text-xs text-muted-foreground">({todayTasks.length})</span>
                            </div>
                            {todayTasks.length === 0 ? (
                                <div className="bg-card border border-border rounded-lg p-4 text-center text-muted-foreground">
                                    No tasks for today
                                </div>
                            ) : (
                                todayTasks.map((task) => (
                                    <div key={task.id} className="bg-card border border-border rounded-lg p-4 hover:shadow-md transition-shadow space-y-3">
                                        <div className="flex items-start gap-3">
                                            <input type="checkbox" onChange={() => markComplete(task.id)} className="mt-1 w-4 h-4 rounded border-input" />
                                            <div className="flex-1">
                                                <h3 className="font-medium text-foreground">{task.title}</h3>
                                                {task.description && (
                                                    <p className="text-sm text-muted-foreground mt-1">{task.description}</p>
                                                )}
                                                <div className="flex items-center gap-4 mt-2 text-sm text-muted-foreground">
                                                    {task.due_date && (
                                                        <span className="flex items-center gap-1">
                                                            <Clock className="w-4 h-4" />
                                                            {formatTime(task.due_date)}
                                                        </span>
                                                    )}
                                                    {task.assigned_to && (
                                                        <span className="flex items-center gap-1">
                                                            <Users className="w-4 h-4" />
                                                            {task.assigned_to}
                                                        </span>
                                                    )}
                                                    {task.location_name && (
                                                        <span className="flex items-center gap-1">
                                                            <MapPin className="w-4 h-4" />
                                                            {task.location_name}
                                                        </span>
                                                    )}
                                                    {task.priority && (
                                                        <span className={`px-2 py-0.5 rounded text-xs ${
                                                            task.priority === "high" || task.priority === "urgent"
                                                                ? "bg-red-100 text-red-700"
                                                                : task.priority === "medium"
                                                                ? "bg-yellow-100 text-yellow-700"
                                                                : "bg-gray-100 text-gray-700"
                                                        }`}>
                                                            {task.priority}
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                        <div className="flex gap-2">
                                            <button className="px-3 py-1.5 text-xs bg-secondary text-secondary-foreground rounded-md hover:bg-secondary/80">
                                                Edit
                                            </button>
                                            <button onClick={() => markComplete(task.id)} className="px-3 py-1.5 text-xs bg-primary text-primary-foreground rounded-md hover:bg-primary/90">
                                                Complete
                                            </button>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>

                        {/* Upcoming Section */}
                        <div className="space-y-3">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                    <span className="text-sm font-semibold text-foreground">UPCOMING</span>
                                    <span className="text-xs text-muted-foreground">({upcomingTasks.length})</span>
                                </div>
                                <button className="text-xs text-primary hover:underline flex items-center gap-1">
                                    View All <ChevronRight className="w-3 h-3" />
                                </button>
                            </div>
                            <div className="bg-card border border-border rounded-lg p-4 space-y-2">
                                {upcomingTasks.length === 0 ? (
                                    <p className="text-center text-muted-foreground">No upcoming tasks</p>
                                ) : (
                                    upcomingTasks.slice(0, 5).map((task) => (
                                        <div key={task.id} className="flex items-center justify-between py-2 border-b border-border last:border-0">
                                            <div className="flex-1">
                                                <span className="text-sm text-foreground">
                                                    {formatDate(task.due_date)} • {task.title}
                                                </span>
                                                {task.due_date && (
                                                    <span className="text-xs text-muted-foreground ml-2">
                                                        at {formatTime(task.due_date)}
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>

                        {/* Completed Section */}
                        <div className="space-y-3">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                    <span className="text-sm font-semibold text-foreground">COMPLETED</span>
                                    <span className="text-xs text-muted-foreground">({completedTasks.length})</span>
                                </div>
                                <button className="text-xs text-primary hover:underline" onClick={() => { router.push("/dashboard/reminders")  }}>Show All</button>
                            </div>
                            <div className="bg-card border border-border rounded-lg p-4 space-y-2">
                                {completedTasks.length === 0 ? (
                                    <p className="text-center text-muted-foreground">No completed tasks yet</p>
                                ) : (
                                    completedTasks.slice(0, 5).map((task) => (
                                        <div key={task.id} className="flex items-center gap-2 py-2 text-muted-foreground">
                                            <span className="text-sm line-through">✓ {task.title}</span>
                                            {task.completed_at && (
                                                <span className="text-xs">• {formatTime(task.completed_at)}</span>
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
                                <h2 className="text-sm font-semibold text-foreground">AI INSIGHTS</h2>
                            </div>
                            <div className="space-y-3">
                                <h3 className="text-xs font-medium text-muted-foreground">💡 Smart Suggestions</h3>
                                <p className="text-sm text-muted-foreground">
                                    Add more reminders to get personalized suggestions.
                                </p>
                            </div>
                        </div>

                        <div className="bg-card border border-border rounded-lg p-5 space-y-4">
                            <div className="flex items-center gap-2">
                                <TrendingUp className="w-5 h-5 text-green-500" />
                                <h2 className="text-sm font-semibold text-foreground">PRODUCTIVITY</h2>
                            </div>
                            <div className="space-y-3">
                                <div>
                                    <div className="flex items-center justify-between mb-2">
                                        <span className="text-xs text-muted-foreground">Completion Rate</span>
                                        <span className="text-lg font-bold text-foreground">
                                            {reminders.length > 0 ? Math.round((completedTasks.length / reminders.length) * 100) : 0}%
                                        </span>
                                    </div>
                                    <div className="w-full bg-secondary rounded-full h-2">
                                        <div
                                            className="bg-primary h-2 rounded-full transition-all"
                                            style={{ width: `${reminders.length > 0 ? (completedTasks.length / reminders.length) * 100 : 0}%` }}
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
                                <h2 className="text-sm font-semibold text-foreground">SUMMARY</h2>
                            </div>
                            <ul className="space-y-2 text-sm list-disc px-2">
                                <li className="text-muted-foreground">Urgent: {urgentTasks.length}</li>
                                <li className="text-muted-foreground">Today: {todayTasks.length}</li>
                                <li className="text-muted-foreground">Upcoming: {upcomingTasks.length}</li>
                                <li className="text-muted-foreground">Completed: {completedTasks.length}</li>
                            </ul>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default DashboardHome;