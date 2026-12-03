export type ContractType = "vakituinen_kokoaika" | "vakituinen_osa-aika" | "vaihteleva";
export type ShiftStatus = "vahvistettu" | "avoin" | "odottaa_suostumusta" | "kasittelyyn";

export type Employee = {
  id: string;
  name: string;
  contract: ContractType;
  agreedWeeklyHours: number;   // 0 for variable-hours contracts
  area: string;
  skills: string[];
  unavailableDates: string[];  // used for variable-hours contracts
};

export type Site = { id: string; name: string; area: string; requiredSkill: string };

export type Shift = {
  id: string;
  siteId: string;
  date: string;
  start: string;
  end: string;
  employeeId: string | null;           // current assignee
  originalEmployeeId: string | null;   // original assignee, when the shift is open
  pendingEmployeeId: string | null;    // who is being asked
  declinedEmployeeIds: string[];       // who has declined
  status: ShiftStatus;
};

export type Absence = { employeeId: string; from: string; to: string };
export type LogEntry = { time: string; text: string };