import type { Absence, Employee, Shift, Site } from "./types";

// Simplified limits for the demo. These are NOT the complete rules of the Working Hours Act or the collective agreement.
export const MIN_REST_HOURS = 11;          // minimum rest between days
export const MAX_NORMAL_WEEKLY_HOURS = 40; // hours above this count as overtime
export const MAX_WEEKLY_HOURS = 48;        // never more than this per week

export type Category = "normaali" | "vaihteleva" | "lisatyo" | "ylityo";
export type RejectReason =
  "poissa" | "puuttuva_patevyys" | "paallekkainen_vuoro" |
  "liian_lyhyt_lepo" | "viikkoraja" | "ei_saatavilla" | "kieltaytynyt";

export type Candidate = {
  employee: Employee; category: Category;
  weeklyHoursAfter: number; sameArea: boolean;
};
export type Rejection = { employee: Employee; reason: RejectReason };

// ---------- Time helpers ----------

/** "06:30" -> 390 minutes */
export function toMinutes(time: string): number {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}

/** Shift length in hours. Assumes the shift does not cross midnight. */
export function shiftHours(shift: Pick<Shift, "start" | "end">): number {
  return (toMinutes(shift.end) - toMinutes(shift.start)) / 60;
}

/** Date + number of days, e.g. addDays("2026-12-07", -1) -> "2026-12-06" */
export function addDays(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Monday of the week (week runs Mon–Sun) */
export function weekStart(date: string): string {
  const weekday = new Date(`${date}T00:00:00Z`).getUTCDay(); // su=0, ma=1, ...
  return addDays(date, -((weekday + 6) % 7));
}

/** Absolute time in minutes, so shifts on different days can be compared. */
function absoluteMinutes(date: string, time: string): number {
  return Date.parse(`${date}T00:00:00Z`) / 60000 + toMinutes(time);
}

// ---------- Queries ----------

/** Employee's confirmed shift hours in the same week as the given date. */
export function weeklyHours(employeeId: string, date: string, shifts: Shift[]): number {
  const monday = weekStart(date);
  const sunday = addDays(monday, 6);
  return shifts
    .filter(s => s.employeeId === employeeId && s.status === "vahvistettu"
      && s.date >= monday && s.date <= sunday)
    .reduce((sum, s) => sum + shiftHours(s), 0);
}

function isAbsent(employeeId: string, date: string, absences: Absence[]): boolean {
  // ISO dates can be compared as strings.
  return absences.some(a => a.employeeId === employeeId && a.from <= date && date <= a.to);
}

/** The employee's other shifts (excluding the shift being filled). */
function otherShiftsOf(employeeId: string, shift: Shift, shifts: Shift[]): Shift[] {
  return shifts.filter(s => s.id !== shift.id && s.employeeId === employeeId);
}

/** Overlapping shift on the same day, or undefined. Also used in the rejection reason text. */
export function findOverlappingShift(employeeId: string, shift: Shift, shifts: Shift[]): Shift | undefined {
  const start = toMinutes(shift.start);
  const end = toMinutes(shift.end);
  return otherShiftsOf(employeeId, shift, shifts).find(s =>
    s.date === shift.date && start < toMinutes(s.end) && end > toMinutes(s.start));
}

/** Rule 4: rest before the previous day's and after the next day's shifts must be at least MIN_REST_HOURS. */
function hasEnoughRest(employeeId: string, shift: Shift, shifts: Shift[]): boolean {
  const own = otherShiftsOf(employeeId, shift, shifts);
  const minRest = MIN_REST_HOURS * 60;
  const thisStart = absoluteMinutes(shift.date, shift.start);
  const thisEnd = absoluteMinutes(shift.date, shift.end);

  const prevDay = addDays(shift.date, -1);
  const prevEnds = own.filter(s => s.date === prevDay).map(s => absoluteMinutes(s.date, s.end));
  if (prevEnds.length > 0 && thisStart - Math.max(...prevEnds) < minRest) return false;

  const nextDay = addDays(shift.date, 1);
  const nextStarts = own.filter(s => s.date === nextDay).map(s => absoluteMinutes(s.date, s.start));
  if (nextStarts.length > 0 && Math.min(...nextStarts) - thisEnd < minRest) return false;

  return true;
}

function categorize(employee: Employee, hoursAfter: number): Category {
  // Order matters: "vaihteleva" (variable-hours) is checked first, because its agreed hours are 0.
  if (employee.contract === "vaihteleva" && hoursAfter <= MAX_NORMAL_WEEKLY_HOURS) return "vaihteleva";
  if (hoursAfter <= employee.agreedWeeklyHours) return "normaali";
  if (hoursAfter <= MAX_NORMAL_WEEKLY_HOURS) return "lisatyo";
  return "ylityo";
}

const CATEGORY_ORDER: Category[] = ["normaali", "vaihteleva", "lisatyo", "ylityo"];

// ---------- Main function ----------

export function findSubstitutes(
  shift: Shift, employees: Employee[], shifts: Shift[],
  absences: Absence[], sites: Site[]
): { candidates: Candidate[]; rejected: Rejection[] } {
  const site = sites.find(s => s.id === shift.siteId);
  if (!site) throw new Error(`Kohdetta ${shift.siteId} ei löydy`);

  const candidates: Candidate[] = [];
  const rejected: Rejection[] = [];
  const hoursOfShift = shiftHours(shift);

  for (const employee of employees) {
    const hoursAfter = weeklyHours(employee.id, shift.date, shifts) + hoursOfShift;

    // Rules are checked in the order given in the brief. The first one that fails is the rejection reason.
    let reason: RejectReason | null = null;
    if (isAbsent(employee.id, shift.date, absences)) reason = "poissa";
    else if (!employee.skills.includes(site.requiredSkill)) reason = "puuttuva_patevyys";
    else if (findOverlappingShift(employee.id, shift, shifts)) reason = "paallekkainen_vuoro";
    else if (!hasEnoughRest(employee.id, shift, shifts)) reason = "liian_lyhyt_lepo";
    else if (employee.contract === "vaihteleva" && employee.unavailableDates.includes(shift.date)) reason = "ei_saatavilla";
    else if (hoursAfter > MAX_WEEKLY_HOURS) reason = "viikkoraja";
    else if (shift.declinedEmployeeIds.includes(employee.id)) reason = "kieltaytynyt";

    if (reason) {
      rejected.push({ employee, reason });
    } else {
      candidates.push({
        employee,
        category: categorize(employee, hoursAfter),
        weeklyHoursAfter: hoursAfter,
        sameArea: employee.area === site.area,
      });
    }
  }

  // Sort order: category -> same area first -> fewest weekly hours first.
  candidates.sort((a, b) =>
    CATEGORY_ORDER.indexOf(a.category) - CATEGORY_ORDER.indexOf(b.category)
    || Number(b.sameArea) - Number(a.sameArea)
    || a.weeklyHoursAfter - b.weeklyHoursAfter);

  return { candidates, rejected };
}

// ---------- Rejection reason in plain language (for the UI) ----------

const WEEKDAYS = ["su", "ma", "ti", "ke", "to", "pe", "la"];

/** E.g. "Puuttuva pätevyys: sairaala" or "Päällekkäinen vuoro (ma 08:00–12:00)". */
export function describeRejection(r: Rejection, shift: Shift, shifts: Shift[], sites: Site[]): string {
  switch (r.reason) {
    case "poissa": return "Poissa";
    case "puuttuva_patevyys": {
      const site = sites.find(s => s.id === shift.siteId);
      return `Puuttuva pätevyys: ${site?.requiredSkill ?? "?"}`;
    }
    case "paallekkainen_vuoro": {
      const o = findOverlappingShift(r.employee.id, shift, shifts);
      if (!o) return "Päällekkäinen vuoro";
      const wd = WEEKDAYS[new Date(`${o.date}T00:00:00Z`).getUTCDay()];
      return `Päällekkäinen vuoro (${wd} ${o.start}–${o.end})`;
    }
    case "liian_lyhyt_lepo": return `Liian lyhyt lepo (alle ${MIN_REST_HOURS} h)`;
    case "ei_saatavilla": return "Ei saatavilla tänä päivänä";
    case "viikkoraja": return `Viikkoraja ylittyisi (yli ${MAX_WEEKLY_HOURS} h)`;
    case "kieltaytynyt": return "Kieltäytyi";
  }
}
