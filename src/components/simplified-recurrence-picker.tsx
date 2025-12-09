"use client";

import React from "react";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Toggle } from "@/components/ui/toggle";
import { DateTimePicker } from "@/components/date-time-picker";
import {
  SimplifiedRecurrence,
  RecurrenceType,
  RecurrenceEnd,
  Weekday,
  getRecurrencePreview,
} from "@/lib/utils/recurrence-utils";
import { Info } from "lucide-react";

interface SimplifiedRecurrencePickerProps {
  value: SimplifiedRecurrence;
  onChange: (recurrence: SimplifiedRecurrence) => void;
  dueDate?: Date;
}

const WEEKDAYS: { value: Weekday; label: string; short: string }[] = [
  { value: "SU", label: "Sunday", short: "S" },
  { value: "MO", label: "Monday", short: "M" },
  { value: "TU", label: "Tuesday", short: "T" },
  { value: "WE", label: "Wednesday", short: "W" },
  { value: "TH", label: "Thursday", short: "T" },
  { value: "FR", label: "Friday", short: "F" },
  { value: "SA", label: "Saturday", short: "S" },
];

export function SimplifiedRecurrencePicker({
  value,
  onChange,
  dueDate,
}: SimplifiedRecurrencePickerProps) {
  const handleTypeChange = (type: RecurrenceType) => {
    const updated: SimplifiedRecurrence = {
      ...value,
      type,
    };

    // Set defaults based on type
    if (type === "weekly" && !value.weekdays) {
      // Default to the day of the due date if available
      if (dueDate) {
        const dayIndex = dueDate.getDay();
        updated.weekdays = [WEEKDAYS[dayIndex].value];
      } else {
        updated.weekdays = ["MO"];
      }
    }

    if (type === "monthly" && !value.monthDay) {
      // Default to the day of the due date if available
      if (dueDate) {
        updated.monthDay = dueDate.getDate();
      } else {
        updated.monthDay = 1;
      }
    }

    if (type === "custom" && !value.interval) {
      updated.interval = 2;
    }

    onChange(updated);
  };

  const handleWeekdayToggle = (weekday: Weekday) => {
    const current = value.weekdays || [];
    const newWeekdays = current.includes(weekday)
      ? current.filter((d) => d !== weekday)
      : [...current, weekday];

    onChange({
      ...value,
      weekdays: newWeekdays.length > 0 ? newWeekdays : ["MO"],
    });
  };

  const preview = getRecurrencePreview(value);

  return (
    <div className="space-y-4">
      {/* Repeat Type */}
      <div className="space-y-2">
        <Label>Repeat</Label>
        <Select
          value={value.type}
          onValueChange={(v) => handleTypeChange(v as RecurrenceType)}
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="never">Never</SelectItem>
            <SelectItem value="daily">Daily</SelectItem>
            <SelectItem value="weekly">Weekly</SelectItem>
            <SelectItem value="monthly">Monthly</SelectItem>
            <SelectItem value="custom">Custom</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Weekly - Day Selection */}
      {value.type === "weekly" && (
        <div className="space-y-2">
          <Label className="text-sm text-muted-foreground">Repeat on</Label>
          <div className="flex gap-1">
            {WEEKDAYS.map((day) => (
              <Toggle
                key={day.value}
                pressed={value.weekdays?.includes(day.value)}
                onPressedChange={() => handleWeekdayToggle(day.value)}
                className="h-9 w-9 p-0 data-[state=on]:bg-primary data-[state=on]:text-primary-foreground"
                aria-label={day.label}
              >
                {day.short}
              </Toggle>
            ))}
          </div>
        </div>
      )}

      {/* Monthly - Day Selection */}
      {value.type === "monthly" && (
        <div className="space-y-2">
          <Label htmlFor="monthDay" className="text-sm text-muted-foreground">
            Day of month
          </Label>
          <Input
            id="monthDay"
            type="number"
            min="1"
            max="31"
            value={value.monthDay || 1}
            onChange={(e) =>
              onChange({ ...value, monthDay: parseInt(e.target.value) || 1 })
            }
            className="w-24"
          />
        </div>
      )}

      {/* Custom - Interval */}
      {value.type === "custom" && (
        <div className="space-y-2">
          <Label htmlFor="interval" className="text-sm text-muted-foreground">
            Repeat every
          </Label>
          <div className="flex items-center gap-2">
            <Input
              id="interval"
              type="number"
              min="1"
              max="365"
              value={value.interval || 1}
              onChange={(e) =>
                onChange({ ...value, interval: parseInt(e.target.value) || 1 })
              }
              className="w-20"
            />
            <span className="text-sm text-muted-foreground">days</span>
          </div>
        </div>
      )}

      {/* Start Date */}
      {value.type !== "never" && (
        <div className="space-y-2">
          <Label>Start Date (optional)</Label>
          <DateTimePicker
            granularity="day"
            value={value.startDate}
            onChange={(date) => {
              const updated = { ...value, startDate: date };
              // If end date is set and is before start date, clear it
              if (
                date &&
                value.endType === "on" &&
                value.endDate &&
                value.endDate < date
              ) {
                updated.endDate = undefined;
              }
              onChange(updated);
            }}
            displayFormat={{ hour24: "PPP" }}
            placeholder="Select start date"
            disablePastDates={true}
            yearRange={2}
          />
          <p className="text-xs text-muted-foreground">
            If not set, recurrence starts immediately
          </p>
        </div>
      )}

      {/* End Condition */}
      {value.type !== "never" && (
        <div className="space-y-2">
          <Label>Ends</Label>
          <Select
            value={value.endType}
            onValueChange={(v) =>
              onChange({ ...value, endType: v as RecurrenceEnd })
            }
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="never">Never</SelectItem>
              <SelectItem value="on">On date</SelectItem>
              <SelectItem value="after">After occurrences</SelectItem>
            </SelectContent>
          </Select>

          {value.endType === "on" && (
            <div className="pt-1 space-y-1">
              <DateTimePicker
                granularity="day"
                value={value.endDate}
                onChange={(date) => onChange({ ...value, endDate: date })}
                displayFormat={{ hour24: "PPP" }}
                placeholder="Select end date"
                disablePastDates={true}
              />
              {value.startDate && (
                <p className="text-xs text-muted-foreground">
                  Must be after start date (
                  {value.startDate.toLocaleDateString("de-DE")})
                </p>
              )}
            </div>
          )}

          {value.endType === "after" && (
            <div className="flex items-center gap-2 pt-1">
              <Input
                type="number"
                min="1"
                max="365"
                value={value.occurrenceCount || 1}
                onChange={(e) =>
                  onChange({
                    ...value,
                    occurrenceCount: parseInt(e.target.value) || 1,
                  })
                }
                className="w-20"
              />
              <span className="text-sm text-muted-foreground">times</span>
            </div>
          )}
        </div>
      )}

      {/* Preview */}
      {value.type !== "never" && (
        <div className="flex items-start gap-2 rounded-lg bg-muted/50 p-3 text-sm">
          <Info className="h-4 w-4 mt-0.5 text-muted-foreground shrink-0" />
          <div>
            <p className="font-medium text-foreground whitespace-pre-line">
              {preview}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
