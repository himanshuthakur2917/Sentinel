import { RRule } from 'rrule';
import { DateTime } from 'luxon';

export function computeNextTriggerAt(params: {
  dueAt: string; // ISO
  timezone: string;
  rrule?: string | null;
  fromDate?: Date; // usually now
}): Date | null {
  const from = params.fromDate ?? new Date();

  if (!params.rrule) {
    const due = new Date(params.dueAt);
    return due > from ? due : null;
  }

  const options = RRule.parseString(params.rrule);
  const dtStart = DateTime.fromISO(params.dueAt, { zone: params.timezone });
  options.dtstart = dtStart.toJSDate();

  const rule = new RRule(options);
  const next = rule.after(from, true);

  return next ?? null;
}