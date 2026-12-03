import type { Absence, Employee, LogEntry, Shift, Site } from "../domain/types";

export const employees: Employee[] = [
  { id: "e1", name: "Aino Virtanen",    contract: "vakituinen_kokoaika", agreedWeeklyHours: 40, area: "Keskusta", skills: ["perus", "lattiahoito"], unavailableDates: [] },
  { id: "e2", name: "Mika Korhonen",    contract: "vakituinen_osa-aika", agreedWeeklyHours: 20, area: "Keskusta", skills: ["perus"],                unavailableDates: [] },
  { id: "e3", name: "Sari Laine",       contract: "vakituinen_osa-aika", agreedWeeklyHours: 24, area: "Itä",      skills: ["perus", "lattiahoito"], unavailableDates: [] },
  { id: "e4", name: "Jari Nieminen",    contract: "vaihteleva",          agreedWeeklyHours: 0,  area: "Keskusta", skills: ["perus", "sairaala"],    unavailableDates: [] },
  { id: "e5", name: "Leena Mäkelä",     contract: "vakituinen_kokoaika", agreedWeeklyHours: 40, area: "Länsi",    skills: ["perus", "sairaala"],    unavailableDates: [] },
  { id: "e6", name: "Oskari Heikkinen", contract: "vaihteleva",          agreedWeeklyHours: 0,  area: "Itä",      skills: ["perus"],                unavailableDates: ["2026-12-08"] },
];

export const sites: Site[] = [
  { id: "k1", name: "Toimistotalo Aurora",  area: "Keskusta", requiredSkill: "perus" },
  { id: "k2", name: "Kauppakeskus Lumo",    area: "Itä",      requiredSkill: "lattiahoito" },
  { id: "k3", name: "Aluesairaala (demo)",  area: "Länsi",    requiredSkill: "sairaala" },
  { id: "k4", name: "Päiväkoti Tähkä",      area: "Keskusta", requiredSkill: "perus" },
];

// Helper: every shift starts in the "vahvistettu" (confirmed) state, with no
// pending candidate and no decliners.
function shift(id: string, date: string, start: string, end: string, siteId: string, employeeId: string): Shift {
  return {
    id, siteId, date, start, end,
    employeeId,
    originalEmployeeId: null,
    pendingEmployeeId: null,
    declinedEmployeeIds: [],
    status: "vahvistettu",
  };
}

export const shifts: Shift[] = [
  // mon 7.12.
  shift("v1",  "2026-12-07", "06:00", "10:00", "k1", "e1"),
  shift("v2",  "2026-12-07", "18:00", "22:00", "k2", "e3"),
  shift("v3",  "2026-12-07", "14:00", "18:00", "k4", "e2"),
  shift("v4",  "2026-12-07", "07:00", "15:00", "k3", "e5"),
  shift("v5",  "2026-12-07", "08:00", "12:00", "k4", "e4"),
  // tue 8.12.
  shift("v6",  "2026-12-08", "06:00", "10:00", "k1", "e1"),
  shift("v7",  "2026-12-08", "18:00", "22:00", "k2", "e3"),
  shift("v8",  "2026-12-08", "14:00", "18:00", "k4", "e2"),
  shift("v9",  "2026-12-08", "07:00", "15:00", "k3", "e5"),
  // wed 9.12.
  shift("v10", "2026-12-09", "06:00", "10:00", "k1", "e1"),
  shift("v11", "2026-12-09", "18:00", "22:00", "k2", "e3"),
  shift("v12", "2026-12-09", "07:00", "15:00", "k3", "e5"),
];

export const absences: Absence[] = [];
export const log: LogEntry[] = [];

// Used by "Palauta demotiedot" (Reset demo data). Always returns fresh copies,
// so state changes never modify the original seed data.
export function createSeedData() {
  return structuredClone({ employees, sites, shifts, absences, log });
}
