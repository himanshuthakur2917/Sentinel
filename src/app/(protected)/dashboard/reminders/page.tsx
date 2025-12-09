"use client";
import React, { useState, useEffect, useMemo, useCallback } from "react";
import { useLoading } from "@/context/LoadingContext";
import {
  MoreHorizontal,
  ArrowUpDown,
  Search,
  X,
  Trash2,
  EditIcon,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type Reminder = {
  id: string;
  title: string;
  description?: string | null;
  status: "pending" | "in_progress" | "completed" | "cancelled" | string;
  priority: "urgent" | "high" | "medium" | "low" | string;
  due_date?: string | null;
  location_name?: string | null;
  assigned_to?: string[];
  ai_score?: number | null;
};

type ModalMode = "edit" | "delete" | null;

export default function RemindersPage() {
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const { isLoading, show, hide, wrap } = useLoading();
  const [activeTab, setActiveTab] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedRows, setSelectedRows] = useState<Set<string>>(new Set());
  const [visibleCols, setVisibleCols] = useState({
    status: true,
    priority: true,
    due_date: true,
    location: true,
    assigned: true,
    ai_score: true,
  });
  const [dropdownOpen, setDropdownOpen] = useState<string | null>(null);
  const [modalMode, setModalMode] = useState<ModalMode>(null);
  const [currentReminder, setCurrentReminder] = useState<Reminder | null>(null);
  const [editForm, setEditForm] = useState<Partial<Reminder>>({});
  const [bulkDeleteModal, setBulkDeleteModal] = useState(false);
  const [saving, setSaving] = useState(false);

  // Create supabase client once using useMemo
  const supabase = useMemo(() => createClient(), []);

  const fetchReminders = useCallback(async () => {
    show();
    try {
      const { data, error } = await supabase
        .from("reminders")
        .select("*")
        .is("deleted_at", null)
        .order("due_date", { ascending: true });

      if (error) {
        console.error("Error fetching reminders:", error);
        return;
      }

      if (data) {
        setReminders(data as Reminder[]);
        console.log(`[Reminders] Loaded ${data.length} reminders`);
      }
    } catch (err) {
      console.error("Error fetching reminders:", err);
    } finally {
      hide();
    }
  }, [supabase, show, hide]);

  useEffect(() => {
    fetchReminders();

    console.log("[Reminders] Setting up real-time subscription...");

    const channel = supabase
      .channel("reminders-changes")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "reminders",
        },
        (payload) => {
          console.log("[Reminders] Database change detected:", payload);
          // Whenever a reminder is inserted/updated/deleted, refetch the list
          fetchReminders();
        }
      )
      .subscribe((status) => {
        console.log("[Reminders] Subscription status:", status);
      });

    return () => {
      console.log("[Reminders] Cleaning up subscription");
      supabase.removeChannel(channel);
    };
  }, [supabase, fetchReminders]);

  useEffect(() => {
    const handleClickOutside = () => setDropdownOpen(null);
    if (dropdownOpen) document.addEventListener("click", handleClickOutside);
    return () => document.removeEventListener("click", handleClickOutside);
  }, [dropdownOpen]);

  const tabs = [
    { id: "all", label: "All" },
    { id: "urgent", label: "Urgent" },
    { id: "high", label: "High" },
    { id: "medium", label: "Medium" },
    { id: "low", label: "Low" },
  ];

  const filtered = reminders.filter((r) => {
    const matchTab = activeTab === "all" || r.priority === activeTab;
    const matchSearch =
      r.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.description?.toLowerCase().includes(searchQuery.toLowerCase());
    return matchTab && matchSearch;
  });

  const toggleRow = (id: string) => {
    const next = new Set(selectedRows);
    next.has(id) ? next.delete(id) : next.add(id);
    setSelectedRows(next);
  };

  const toggleAll = () => {
    selectedRows.size === filtered.length
      ? setSelectedRows(new Set())
      : setSelectedRows(new Set(filtered.map((r) => r.id)));
  };

  const formatDate = (d: string | null | undefined) =>
    d
      ? new Date(d).toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
        })
      : "—";
  const formatDateForInput = (d: string | null | undefined) =>
    d ? new Date(d).toISOString().slice(0, 16) : "";

  const getStatusClass = (status: string) => {
    switch (status) {
      case "completed":
        return "bg-green-500/10 text-green-600 dark:text-green-400";
      case "in_progress":
        return "bg-blue-500/10 text-blue-600 dark:text-blue-400";
      case "cancelled":
        return "bg-muted text-muted-foreground";
      default:
        return "bg-yellow-500/10 text-yellow-600 dark:text-yellow-400";
    }
  };

  const getPriorityClass = (priority: string) => {
    switch (priority) {
      case "urgent":
        return "text-red-600 dark:text-red-400";
      case "high":
        return "text-orange-600 dark:text-orange-400";
      case "medium":
        return "text-blue-600 dark:text-blue-400";
      default:
        return "text-muted-foreground";
    }
  };

  const openEditModal = (r: Reminder) => {
    setCurrentReminder(r);
    setEditForm({ ...r });
    setModalMode("edit");
    setDropdownOpen(null);
  };

  const openDeleteModal = (r: Reminder) => {
    setCurrentReminder(r);
    setModalMode("delete");
    setDropdownOpen(null);
  };

  const closeModal = () => {
    setModalMode(null);
    setCurrentReminder(null);
    setEditForm({});
  };

  const handleEditSubmit = async () => {
    if (!currentReminder) return;

    await wrap(async () => {
      setSaving(true);
      try {
        console.log("Attempting to update reminder:", currentReminder.id);
        console.log("Update payload:", editForm);

        let completedAt =
          currentReminder.status === "completed"
            ? new Date().toISOString()
            : null;
        if (
          editForm.status !== "completed" &&
          new Date(editForm.due_date || "") < new Date()
        ) {
          completedAt = null;
        }

        const { data, error, status, statusText } = await supabase
          .from("reminders")
          .update({
            title: editForm.title,
            description: editForm.description,
            status: editForm.status,
            priority: editForm.priority,
            due_date: editForm.due_date,
            location_name: editForm.location_name,
            completed_at: completedAt,
          })
          .eq("id", currentReminder.id)
          .select();

        console.log("Update response:", { data, error, status, statusText });

        if (error) {
          console.error("Error updating reminder:", error);
          alert(`Failed to update reminder: ${error.message}`);
          return;
        }

        if (!data || data.length === 0) {
          console.error("No rows updated - possible RLS policy issue");
          alert("Update failed - no rows were modified. Check RLS policies.");
          return;
        }

        console.log("Successfully updated:", data);
        setReminders((prev) =>
          prev.map((r) =>
            r.id === currentReminder.id ? { ...r, ...editForm } : r
          )
        );
        closeModal();
      } catch (err) {
        console.error("Error updating reminder:", err);
        alert("Failed to update reminder. Please try again.");
      } finally {
        setSaving(false);
      }
    });
  };

  const handleDelete = async () => {
    if (!currentReminder) return;

    await wrap(async () => {
      setSaving(true);
      try {
        console.log("Attempting to soft delete reminder:", currentReminder.id);

        const { data, error, status, statusText } = await supabase
          .from("reminders")
          .update({ deleted_at: new Date().toISOString() })
          .eq("id", currentReminder.id)
          .select();

        console.log("Delete response:", { data, error, status, statusText });

        if (error) {
          console.error("Error deleting reminder:", error);
          alert(`Failed to delete reminder: ${error.message}`);
          return;
        }

        if (!data || data.length === 0) {
          console.error("No rows deleted - possible RLS policy issue");
          alert("Delete failed - no rows were modified. Check RLS policies.");
          return;
        }

        console.log("Successfully deleted:", data);
        setReminders((prev) => prev.filter((r) => r.id !== currentReminder.id));
        closeModal();
      } catch (err) {
        console.error("Error deleting reminder:", err);
        alert("Failed to delete reminder. Please try again.");
      } finally {
        setSaving(false);
      }
    });
  };

  const handleBulkDelete = async () => {
    await wrap(async () => {
      setSaving(true);
      try {
        const { error } = await supabase
          .from("reminders")
          .update({ deleted_at: new Date().toISOString() })
          .in("id", Array.from(selectedRows));

        if (error) {
          console.error("Error bulk deleting reminders:", error);
          alert("Failed to delete reminders. Please try again.");
          return;
        }

        // Only update local state after successful DB update
        setReminders((prev) => prev.filter((r) => !selectedRows.has(r.id)));
        setSelectedRows(new Set());
        setBulkDeleteModal(false);
      } catch (err) {
        console.error("Error bulk deleting reminders:", err);
        alert("Failed to delete reminders. Please try again.");
      } finally {
        setSaving(false);
      }
    });
  };

  return (
    <div className="min-h-screen bg-background text-foreground p-6">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center justify-between mb-4 gap-4">
          <div className="inline-flex items-center rounded-md bg-muted p-1">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-3 py-1.5 text-sm font-medium rounded-sm transition-colors ${
                  activeTab === tab.id
                    ? "bg-background text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="Filter reminders..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-sm bg-background border border-input rounded-md text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>
          {selectedRows.size > 0 && (
            <button
              onClick={() => setBulkDeleteModal(true)}
              className="inline-flex items-center gap-2 px-3 py-2 text-sm bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors"
            >
              <Trash2 className="h-4 w-4" /> Delete ({selectedRows.size})
            </button>
          )}
        </div>

        <div className="bg-card border border-border rounded-lg overflow-visible">
          <div className="overflow-x-visible">
            {isLoading ? (
              <div className="flex items-center justify-center py-16">
                <div className="animate-spin rounded-full h-6 w-6 border-2 border-muted border-t-foreground"></div>
              </div>
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border">
                    <th className="py-3 px-4 text-left">
                      <input
                        type="checkbox"
                        checked={
                          selectedRows.size === filtered.length &&
                          filtered.length > 0
                        }
                        onChange={toggleAll}
                        className="h-4 w-4 rounded border-input bg-background"
                      />
                    </th>
                    {visibleCols.status && (
                      <th className="py-3 px-4 text-left font-medium text-muted-foreground">
                        Status
                      </th>
                    )}
                    <th className="py-3 px-4 text-left font-medium text-muted-foreground">
                      <button className="inline-flex items-center gap-1 hover:text-foreground">
                        Title <ArrowUpDown className="h-3 w-3" />
                      </button>
                    </th>
                    {visibleCols.priority && (
                      <th className="py-3 px-4 text-left font-medium text-muted-foreground">
                        Priority
                      </th>
                    )}
                    {visibleCols.due_date && (
                      <th className="py-3 px-4 text-left font-medium text-muted-foreground">
                        Due Date
                      </th>
                    )}
                    {visibleCols.location && (
                      <th className="py-3 px-4 text-left font-medium text-muted-foreground">
                        Location
                      </th>
                    )}
                    {visibleCols.assigned && (
                      <th className="py-3 px-4 text-left font-medium text-muted-foreground">
                        Assigned
                      </th>
                    )}
                    {visibleCols.ai_score && (
                      <th className="py-3 px-4 text-right font-medium text-muted-foreground">
                        AI Score
                      </th>
                    )}
                    <th className="py-3 px-4"></th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((r) => (
                    <tr
                      key={r.id}
                      className="border-b border-border hover:bg-muted/50 transition-colors"
                    >
                      <td className="py-3 px-4">
                        <input
                          type="checkbox"
                          checked={selectedRows.has(r.id)}
                          onChange={() => toggleRow(r.id)}
                          className="h-4 w-4 rounded border-input bg-background"
                        />
                      </td>
                      {visibleCols.status && (
                        <td className="py-3 px-4">
                          <span
                            className={`inline-block px-2 py-1 rounded text-xs font-medium capitalize ${getStatusClass(
                              r.status
                            )}`}
                          >
                            {r.status.replace("_", " ")}
                          </span>
                        </td>
                      )}
                      <td className="py-3 px-4">
                        <div>
                          <p className="text-foreground font-medium">
                            {r.title}
                          </p>
                          <p className="text-muted-foreground text-xs">
                            {r.description}
                          </p>
                        </div>
                      </td>
                      {visibleCols.priority && (
                        <td className="py-3 px-4">
                          <span
                            className={`text-xs font-medium capitalize ${getPriorityClass(
                              r.priority
                            )}`}
                          >
                            {r.priority}
                          </span>
                        </td>
                      )}
                      {visibleCols.due_date && (
                        <td className="py-3 px-4 text-muted-foreground">
                          {formatDate(r.due_date)}
                        </td>
                      )}
                      {visibleCols.location && (
                        <td className="py-3 px-4 text-muted-foreground">
                          {r.location_name || "—"}
                        </td>
                      )}
                      {visibleCols.assigned && (
                        <td className="py-3 px-4 text-muted-foreground">
                          {r.assigned_to?.length || 0} users
                        </td>
                      )}
                      {visibleCols.ai_score && (
                        <td className="py-3 px-4 text-right text-muted-foreground">
                          {((r.ai_score || 0) * 100).toFixed(0)}%
                        </td>
                      )}
                      <td className="py-3 px-4 relative">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setDropdownOpen(
                              dropdownOpen === r.id ? null : r.id
                            );
                          }}
                          className="p-1 rounded hover:bg-accent transition-colors"
                        >
                          <MoreHorizontal className="h-4 w-4 text-muted-foreground" />
                        </button>
                        {dropdownOpen === r.id && (
                          <div className="absolute right-0 mt-1 w-32 bg-popover border border-border rounded-md shadow-lg z-20">
                            <button
                              onClick={() => openEditModal(r)}
                              className="w-full flex items-center gap-2 px-3 py-2 text-left text-sm hover:bg-accent hover:rounded-md transition-colors"
                            >
                              <EditIcon className="w-4 h-4 " /> Edit
                            </button>
                            <button
                              onClick={() => openDeleteModal(r)}
                              className="w-full flex items-center gap-2 px-3 py-2 text-left text-sm text-red-600 hover:rounded-md hover:bg-accent transition-colors"
                            >
                              <Trash2 className="w-4 h-4" /> Delete
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            {!isLoading && filtered.length === 0 && (
              <div className="text-center py-12 text-muted-foreground">
                No reminders found
              </div>
            )}
          </div>
          <div className="border-t border-border px-4 py-3 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <span className="text-sm text-muted-foreground">
                {selectedRows.size} of {filtered.length} row(s) selected.
              </span>
              <div className="flex items-center gap-2">
                <button
                  disabled
                  className="px-3 py-1.5 text-sm border border-input rounded-md bg-background hover:bg-accent disabled:opacity-50 disabled:pointer-events-none transition-colors"
                >
                  Previous
                </button>
                <button
                  disabled
                  className="px-3 py-1.5 text-sm border border-input rounded-md bg-background hover:bg-accent disabled:opacity-50 disabled:pointer-events-none transition-colors"
                >
                  Next
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Edit Modal */}
      {modalMode === "edit" && currentReminder && (
        <div
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-50"
          onClick={closeModal}
        >
          <div
            className="bg-card border border-border rounded-lg w-full max-w-md mx-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between p-4 border-b border-border">
              <h2 className="text-lg font-semibold text-foreground">
                Edit Reminder
              </h2>
              <button
                onClick={closeModal}
                className="p-1 rounded hover:bg-accent"
              >
                <X className="h-5 w-5 text-muted-foreground" />
              </button>
            </div>
            <div className="p-4 space-y-4">
              <div>
                <label className="block text-sm font-medium text-muted-foreground mb-1">
                  Title
                </label>
                <input
                  type="text"
                  value={editForm.title || ""}
                  onChange={(e) =>
                    setEditForm((p) => ({ ...p, title: e.target.value }))
                  }
                  className="w-full px-3 py-2 text-sm bg-background border border-input rounded-md text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-muted-foreground mb-1">
                  Description
                </label>
                <textarea
                  value={editForm.description || ""}
                  onChange={(e) =>
                    setEditForm((p) => ({ ...p, description: e.target.value }))
                  }
                  rows={3}
                  className="w-full px-3 py-2 text-sm bg-background border border-input rounded-md text-foreground focus:outline-none focus:ring-2 focus:ring-ring resize-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-muted-foreground mb-1">
                    Status
                  </label>
                  <select
                    value={editForm.status || "pending"}
                    onChange={(e) =>
                      setEditForm((p) => ({ ...p, status: e.target.value }))
                    }
                    className="w-full px-3 py-2 text-sm bg-background border border-input rounded-md text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                  >
                    <option value="pending">Pending</option>
                    <option value="in_progress">In Progress</option>
                    <option value="completed">Completed</option>
                    <option value="cancelled">Cancelled</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-muted-foreground mb-1">
                    Priority
                  </label>
                  <select
                    value={editForm.priority || "medium"}
                    onChange={(e) =>
                      setEditForm((p) => ({ ...p, priority: e.target.value }))
                    }
                    className="w-full px-3 py-2 text-sm bg-background border border-input rounded-md text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                  >
                    <option value="urgent">Urgent</option>
                    <option value="high">High</option>
                    <option value="medium">Medium</option>
                    <option value="low">Low</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-muted-foreground mb-1">
                  Due Date
                </label>
                <input
                  type="datetime-local"
                  value={formatDateForInput(editForm.due_date)}
                  onChange={(e) =>
                    setEditForm((p) => ({
                      ...p,
                      due_date: e.target.value
                        ? new Date(e.target.value).toISOString()
                        : null,
                    }))
                  }
                  className="w-full px-3 py-2 text-sm bg-background border border-input rounded-md text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-muted-foreground mb-1">
                  Location
                </label>
                <input
                  type="text"
                  value={editForm.location_name || ""}
                  onChange={(e) =>
                    setEditForm((p) => ({
                      ...p,
                      location_name: e.target.value,
                    }))
                  }
                  className="w-full px-3 py-2 text-sm bg-background border border-input rounded-md text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                  placeholder="Optional"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 p-4 border-t border-border">
              <button
                onClick={closeModal}
                disabled={saving}
                className="px-4 py-2 text-sm border border-input rounded-md hover:bg-accent transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={handleEditSubmit}
                disabled={saving}
                className="px-4 py-2 text-sm bg-primary text-primary-foreground rounded-md hover:opacity-90 transition-colors disabled:opacity-50"
              >
                {saving ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {modalMode === "delete" && currentReminder && (
        <div
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-50"
          onClick={closeModal}
        >
          <div
            className="bg-card border border-border rounded-lg w-full max-w-sm mx-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-4 border-b border-border">
              <h2 className="text-lg font-semibold text-foreground">
                Delete Reminder
              </h2>
            </div>
            <div className="p-4">
              <p className="text-muted-foreground">
                Are you sure you want to delete "
                <span className="text-foreground font-medium">
                  {currentReminder.title}
                </span>
                "? This action cannot be undone.
              </p>
            </div>
            <div className="flex justify-end gap-2 p-4 border-t border-border">
              <button
                onClick={closeModal}
                disabled={saving}
                className="px-4 py-2 text-sm border border-input rounded-md hover:bg-accent transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                disabled={saving}
                className="px-4 py-2 text-sm bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors disabled:opacity-50"
              >
                {saving ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bulk Delete Modal */}
      {bulkDeleteModal && (
        <div
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-50"
          onClick={() => setBulkDeleteModal(false)}
        >
          <div
            className="bg-card border border-border rounded-lg w-full max-w-sm mx-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-4 border-b border-border">
              <h2 className="text-lg font-semibold text-foreground">
                Delete {selectedRows.size} Reminder(s)
              </h2>
            </div>
            <div className="p-4">
              <p className="text-muted-foreground">
                Are you sure you want to delete {selectedRows.size} selected
                reminder(s)? This action cannot be undone.
              </p>
            </div>
            <div className="flex justify-end gap-2 p-4 border-t border-border">
              <button
                onClick={() => setBulkDeleteModal(false)}
                disabled={saving}
                className="px-4 py-2 text-sm border border-input rounded-md hover:bg-accent transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={handleBulkDelete}
                disabled={saving}
                className="px-4 py-2 text-sm bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors disabled:opacity-50"
              >
                {saving ? "Deleting..." : "Delete All"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
