"use client";

import React, { useState } from "react";
import axios from "axios";
import { useForm, Controller } from "react-hook-form";
import {
  Dialog,
  DialogContent,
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
import { SimplifiedRecurrencePicker } from "@/components/simplified-recurrence-picker";
import { SimplifiedRecurrence, buildRRULE } from "@/lib/utils/recurrence-utils";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/hooks/useToast";
import {
  Sparkles,
  Calendar,
  Clock,
  Repeat,
  ChevronRight,
  ChevronLeft,
  Check,
} from "lucide-react";
import useNotifications from "@/hooks/useNotification";
import sentinelIcon from "@/assests/icon/sentinel-logo.ico";

interface QuickCreateWizardProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

interface FormData {
  title: string;
  description: string;
  date: Date | undefined;
  time: Date | undefined;
  priority: string;
}

const STEPS = [
  { id: 1, title: "Basics", description: "What's the reminder about?" },
  { id: 2, title: "Schedule", description: "When should we remind you?" },
  { id: 3, title: "Recurrence", description: "Does this repeat?" },
];

export function QuickCreateWizard({
  open,
  onOpenChange,
  onSuccess,
}: QuickCreateWizardProps) {
  const [currentStep, setCurrentStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [recurrence, setRecurrence] = useState<SimplifiedRecurrence>({
    type: "never",
    endType: "never",
  });

  const { user } = useAuth();
  const toast = useToast();
  const {granted,token} = useNotifications()

  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
    reset,
    watch,
    trigger,
  } = useForm<FormData>({
    mode: "onChange",
    defaultValues: {
      title: "",
      description: "",
      date: undefined,
      time: undefined,
      priority: "medium",
    },
  });

  const selectedDate = watch("date");
  const title = watch("title");
  const date = watch("date");
  const time = watch("time");

  const canProceedToStep2 = title && title.length >= 2;
  const canProceedToStep3 = date && time;

  const handleNext = async () => {
    let isValid = false;

    if (currentStep === 1) {
      isValid = await trigger("title");
    } else if (currentStep === 2) {
      isValid = await trigger(["date", "time"]);
    }

    if (isValid || currentStep === 3) {
      setCurrentStep((prev) => Math.min(prev + 1, STEPS.length));
    }
  };

  const handleBack = () => {
    setCurrentStep((prev) => Math.max(prev - 1, 1));
  };

  const onSubmit = async (data: FormData) => {
    // Validate time
    if (data.time) {
      const hours = data.time.getHours();
      const minutes = data.time.getMinutes();

      if (hours === 0 && minutes === 0) {
        toast.error({
          title: "Invalid time",
          description: "Please select a valid time (cannot be 00:00)",
        });
        return;
      }
    }

    if (!user) {
      toast.error({
        title: "Authentication required",
        description: "You must be logged in to create reminders",
      });
      return;
    }

    setIsSubmitting(true);

    try {
      // Combine date and time into due_date
      let dueAt: string | null = null;
      if (data.date && data.time) {
        const combined = new Date(data.date);
        combined.setHours(data.time.getHours());
        combined.setMinutes(data.time.getMinutes());
        combined.setSeconds(0);
        combined.setMilliseconds(0);
        dueAt = combined.toISOString();
      }

      if (!dueAt) {
        toast.error({
          title: "Missing date/time",
          description: "Please select both date and time",
        });
        return;
      }

      // Build RRULE from simplified recurrence
      const rrule = buildRRULE(recurrence);

      // Get timezone
      const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;

      const body = {
        title: data.title,
        description: data.description || null,
        dueAt,
        timezone,
        rrule,
        channels: ["push"],
      };

      const response = await axios.post("/api/reminders", body, {
        headers: {
          "Content-Type": "application/json",
          "x-user-id": user.id,
        },
      });

      console.log(response)

      if (response.status !== 200) {
        toast.error({
          title: "Failed to create reminder",
          description: "Please try again later",
        });
        return;
      }

      toast.success({
        title: "Reminder created!",
        description: "Your reminder has been created successfully 🎉",
      });

      // Reset form
      reset();
      setRecurrence({ type: "never", endType: "never" });
      setCurrentStep(1);

      // Close dialog
      onOpenChange(false);

      // Call success callback
      onSuccess?.();
    } catch (error) {
      console.error("Error creating reminder:", error);
      toast.error({
        title: "Failed to create reminder",
        description:
          error instanceof Error ? error.message : "An error occurred",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    if (!isSubmitting) {
      reset();
      setRecurrence({ type: "never", endType: "never" });
      setCurrentStep(1);
      onOpenChange(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary" />
            Create Reminder
          </DialogTitle>
          <DialogDescription>
            {STEPS[currentStep - 1].description}
          </DialogDescription>
        </DialogHeader>

        {/* Progress Indicator */}
        <div className="flex items-center justify-between mb-6">
          {STEPS.map((step, index) => (
            <React.Fragment key={step.id}>
              <div className="flex flex-col items-center">
                <div
                  className={`w-10 h-10 rounded-full flex items-center justify-center border-2 transition-colors ${
                    currentStep > step.id
                      ? "bg-primary border-primary text-primary-foreground"
                      : currentStep === step.id
                      ? "border-primary text-primary"
                      : "border-muted text-muted-foreground"
                  }`}
                >
                  {currentStep > step.id ? (
                    <Check className="h-5 w-5" />
                  ) : (
                    <span className="text-sm font-semibold">{step.id}</span>
                  )}
                </div>
                <span
                  className={`text-xs mt-1 ${
                    currentStep === step.id
                      ? "text-foreground font-medium"
                      : "text-muted-foreground"
                  }`}
                >
                  {step.title}
                </span>
              </div>
              {index < STEPS.length - 1 && (
                <div
                  className={`flex-1 h-0.5 mx-2 ${
                    currentStep > step.id ? "bg-primary" : "bg-muted"
                  }`}
                />
              )}
            </React.Fragment>
          ))}
        </div>

        <form onSubmit={handleSubmit(onSubmit)}>
          {/* Step 1: Basics */}
          {currentStep === 1 && (
            <div className="space-y-5 py-4">
              <div className="space-y-2">
                <Label htmlFor="title">
                  What do you want to be reminded about? *
                </Label>
                <Input
                  id="title"
                  placeholder="e.g., Team standup, Buy groceries, Call mom"
                  {...register("title", {
                    required: "Please enter a title",
                    minLength: {
                      value: 2,
                      message: "Title must be at least 2 characters",
                    },
                  })}
                  className="text-base"
                  autoFocus
                />
                {errors.title && (
                  <span className="text-sm text-destructive">
                    {errors.title.message}
                  </span>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Description (optional)</Label>
                <Textarea
                  id="description"
                  placeholder="Add any extra information..."
                  {...register("description")}
                  rows={4}
                  className="resize-none text-base"
                />
              </div>
            </div>
          )}

          {/* Step 2: Schedule */}
          {currentStep === 2 && (
            <div className="space-y-5 py-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="flex items-center gap-1.5">
                    <Calendar className="h-4 w-4" />
                    Date *
                  </Label>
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
                          return "Date must be today or later";
                        }
                        return true;
                      },
                    }}
                    render={({ field }) => (
                      <DateTimePicker
                        granularity="day"
                        value={field.value}
                        onChange={field.onChange}
                        displayFormat={{ hour24: "PPP" }}
                        placeholder="Select date"
                        disablePastDates={true}
                        yearRange={2}
                      />
                    )}
                  />
                  {errors.date && (
                    <span className="text-sm text-destructive">
                      {errors.date.message}
                    </span>
                  )}
                </div>

                <div className="space-y-2">
                  <Label className="flex items-center gap-1.5">
                    <Clock className="h-4 w-4" />
                    Time *
                  </Label>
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
                          return "Please select a valid time";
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

              <div className="space-y-2">
                <Label htmlFor="priority">Priority</Label>
                <Controller
                  name="priority"
                  control={control}
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger id="priority">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="low">🟢 Low</SelectItem>
                        <SelectItem value="medium">🟡 Medium</SelectItem>
                        <SelectItem value="high">🟠 High</SelectItem>
                        <SelectItem value="urgent">🔴 Urgent</SelectItem>
                      </SelectContent>
                    </Select>
                  )}
                />
              </div>
            </div>
          )}

          {/* Step 3: Recurrence */}
          {currentStep === 3 && (
            <div className="space-y-5 py-4">
              <div className="space-y-2">
                <Label className="flex items-center gap-1.5">
                  <Repeat className="h-4 w-4" />
                  Recurrence Pattern
                </Label>
                <SimplifiedRecurrencePicker
                  value={recurrence}
                  onChange={setRecurrence}
                  dueDate={selectedDate}
                />
              </div>
            </div>
          )}

          <DialogFooter className="mt-6">
            <div className="flex justify-between w-full ">
              <Button
                className="flex items-center gap-1"
                type="button"
                variant="outline"
                onClick={currentStep === 1 ? handleClose : handleBack}
                disabled={isSubmitting}
              >
                {currentStep === 1 ? (
                  "Cancel"
                ) : (
                  <>
                    <ChevronLeft className="h-4 w-4" />
                    Back
                  </>
                )}
              </Button>

              {currentStep < STEPS.length ? (
                <Button
                  className="flex items-center gap-1"
                  type="button"
                  onClick={handleNext}
                  disabled={
                    (currentStep === 1 && !canProceedToStep2) ||
                    (currentStep === 2 && !canProceedToStep3)
                  }
                >
                  Next 
                  <ChevronRight className="h-4 w-4" />
                </Button>
              ) : (
                <Button type="button" onClick={handleSubmit(onSubmit)} disabled={isSubmitting}>

                  {isSubmitting ? "Creating..." : "Create Reminder"}
                </Button>
              )}
            </div>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
