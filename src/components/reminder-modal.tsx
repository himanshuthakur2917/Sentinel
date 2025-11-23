// components/ReminderModal.tsx
'use client';
import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { ReminderData } from '@/types/reminder';

type Props = {
  isOpen: boolean;
  onClose: () => void;
  initialData?: ReminderData | null;
};

export default function ReminderModal({ isOpen, onClose, initialData }: Props) {
  const [formData, setFormData] = useState<ReminderData>({
    title: '',
    description: '',
    due_date: '',
    priority: 'medium',
    tags: [],
  });

  useEffect(() => {
    if (initialData) {
      setFormData(prev => ({ ...prev, ...initialData }));
    }
  }, [initialData]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm overflow-y-auto p-4">
      <div className="relative w-full max-w-4xl my-8 bg-background border border-border rounded-lg shadow-lg">
        <div className="flex items-center justify-between p-6 border-b border-border">
          <h2 className="text-xl font-semibold text-foreground">Create New Reminder</h2>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-muted transition-colors">
            <X className="w-5 h-5 text-muted-foreground" />
          </button>
        </div>

        <div className="p-6 space-y-6 max-h-[calc(100vh-12rem)] overflow-y-auto">
          <div className="space-y-4">
            <h3 className="text-sm font-semibold text-foreground uppercase tracking-wide">Basic Information</h3>
            <div className="space-y-4 p-4 rounded-lg border border-border bg-card">
              <div className="space-y-2">
                <label className="text-sm font-medium text-foreground">
                  Title <span className="text-destructive">*</span>
                </label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-input bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:border-transparent"
                  placeholder="Enter reminder title"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-foreground">Description</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows={4}
                  className="w-full px-3 py-2 rounded-lg border border-input bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:border-transparent resize-none"
                  placeholder="Enter description"
                />
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="text-sm font-semibold text-foreground uppercase tracking-wide">Scheduling</h3>
            <div className="space-y-4 p-4 rounded-lg border border-border bg-card">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-foreground">
                    Due Date <span className="text-destructive">*</span>
                  </label>
                  <input
                    type="date"
                    value={formData.due_date || ''}
                    onChange={(e) => setFormData({ ...formData, due_date: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-input bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                  />
                </div>
                {/* Time field removed: not in ReminderData */}
                <div className="space-y-2">
                  <label className="text-sm font-medium text-foreground">Time Zone</label>
                  <select className="w-full px-3 py-2 rounded-lg border border-input bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-ring">
                    <option>IST</option>
                    <option>UTC</option>
                    <option>EST</option>
                  </select>
                </div>
              </div>

              <div className="space-y-3">
                <label className="flex items-center gap-2 text-sm font-medium text-foreground">
                  <input type="checkbox" defaultChecked className="rounded border-input" />
                  Set reminder notifications
                </label>
                <div className="flex flex-wrap gap-2 pl-6">
                  {['1 day before', '2 hours before', '15 minutes before'].map((notif) => (
                    <span key={notif} className="px-3 py-1 rounded-full text-xs bg-muted text-muted-foreground border border-border">
                      {notif}
                    </span>
                  ))}
                </div>
              </div>

              {/* Recurring and recurringDays fields removed: not in ReminderData */}
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="text-sm font-semibold text-foreground uppercase tracking-wide">Assignment & Priority</h3>
            <div className="space-y-4 p-4 rounded-lg border border-border bg-card">
              {/* Assignees field removed: not in ReminderData */}

              <div className="space-y-2">
                <label className="text-sm font-medium text-foreground">Priority</label>
                <div className="flex gap-2">
                  {['low', 'medium', 'high', 'urgent'].map((level) => (
                    <button
                      key={level}
                      onClick={() => setFormData({ ...formData, priority: level as any })}
                      className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                        formData.priority === level ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:bg-muted/80'
                      }`}
                    >
                      {level.charAt(0).toUpperCase() + level.slice(1)}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-foreground">Tags</label>
                <div className="flex flex-wrap gap-2">
                  {formData.tags?.map((tag, idx) => (
                    <span key={idx} className="px-3 py-1 rounded-full text-sm bg-muted text-foreground border border-border">
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between p-6 border-t border-border bg-muted/30">
          <button onClick={onClose} className="px-4 py-2 rounded-lg border border-input bg-background text-foreground hover:bg-muted transition-colors">
            Cancel
          </button>
          <div className="flex gap-3">
            <button className="px-4 py-2 rounded-lg border border-input bg-background text-foreground hover:bg-muted transition-colors">
              Save as Draft
            </button>
            <button className="px-6 py-2 rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 transition-colors font-medium shadow-sm">
              Create Reminder
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}