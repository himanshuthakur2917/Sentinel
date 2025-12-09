import { RRule } from "rrule";

export type Weekday = "MO" | "TU" | "WE" | "TH" | "FR" | "SA" | "SU";

export type RecurrenceType =
  | "never"
  | "daily"
  | "weekly"
  | "monthly"
  | "custom";

export type RecurrenceEnd = "never" | "on" | "after";

export interface SimplifiedRecurrence {
  type: RecurrenceType;
  interval?: number; // For custom (e.g., every 3 days)
  weekdays?: Weekday[]; // For weekly
  monthDay?: number; // For monthly (1-31)
  startDate?: Date; // When the recurrence should start
  endType: RecurrenceEnd;
  endDate?: Date;
  occurrenceCount?: number;
}

/**
 * Converts simplified recurrence options to RRULE string
 */
export function buildRRULE(recurrence: SimplifiedRecurrence): string | null {
  if (recurrence.type === "never") {
    return null;
  }

  const options: Partial<RRule["options"]> = {};

  // Set frequency and interval
  switch (recurrence.type) {
    case "daily":
      options.freq = RRule.DAILY;
      options.interval = 1;
      break;
    case "weekly":
      options.freq = RRule.WEEKLY;
      options.interval = 1;
      if (recurrence.weekdays && recurrence.weekdays.length > 0) {
        const rruleWeekdays: Record<string, number> = {
          MO: RRule.MO.weekday,
          TU: RRule.TU.weekday,
          WE: RRule.WE.weekday,
          TH: RRule.TH.weekday,
          FR: RRule.FR.weekday,
          SA: RRule.SA.weekday,
          SU: RRule.SU.weekday,
        };
        options.byweekday = recurrence.weekdays.map(
          (day) => rruleWeekdays[day]
        );
      }
      break;
    case "monthly":
      options.freq = RRule.MONTHLY;
      options.interval = 1;
      if (recurrence.monthDay) {
        options.bymonthday = [recurrence.monthDay];
      }
      break;
    case "custom":
      options.freq = RRule.DAILY;
      options.interval = recurrence.interval || 1;
      break;
  }

  // Set end condition
  if (recurrence.endType === "on" && recurrence.endDate) {
    options.until = recurrence.endDate;
  } else if (recurrence.endType === "after" && recurrence.occurrenceCount) {
    options.count = recurrence.occurrenceCount;
  }

  // Don't set dtstart here - it will be set by computeNextTriggerAt
  const rule = new RRule(options);

  // Return just the rule string without DTSTART
  const ruleString = rule.toString();
  // Remove DTSTART portion if present
  return ruleString
    .split("\n")
    .filter((line) => !line.startsWith("DTSTART"))
    .join("\n");
}

/**
 * Converts RRULE string to simplified recurrence format
 */
export function parseRRULE(rruleString: string | null): SimplifiedRecurrence {
  if (!rruleString) {
    return { type: "never", endType: "never" };
  }

  try {
    const options = RRule.parseString(rruleString);
    const recurrence: SimplifiedRecurrence = {
      type: "daily",
      endType: "never",
    };

    // Determine type
    if (options.freq === RRule.DAILY) {
      if (options.interval === 1) {
        recurrence.type = "daily";
      } else {
        recurrence.type = "custom";
        recurrence.interval = options.interval;
      }
    } else if (options.freq === RRule.WEEKLY) {
      recurrence.type = "weekly";
      if (options.byweekday) {
        // Type assertion needed as rrule types can be complex
        const weekdayArray = (
          Array.isArray(options.byweekday)
            ? options.byweekday
            : [options.byweekday]
        ) as Array<number | { weekday: number }>;

        recurrence.weekdays = weekdayArray.map((day) => {
          // Convert RRule weekday to string
          const weekdayMap: Record<number, Weekday> = {
            0: "MO",
            1: "TU",
            2: "WE",
            3: "TH",
            4: "FR",
            5: "SA",
            6: "SU",
          };
          return weekdayMap[typeof day === "number" ? day : day.weekday];
        });
      }
    } else if (options.freq === RRule.MONTHLY) {
      recurrence.type = "monthly";
      if (options.bymonthday) {
        recurrence.monthDay = Array.isArray(options.bymonthday)
          ? options.bymonthday[0]
          : options.bymonthday;
      }
    }

    // Determine end type
    if (options.until) {
      recurrence.endType = "on";
      recurrence.endDate = options.until;
    } else if (options.count) {
      recurrence.endType = "after";
      recurrence.occurrenceCount = options.count;
    }

    return recurrence;
  } catch (error) {
    console.error("Error parsing RRULE:", error);
    return { type: "never", endType: "never" };
  }
}

/**
 * Generates human-readable description of recurrence pattern
 */
export function getRecurrencePreview(recurrence: SimplifiedRecurrence): string {
  if (recurrence.type === "never") {
    return "Does not repeat";
  }

  let preview = "";

  switch (recurrence.type) {
    case "daily":
      preview = "Every day";
      break;
    case "weekly":
      if (recurrence.weekdays && recurrence.weekdays.length > 0) {
        const dayNames = recurrence.weekdays.map((day) => {
          const names: Record<Weekday, string> = {
            MO: "Mon",
            TU: "Tue",
            WE: "Wed",
            TH: "Thu",
            FR: "Fri",
            SA: "Sat",
            SU: "Sun",
          };
          return names[day];
        });
        preview = `Every week on ${dayNames.join(", ")}`;
      } else {
        preview = "Every week";
      }
      break;
    case "monthly":
      if (recurrence.monthDay) {
        const suffix = getOrdinalSuffix(recurrence.monthDay);
        preview = `Monthly on the ${recurrence.monthDay}${suffix}`;
      } else {
        preview = "Every month";
      }
      break;
    case "custom":
      preview = `Every ${recurrence.interval || 1} days`;
      break;
  }

  const dateOptions: Intl.DateTimeFormatOptions = {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  };

  // Add start date if set
  if (recurrence.startDate) {
    const startDate = recurrence.startDate.toLocaleDateString(undefined, dateOptions);
    preview = `Starting on ${startDate} ${"\n"} ${preview}`;
  }

  // Add end condition
  if (recurrence.endType === "on" && recurrence.endDate) {
    const date = recurrence.endDate.toLocaleDateString(undefined, dateOptions);
    preview += `\nUntil ${date}`;
  } else if (recurrence.endType === "after" && recurrence.occurrenceCount) {
    preview += `, ${recurrence.occurrenceCount} times`;
  }

  return preview;
}

/**
 * Helper to get ordinal suffix for day numbers
 */
function getOrdinalSuffix(day: number): string {
  if (day >= 11 && day <= 13) {
    return "th";
  }
  switch (day % 10) {
    case 1:
      return "st";
    case 2:
      return "nd";
    case 3:
      return "rd";
    default:
      return "th";
  }
}
