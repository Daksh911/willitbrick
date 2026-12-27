import type { Answers, Risk } from "./types.ts";

export const SUPPORT_WARNING_MONTHS = 24;
export const MAX_UNKNOWNS = 2;

/** Rules are explained in SCORING.md. Keep both files in step. */
export function scoreRisk(answers: Answers, today: Date): Risk {
  const { worksOffline, afterShutdown, supportEnd, subscription } = answers;

  const unknowns = Object.values(answers).filter((a) => a.value === "unknown").length;
  if (worksOffline.value === "unknown" || afterShutdown.value === "unknown" || unknowns > MAX_UNKNOWNS) {
    return "Unknown";
  }

  const now = isoDay(today);
  const end = supportEnd.value === "date" ? supportEnd.date : undefined;
  if (worksOffline.value === "no" || afterShutdown.value === "none" || (end !== undefined && end < now)) {
    return "High";
  }

  const soon = new Date(today);
  soon.setUTCMonth(soon.getUTCMonth() + SUPPORT_WARNING_MONTHS);
  if (
    worksOffline.value === "partly" ||
    afterShutdown.value === "some" ||
    end === undefined ||
    end <= isoDay(soon) ||
    subscription.value === "required" ||
    subscription.value === "unknown"
  ) {
    return "Medium";
  }
  return "Low";
}

export function isoDay(date: Date): string {
  return date.toISOString().slice(0, 10);
}
