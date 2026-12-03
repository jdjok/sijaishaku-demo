import { describe, expect, it } from "vitest";
import { initialState, reducer, validateAbsence } from "./store";

const shift = (state: ReturnType<typeof initialState>, id: string) =>
  state.shifts.find(s => s.id === id)!;

describe("store", () => {
  it("absence opens only Aino's shift on 7.12", () => {
    const s = reducer(initialState(), { type: "RECORD_ABSENCE", employeeId: "e1", from: "2026-12-07", to: "2026-12-07" });
    expect(shift(s, "v1")).toMatchObject({ status: "avoin", employeeId: null, originalEmployeeId: "e1" });
    expect(shift(s, "v6").status).toBe("vahvistettu");
    expect(s.log[0].text).toBe("Aino Virtanen poissa, 1 vuoro avattu");
  });

  it("scenario A: request consent and accept", () => {
    let s = reducer(initialState(), { type: "RECORD_ABSENCE", employeeId: "e1", from: "2026-12-07", to: "2026-12-07" });
    s = reducer(s, { type: "REQUEST_CONSENT", shiftId: "v1", employeeId: "e2" });
    expect(shift(s, "v1")).toMatchObject({ status: "odottaa_suostumusta", pendingEmployeeId: "e2" });
    s = reducer(s, { type: "ACCEPT", shiftId: "v1" });
    expect(shift(s, "v1")).toMatchObject({ status: "vahvistettu", employeeId: "e2", pendingEmployeeId: null });
  });

  it("exception 1: decline returns the shift to open and records the decliner", () => {
    let s = reducer(initialState(), { type: "RECORD_ABSENCE", employeeId: "e1", from: "2026-12-07", to: "2026-12-07" });
    s = reducer(s, { type: "REQUEST_CONSENT", shiftId: "v1", employeeId: "e2" });
    s = reducer(s, { type: "DECLINE", shiftId: "v1" });
    expect(shift(s, "v1")).toMatchObject({ status: "avoin", pendingEmployeeId: null, declinedEmployeeIds: ["e2"] });
  });

  it("exception 3: invalid input is rejected and nothing changes", () => {
    const start = initialState();
    expect(validateAbsence(start, "e1", "2026-12-08", "2026-12-07")).not.toBeNull();
    expect(validateAbsence(start, "e6", "2026-12-07", "2026-12-07")).toBe("Ei vuoroja tälle ajalle");
    const once = reducer(start, { type: "RECORD_ABSENCE", employeeId: "e1", from: "2026-12-07", to: "2026-12-07" });
    const twice = reducer(once, { type: "RECORD_ABSENCE", employeeId: "e1", from: "2026-12-07", to: "2026-12-07" });
    expect(twice).toBe(once); // no duplicate absence
  });

  it("transition not allowed: accept on a confirmed shift does nothing", () => {
    const s = initialState();
    expect(reducer(s, { type: "ACCEPT", shiftId: "v1" })).toBe(s);
  });
});