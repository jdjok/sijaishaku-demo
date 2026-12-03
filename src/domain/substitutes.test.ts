import { describe, expect, it } from "vitest";
import { findSubstitutes } from "./substitutes";
import type { Absence, Employee, Shift, Site } from "./types";

// ---------- Small helpers for test data ----------

function emp(id: string, over: Partial<Employee> = {}): Employee {
  return {
    id, name: id, contract: "vakituinen_osa-aika", agreedWeeklyHours: 20,
    area: "Keskusta", skills: ["perus"], unavailableDates: [], ...over,
  };
}

function sh(id: string, date: string, start: string, end: string, employeeId: string | null, over: Partial<Shift> = {}): Shift {
  return {
    id, siteId: "k1", date, start, end, employeeId,
    originalEmployeeId: null, pendingEmployeeId: null, declinedEmployeeIds: [],
    status: employeeId ? "vahvistettu" : "avoin", ...over,
  };
}

const sites: Site[] = [
  { id: "k1", name: "Kohde", area: "Keskusta", requiredSkill: "perus" },
  { id: "k3", name: "Sairaala", area: "Länsi", requiredSkill: "sairaala" },
];

// Open shift to fill: Wed 9.12.2026 06–10 (4 h), site k1.
const open = sh("open", "2026-12-09", "06:00", "10:00", null);

function run(employees: Employee[], shifts: Shift[] = [], absences: Absence[] = [], shift = open) {
  return findSubstitutes(shift, employees, [shift, ...shifts], absences, sites);
}

// ---------- Tests ----------

describe("findSubstitutes: hylkäyssyyt", () => {
  it("1. poissaolo vuoron päivänä -> poissa", () => {
    const r = run([emp("a")], [], [{ employeeId: "a", from: "2026-12-08", to: "2026-12-10" }]);
    expect(r.rejected).toEqual([{ employee: expect.objectContaining({ id: "a" }), reason: "poissa" }]);
  });

  it("2. puuttuva pätevyys -> puuttuva_patevyys", () => {
    const hospital = sh("open", "2026-12-09", "06:00", "10:00", null, { siteId: "k3" });
    const r = run([emp("a", { skills: ["perus"] })], [], [], hospital);
    expect(r.rejected[0].reason).toBe("puuttuva_patevyys");
  });

  it("3. päällekkäinen vuoro samana päivänä -> paallekkainen_vuoro", () => {
    const r = run([emp("a")], [sh("x", "2026-12-09", "08:00", "12:00", "a")]);
    expect(r.rejected[0].reason).toBe("paallekkainen_vuoro");
  });

  it("4. edellinen vuoro päättyy 22:00, uusi alkaa 06:00 (8 h) -> liian_lyhyt_lepo", () => {
    const r = run([emp("a")], [sh("x", "2026-12-08", "18:00", "22:00", "a")]);
    expect(r.rejected[0].reason).toBe("liian_lyhyt_lepo");
  });

  it("5. viikkotunnit nousisivat yli 48 -> viikkoraja", () => {
    // 46 h booked + 4 h = 50 h. The shifts are on different days, so rest is sufficient.
    const busy: Shift[] = [
      sh("m", "2026-12-07", "12:00", "22:00", "a"), // 10 h
      sh("t", "2026-12-10", "06:00", "18:00", "a"), // 12 h
      sh("f", "2026-12-11", "06:00", "18:00", "a"), // 12 h
      sh("s", "2026-12-12", "06:00", "18:00", "a"), // 12 h
    ];
    const r = run([emp("a", { contract: "vakituinen_kokoaika", agreedWeeklyHours: 40 })], busy);
    expect(r.rejected[0].reason).toBe("viikkoraja");
  });

  it("6. vaihteleva on merkinnyt päivän ei-saatavilla -> ei_saatavilla", () => {
    const r = run([emp("a", { contract: "vaihteleva", agreedWeeklyHours: 0, unavailableDates: ["2026-12-09"] })]);
    expect(r.rejected[0].reason).toBe("ei_saatavilla");
  });

  it("10. työntekijä on jo kieltäytynyt -> kieltaytynyt", () => {
    const declined = { ...open, declinedEmployeeIds: ["a"] };
    const r = run([emp("a")], [], [], declined);
    expect(r.rejected[0].reason).toBe("kieltaytynyt");
  });
});

describe("findSubstitutes: luokittelu ja järjestys", () => {
  it("7. osa-aikainen, sovittu 20 h, varattu 18 h, uusi 4 h -> lisatyo, 22 h", () => {
    const booked: Shift[] = [
      sh("m", "2026-12-07", "06:00", "14:00", "a"), // 8 h
      sh("f", "2026-12-11", "06:00", "16:00", "a"), // 10 h
    ];
    const r = run([emp("a", { agreedWeeklyHours: 20 })], booked);
    expect(r.candidates[0]).toMatchObject({ category: "lisatyo", weeklyHoursAfter: 22 });
  });

  it("8. kokoaikainen, 40 h varattu, uusi 4 h -> ylityo, 44 h", () => {
    const booked: Shift[] = [
      sh("m", "2026-12-07", "06:00", "16:00", "a"), // 10 h
      sh("t", "2026-12-10", "06:00", "16:00", "a"), // 10 h
      sh("f", "2026-12-11", "06:00", "16:00", "a"), // 10 h
      sh("s", "2026-12-12", "06:00", "16:00", "a"), // 10 h
    ];
    const r = run([emp("a", { contract: "vakituinen_kokoaika", agreedWeeklyHours: 40 })], booked);
    expect(r.candidates[0]).toMatchObject({ category: "ylityo", weeklyHoursAfter: 44 });
  });

  it("9. normaali eri alueelta tulee ennen vaihtelevaa samalta alueelta", () => {
    const r = run([
      emp("vaihteleva-sama-alue", { contract: "vaihteleva", agreedWeeklyHours: 0, area: "Keskusta" }),
      emp("normaali-eri-alue", { area: "Itä" }),
    ]);
    expect(r.candidates.map(c => c.employee.id)).toEqual(["normaali-eri-alue", "vaihteleva-sama-alue"]);
    expect(r.candidates.map(c => c.category)).toEqual(["normaali", "vaihteleva"]);
  });

  it("11. kukaan ei sovi -> ehdokaslista tyhjä, kaikki hylätyt syineen", () => {
    const r = run(
      [emp("a"), emp("b", { skills: [] }), emp("c")],
      [sh("x", "2026-12-09", "09:00", "11:00", "c")],
      [{ employeeId: "a", from: "2026-12-09", to: "2026-12-09" }],
    );
    expect(r.candidates).toEqual([]);
    expect(r.rejected.map(x => [x.employee.id, x.reason])).toEqual([
      ["a", "poissa"], ["b", "puuttuva_patevyys"], ["c", "paallekkainen_vuoro"],
    ]);
  });
});
