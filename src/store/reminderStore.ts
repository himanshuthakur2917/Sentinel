'use client';

import axios, { AxiosError } from 'axios';
import { create } from 'zustand';
import { devtools } from 'zustand/middleware';
import { Reminder, ReminderData, ReminderUpdate } from '@/types/reminder';

interface ReminderFilters {
  status?: string;
  priority?: string;
  search?: string;
  tags?: string[];
}

interface ReminderStore {
  // State
  reminders: Reminder[];
  loading: boolean;
  error: string | null;
  filters: ReminderFilters;
  selectedReminder: Reminder | null;

  // Actions - Fetch
  fetchReminders: (userId: string) => Promise<void>;
  fetchReminderById: (id: string, userId: string) => Promise<void>;

  // Actions - Create
  createReminder: (data: ReminderData, userId: string) => Promise<Reminder | null>;

  // Actions - Update
  updateReminder: (id: string, data: ReminderUpdate, userId: string) => Promise<void>;
  toggleReminderStatus: (id: string, userId: string) => Promise<void>;

  // Actions - Delete
  deleteReminder: (id: string, userId: string) => Promise<void>;
  deleteMultipleReminders: (ids: string[], userId: string) => Promise<void>;

  // Actions - Local State Management
  setSelectedReminder: (reminder: Reminder | null) => void;
  setFilters: (filters: Partial<ReminderFilters>) => void;
  clearFilters: () => void;
  setError: (error: string | null) => void;
  clearError: () => void;

  // Computed/Utility functions
  getFilteredReminders: () => Reminder[];
  getRemindersByStatus: (status: string) => Reminder[];
  getRemindersByPriority: (priority: string) => Reminder[];
  getUpcomingReminders: () => Reminder[];
  getOverdueReminders: () => Reminder[];
}

