"use client";

import React, { useState } from "react";
import { useForm, Controller } from "react-hook-form";
import {
  DialogClose,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { DateTimePicker, TimePicker } from "@/components/date-time-picker";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Badge } from "@/components/ui/badge";
import { ChevronDown, X, MapPin } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Reminder } from "@/types/reminder";

interface FormData {
  title: string;
  description: string;
  date: Date | undefined;
  time: Date | undefined;
  priority: string;
  status: string;
  recurrence_rule: string;
  location_name: string;
  location_lat: string;
  location_lng: string;
  location_radius: string;
  tags: string[];
}

export function QuickCreateReminder({editFormData}: {editFormData?: Partial<Reminder>}) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isOptionalOpen, setIsOptionalOpen] = useState(false);
  const [tagInput, setTagInput] = useState("");
  const closeButtonRef = React.useRef<HTMLButtonElement>(null);

  const supabase = createClient();

  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isValid },
    reset,
    watch,
    setValue,
  } = useForm<FormData>({
    mode: "onChange",
    defaultValues: {
      title: "",
      description: "",
      date: undefined,
      time: undefined,
      priority: "medium",
      status: "pending",
      recurrence_rule: "",
      location_name: "",
      location_lat: "",
      location_lng: "",
      location_radius: "500",
      tags: [],
    },
  });

  const tags = watch("tags");

  const addTag = () => {
    const trimmedTag = tagInput.trim();
    if (trimmedTag && !tags.includes(trimmedTag)) {
      setValue("tags", [...tags, trimmedTag]);
      setTagInput("");
    }
  };

  const removeTag = (tagToRemove: string) => {
    setValue(
      "tags",
      tags.filter((tag) => tag !== tagToRemove)
    );
  };

  const handleTagKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault();
      addTag();
    }
  };

  const onSubmit = async (data: FormData) => {
    // Validate time is not 00:00
    if (data.time) {
      const hours = data.time.getHours();
      const minutes = data.time.getMinutes();

      if (hours === 0 && minutes === 0) {
        alert("Please input a valid time (cannot be 00:00)");
        return;
      }
    }

    setIsSubmitting(true);

    try {
      // Combine date and time into due_date
      let due_date: string | null = null;
      if (data.date && data.time) {
        const combined = new Date(data.date);
        combined.setHours(data.time.getHours());
        combined.setMinutes(data.time.getMinutes());
        combined.setSeconds(0);
        combined.setMilliseconds(0);
        due_date = combined.toISOString();
      }

      // Get current user
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        throw new Error("Not authenticated");
      }

      // Call internal API so scheduling/notifications are wired correctly
      const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;

      const body = {
        title: data.title,
        description: data.description || null,
        dueAt: due_date,
        timezone,
        rrule: data.recurrence_rule || null,
        location: data.location_name
          ? {
              name: data.location_name,
              latitude: data.location_lat
                ? parseFloat(data.location_lat)
                : undefined,
              longitude: data.location_lng
                ? parseFloat(data.location_lng)
                : undefined,
              radiusMeters: data.location_radius
                ? parseInt(data.location_radius)
                : 500,
            }
          : null,
        channels: ["push"],
      };

      const response = await fetch("/api/reminders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-user-id": user.id,
        },
        body: JSON.stringify(body),
      });

      const json = await response.json();

      if (!response.ok) {
        console.error("Error creating reminder:", json?.error);
        throw new Error(json?.error || "Failed to create reminder");
      }

      console.log("Reminder created:", json.reminder);

      // Reset form
      reset();
      setTagInput("");

      // Close dialog after data is posted
      closeButtonRef.current?.click();

      // You can add toast notification here
      // toast.success('Reminder created successfully!');
    } catch (error) {
      console.error("Error creating reminder:", error);
      // toast.error('Failed to create reminder');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-w-[60vw]">
      <DialogHeader>
        <DialogTitle>Create New Reminder</DialogTitle>
        <DialogDescription>
          Add a new reminder to stay organized and on track.
        </DialogDescription>
      </DialogHeader>

      <form onSubmit={handleSubmit(onSubmit)}>
        <div className="grid grid-cols-2 gap-4 py-4 px-1 max-h-[60vh] overflow-y-auto pr-2">
          {/* Title */}
          <div className="grid gap-4">
            <div className="grid gap-2">
              <Label htmlFor="title">Title *</Label>
              <Input
                id="title"
                placeholder="Meeting with team"
                {...register("title", {
                  required: "Title is required",
                  minLength: {
                    value: 3,
                    message: "Title must be at least 3 characters",
                  },
                })}
              />
              {errors.title && (
                <span className="text-sm text-destructive">
                  {errors.title.message}
                </span>
              )}
            </div>

            {/* Description */}
            <div className="grid gap-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                placeholder="Discuss project updates and deadlines..."
                {...register("description")}
                rows={3}
              />
            </div>

            {/* Date and Time */}
            <div className="flex flex-col gap-3 justify-between md:flex-row md:gap-4">
              <div className="space-y-2 flex-1">
                <Label>Date *</Label>
                <Controller
                  name="date"
                  control={control}
                  rules={{
                    required: "Date is required",
                    validate: (value) => {
                      if (!value) return "Date is required";
                      const today = new Date();
                      today.setHours(0, 0, 0, 0);
                      const selectedDate = new Date(value);
                      selectedDate.setHours(0, 0, 0, 0);
                      if (selectedDate < today) {
                        return "Date must be today or in the future";
                      }
                      return true;
                    },
                  }}
                  render={({ field }) => (
                    <DateTimePicker
                      granularity="day"
                      value={field.value}
                      onChange={field.onChange}
                      locale={undefined}
                      weekStartsOn={undefined}
                      showWeekNumber={undefined}
                      showOutsideDays={undefined}
                      displayFormat={{ hour24: "PPP" }}
                      placeholder="When to schedule?"
                      disablePastDates={true}
                      yearRange={3}
                    />
                  )}
                />
                {errors.date && (
                  <span className="text-sm text-destructive">
                    {errors.date.message}
                  </span>
                )}
              </div>
              <div className="space-y-2 flex-1">
                <Label>Time *</Label>
                <Controller
                  name="time"
                  control={control}
                  rules={{
                    required: "Time is required",
                    validate: (value) => {
                      if (!value) return "Time is required";
                      const hours = value.getHours();
                      const minutes = value.getMinutes();
                      if (hours === 0 && minutes === 0) {
                        return "Please input a valid time";
                      }
                      return true;
                    },
                  }}
                  render={({ field }) => (
                    <TimePicker
                      granularity="minute"
                      date={field.value}
                      onChange={field.onChange}
                    />
                  )}
                />
                {errors.time && (
                  <span className="text-sm text-destructive">
                    {errors.time.message}
                  </span>
                )}
              </div>
            </div>
            {/* Priority and Status */}
            <div className="flex flex-col gap-3 md:flex-row md:gap-4">
              <div className="grid gap-2 flex-1">
                <Label htmlFor="priority">Priority</Label>
                <Controller
                  name="priority"
                  control={control}
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger id="priority">
                        <SelectValue placeholder="Select priority" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="low">Low</SelectItem>
                        <SelectItem value="medium">Medium</SelectItem>
                        <SelectItem value="high">High</SelectItem>
                        <SelectItem value="urgent">Urgent</SelectItem>
                      </SelectContent>
                    </Select>
                  )}
                />
              </div>
              <div className="grid gap-2 flex-1">
                <Label htmlFor="status">Status</Label>
                <Controller
                  name="status"
                  control={control}
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger id="status">
                        <SelectValue placeholder="Select status" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="pending">Pending</SelectItem>
                        <SelectItem value="in_progress">In Progress</SelectItem>
                        <SelectItem value="completed">Completed</SelectItem>
                        <SelectItem value="cancelled">Cancelled</SelectItem>
                      </SelectContent>
                    </Select>
                  )}
                />
              </div>
            </div>
          </div>

          <div className="grid gap-4">
            {/* Tags */}
            <div className="grid gap-2 h-16">
              <Label htmlFor="tags">Tags</Label>
              <div className="flex gap-2">
                <Input
                  id="tags"
                  placeholder="Add a tag and press Enter"
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyDown={handleTagKeyDown}
                />
                <Button type="button" variant="secondary" onClick={addTag}>
                  Add
                </Button>
              </div>
              {tags.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-2">
                  {tags.map((tag) => (
                    <Badge
                      key={tag}
                      variant="secondary"
                      className="flex items-center  gap-1"
                    >
                      {tag}
                      <button
                        type="button"
                        onClick={() => removeTag(tag)}
                        className="ml-1 hover:text-destructive"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </Badge>
                  ))}
                </div>
              )}
            </div>

            {/*Todo: {locatiion field} */}
            
          </div>
        </div>

        <DialogFooter className="mt-4">
          <DialogClose asChild>
            <Button type="button" variant="outline" className="mr-2">
              Cancel
            </Button>
          </DialogClose>
          <Button type="submit" disabled={!isValid || isSubmitting}>
            {isSubmitting ? "Creating..." : "Create Reminder"}
          </Button>
          <DialogClose asChild>
            <button ref={closeButtonRef} type="button" className="hidden" />
          </DialogClose>
        </DialogFooter>
      </form>
    </div>
  );
}
