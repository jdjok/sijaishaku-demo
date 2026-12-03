import type { Absence, Employee, LogEntry, Shift, Site } from "../domain/types";
import { createSeedData } from "../data/seed";

export type State = {
  employees: Employee[];
  sites: Site[];
  shifts: Shift[];
  absences: Absence[];
  log: LogEntry[];
};

export type Action =
  | { type: "RECORD_ABSENCE"; employeeId: string; from: string; to: string }
  | { type: "REQUEST_CONSENT"; shiftId: string; employeeId: string }
  | { type: "ACCEPT"; shiftId: string }
  | { type: "DECLINE"; shiftId: string }
  | { type: "TAKE_OVER"; shiftId: string }        // avoin -> kasittelyyn
  | { type: "RETURN_TO_SEARCH"; shiftId: string } // kasittelyyn -> avoin
  | { type: "CHANGE_TIME"; shiftId: string; start: string; end: string }
  | { type: "RESET" };

// Bump the version if the State shape changes, so old saved data is ignored.
const STORAGE_KEY = "sijaishaku-demo-v1";

// ---------- Persistence ----------

export function initialState(): State {
  return createSeedData();
}

export function loadState(): State {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as State) : initialState();
  } catch {
    // Storage unavailable or corrupted data: start from seed
    return initialState();
  }
}

export function saveState(state: State): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore: the demo still works in memory
  }
}

// ---------- Validation (exception 3) ----------

/** Returns an error message for the absence form, or null if the input is valid. */
export function validateAbsence(
  state: State, employeeId: string, from: string, to: string
): string | null {
  if (!employeeId || !from || !to) return "Täytä kaikki kentät";
  if (to < from) return "Loppupäivä ei voi olla ennen alkupäivää";

  // Checked before "no shifts", because an earlier absence has already opened the shifts
  const overlapsExisting = state.absences.some(
    a => a.employeeId === employeeId && a.from <= to && a.to >= from);
  if (overlapsExisting) return "Työntekijällä on jo poissaolo tälle ajalle";

  const hasShifts = state.shifts.some(
    s => s.employeeId === employeeId && s.status === "vahvistettu"
      && s.date >= from && s.date <= to);
  if (!hasShifts) return "Ei vuoroja tälle ajalle";

  return null;
}

/** Returns an error message for the change-time form, or null if valid. */
export function validateTime(start: string, end: string): string | null {
  if (!start || !end) return "Anna alku- ja loppuaika";
  if (end <= start) return "Loppuajan pitää olla alkuajan jälkeen";
  return null;
}

// ---------- Helpers ----------

function nameOf(state: State, id: string | null): string {
  return state.employees.find(e => e.id === id)?.name ?? "?";
}

function findShift(state: State, id: string): Shift | undefined {
  return state.shifts.find(s => s.id === id);
}

function updateShift(state: State, id: string, fn: (s: Shift) => Shift): State {
  return { ...state, shifts: state.shifts.map(s => (s.id === id ? fn(s) : s)) };
}

function withLog(state: State, text: string): State {
  const entry: LogEntry = { time: new Date().toISOString(), text };
  return { ...state, log: [entry, ...state.log] }; // newest first
}

// ---------- Reducer: the only place where shift status changes ----------

export function reducer(state: State, action: Action): State {
  switch (action.type) {
    case "RECORD_ABSENCE": {
      const { employeeId, from, to } = action;
      // Safety net: the UI validates first, but the reducer never stores invalid data
      if (validateAbsence(state, employeeId, from, to)) return state;

      let opened = 0;
      const shifts = state.shifts.map(s => {
        if (s.employeeId === employeeId && s.status === "vahvistettu"
          && s.date >= from && s.date <= to) {
          opened++;
          return { ...s, status: "avoin" as const, originalEmployeeId: employeeId, employeeId: null };
        }
        return s;
      });
      const next = { ...state, shifts, absences: [...state.absences, { employeeId, from, to }] };
      return withLog(next, `${nameOf(state, employeeId)} poissa, ${opened} ${opened === 1 ? "vuoro" : "vuoroa"} avattu`);
    }

    case "REQUEST_CONSENT": {
      if (findShift(state, action.shiftId)?.status !== "avoin") return state;
      const next = updateShift(state, action.shiftId, s => ({
        ...s, status: "odottaa_suostumusta", pendingEmployeeId: action.employeeId,
      }));
      return withLog(next, `Suostumusta pyydetty: ${nameOf(state, action.employeeId)}, vuoro ${action.shiftId}`);
    }

    case "ACCEPT": {
      const shift = findShift(state, action.shiftId);
      if (shift?.status !== "odottaa_suostumusta" || !shift.pendingEmployeeId) return state;
      const next = updateShift(state, action.shiftId, s => ({
        ...s, status: "vahvistettu", employeeId: s.pendingEmployeeId, pendingEmployeeId: null,
      }));
      return withLog(next, `${nameOf(state, shift.pendingEmployeeId)} suostui, vuoro ${action.shiftId} vahvistettu`);
    }

    case "DECLINE": {
      const shift = findShift(state, action.shiftId);
      if (shift?.status !== "odottaa_suostumusta" || !shift.pendingEmployeeId) return state;
      const declinedId = shift.pendingEmployeeId;
      const next = updateShift(state, action.shiftId, s => ({
        ...s, status: "avoin", pendingEmployeeId: null,
        declinedEmployeeIds: [...s.declinedEmployeeIds, declinedId],
      }));
      return withLog(next, `${nameOf(state, declinedId)} kieltäytyi, vuoro ${action.shiftId} avoin`);
    }

    case "TAKE_OVER": {
      if (findShift(state, action.shiftId)?.status !== "avoin") return state;
      const next = updateShift(state, action.shiftId, s => ({ ...s, status: "kasittelyyn" }));
      return withLog(next, `Työnjohtaja otti vuoron ${action.shiftId} käsittelyyn`);
    }

    case "RETURN_TO_SEARCH": {
      if (findShift(state, action.shiftId)?.status !== "kasittelyyn") return state;
      const next = updateShift(state, action.shiftId, s => ({ ...s, status: "avoin" }));
      return withLog(next, `Vuoro ${action.shiftId} palautettu sijaishakuun`);
    }

    case "CHANGE_TIME": {
      // Status does not change; only open shifts can be edited
      if (findShift(state, action.shiftId)?.status !== "avoin") return state;
      if (validateTime(action.start, action.end)) return state;
      const next = updateShift(state, action.shiftId, s => ({ ...s, start: action.start, end: action.end }));
      return withLog(next, `Vuoron ${action.shiftId} aika muutettu: ${action.start}–${action.end}`);
    }

    case "RESET":
      return initialState();
  }
}