export const useReminderStore = create<ReminderStore>()(
  devtools(
    (set, get) => ({
      // Initial State
      reminders: [],
      loading: false,
      error: null,
      filters: {},
      selectedReminder: null,

      // Fetch all reminders
      fetchReminders: async (userId: string) => {
        set({ loading: true, error: null });
        try {
          const { data } = await axios.get('/api/reminders', {
            headers: {
              'x-user-id': userId,
            },
          });

          set({ reminders: data.reminders ?? [], loading: false });
        } catch (error) {
          const errorMessage =
            error instanceof AxiosError
              ? error.response?.data?.error || error.message
              : 'An error occurred';
          set({ error: errorMessage, loading: false });
          console.error('Error fetching reminders:', error);
        }
      },

      // Fetch single reminder by ID
      fetchReminderById: async (id: string, userId: string) => {
        set({ loading: true, error: null });
        try {
          const { data } = await axios.get(`/api/reminders/${id}`, {
            headers: {
              'x-user-id': userId,
            },
          });

          set({ selectedReminder: data.reminder ?? null, loading: false });
        } catch (error) {
          const errorMessage =
            error instanceof AxiosError
              ? error.response?.data?.error || error.message
              : 'An error occurred';
          set({ error: errorMessage, loading: false });
          console.error('Error fetching reminder:', error);
        }
      },

      // Create a new reminder
      createReminder: async (data: ReminderData, userId: string) => {
        set({ loading: true, error: null });
        try {
          const response = await axios.post('/api/reminders', data, {
            headers: {
              'Content-Type': 'application/json',
              'x-user-id': userId,
            },
          });

          const newReminder = response.data.reminder;

          if (newReminder) {
            set((state) => ({
              reminders: [...state.reminders, newReminder],
              loading: false,
            }));
            return newReminder;
          }

          set({ loading: false });
          return null;
        } catch (error) {
          const errorMessage =
            error instanceof AxiosError
              ? error.response?.data?.error || error.message
              : 'An error occurred';
          set({ error: errorMessage, loading: false });
          console.error('Error creating reminder:', error);
          return null;
        }
      },

      // Update an existing reminder
      updateReminder: async (id: string, data: ReminderUpdate, userId: string) => {
        set({ loading: true, error: null });
        try {
          const response = await axios.patch(`/api/reminders/${id}`, data, {
            headers: {
              'Content-Type': 'application/json',
              'x-user-id': userId,
            },
          });

          const updatedReminder = response.data.reminder;

          if (updatedReminder) {
            set((state) => ({
              reminders: state.reminders.map((reminder) =>
                reminder.id === id ? updatedReminder : reminder
              ),
              selectedReminder:
                state.selectedReminder?.id === id ? updatedReminder : state.selectedReminder,
              loading: false,
            }));
          } else {
            set({ loading: false });
          }
        } catch (error) {
          const errorMessage =
            error instanceof AxiosError
              ? error.response?.data?.error || error.message
              : 'An error occurred';
          set({ error: errorMessage, loading: false });
          console.error('Error updating reminder:', error);
        }
      },

      // Toggle reminder status between pending and completed
      toggleReminderStatus: async (id: string, userId: string) => {
        const reminder = get().reminders.find((r) => r.id === id);
        if (!reminder) return;

        const newStatus = reminder.status === 'completed' ? 'pending' : 'completed';
        const updateData: ReminderUpdate = {
          status: newStatus,
          completed_at: newStatus === 'completed' ? new Date().toISOString() : null,
        };

        await get().updateReminder(id, updateData, userId);
      },

      // Delete a reminder
      deleteReminder: async (id: string, userId: string) => {
        set({ loading: true, error: null });
        try {
          await axios.delete(`/api/reminders/${id}`, {
            headers: {
              'x-user-id': userId,
            },
          });

          set((state) => ({
            reminders: state.reminders.filter((reminder) => reminder.id !== id),
            selectedReminder: state.selectedReminder?.id === id ? null : state.selectedReminder,
            loading: false,
          }));
        } catch (error) {
          const errorMessage =
            error instanceof AxiosError
              ? error.response?.data?.error || error.message
              : 'An error occurred';
          set({ error: errorMessage, loading: false });
          console.error('Error deleting reminder:', error);
        }
      },

      // Delete multiple reminders
      deleteMultipleReminders: async (ids: string[], userId: string) => {
        set({ loading: true, error: null });
        try {
          await Promise.all(
            ids.map((id) =>
              axios.delete(`/api/reminders/${id}`, {
                headers: {
                  'x-user-id': userId,
                },
              })
            )
          );

          set((state) => ({
            reminders: state.reminders.filter((reminder) => !ids.includes(reminder.id)),
            selectedReminder: ids.includes(state.selectedReminder?.id ?? '')
              ? null
              : state.selectedReminder,
            loading: false,
          }));
        } catch (error) {
          const errorMessage =
            error instanceof AxiosError
              ? error.response?.data?.error || error.message
              : 'An error occurred';
          set({ error: errorMessage, loading: false });
          console.error('Error deleting reminders:', error);
        }
      },

      // Set selected reminder
      setSelectedReminder: (reminder: Reminder | null) => {
        set({ selectedReminder: reminder });
      },

      // Set filters
      setFilters: (filters: Partial<ReminderFilters>) => {
        set((state) => ({
          filters: { ...state.filters, ...filters },
        }));
      },

      // Clear all filters
      clearFilters: () => {
        set({ filters: {} });
      },

      // Set error
      setError: (error: string | null) => {
        set({ error });
      },

      // Clear error
      clearError: () => {
        set({ error: null });
      },

      // Get filtered reminders based on active filters
      getFilteredReminders: () => {
        const { reminders, filters } = get();
        let filtered = [...reminders];

        if (filters.status) {
          filtered = filtered.filter((r) => r.status === filters.status);
        }

        if (filters.priority) {
          filtered = filtered.filter((r) => r.priority === filters.priority);
        }

        if (filters.search) {
          const searchLower = filters.search.toLowerCase();
          filtered = filtered.filter(
            (r) =>
              r.title.toLowerCase().includes(searchLower) ||
              r.description?.toLowerCase().includes(searchLower)
          );
        }

        if (filters.tags && filters.tags.length > 0) {
          filtered = filtered.filter((r) =>
            filters.tags?.some((tag) => r.tags?.includes(tag))
          );
        }

        return filtered;
      },

      // Get reminders by status
      getRemindersByStatus: (status: string) => {
        return get().reminders.filter((r) => r.status === status);
      },

      // Get reminders by priority
      getRemindersByPriority: (priority: string) => {
        return get().reminders.filter((r) => r.priority === priority);
      },

      // Get upcoming reminders (due in the next 7 days)
      getUpcomingReminders: () => {
        const now = new Date();
        const nextWeek = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

        return get().reminders.filter((r) => {
          if (!r.due_date || r.status === 'completed') return false;
          const dueDate = new Date(r.due_date);
          return dueDate >= now && dueDate <= nextWeek;
        });
      },

      // Get overdue reminders
      getOverdueReminders: () => {
        const now = new Date();

        return get().reminders.filter((r) => {
          if (!r.due_date || r.status === 'completed') return false;
          const dueDate = new Date(r.due_date);
          return dueDate < now;
        });
      },
    }),
    { name: 'ReminderStore' }
  )
);
