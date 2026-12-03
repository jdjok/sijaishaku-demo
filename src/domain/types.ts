export type EmployeeId = string
export type SiteId = string
export type ShiftId = string

/** Cleaning employee */
export interface Employee {
  id: EmployeeId
  name: string
  /** Sites the employee has been familiarized with */
  familiarSiteIds: SiteId[]
  isSick: boolean
}

/** Cleaning site */
export interface Site {
  id: SiteId
  name: string
  address: string
}

/** A single work shift */
export interface Shift {
  id: ShiftId
  siteId: SiteId
  /** ISO time string, e.g. "2026-12-08T06:00" used to mark start and end times */
  start: string
  end: string
  /** employeeId is null = shift has no assigned employee */
  employeeId: EmployeeId | null
}

/** Reason why an employee can't substitute */
export type RejectionReason =
  | 'sick'
  | 'overlapping-shift'
  | 'not-familiar-with-site'

/** Substitute search result for one employee */
export interface CandidateResult {
  employee: Employee
  suitable: boolean
  reasons: RejectionReason[]
}

/** Result of assigning a substitute */
export type AssignResult =
  | { ok: true; shifts: Shift[] }
  | { ok: false; error: 'shift-not-found' | 'shift-already-filled' | 'employee-not-available' }