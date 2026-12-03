import type { Dispatch } from "react";
import type { Shift } from "../domain/types";
import type { Action, State } from "../state/store";
import { formatDate, STATUS_LABELS } from "./format";

type Props = {
  state: State;
  dispatch: Dispatch<Action>;
  selectedShiftId: string | null;
  onSelect: (shiftId: string) => void;
};

export function ShiftList({ state, dispatch, selectedShiftId, onSelect }: Props) {
  const nameOf = (id: string | null) => state.employees.find(e => e.id === id)?.name ?? "–";
  const siteOf = (id: string) => state.sites.find(s => s.id === id)?.name ?? "?";

  // Group shifts by date, sorted by date and start time
  const sorted = [...state.shifts].sort((a, b) =>
    a.date.localeCompare(b.date) || a.start.localeCompare(b.start));
  const byDate = new Map<string, Shift[]>();
  for (const s of sorted) byDate.set(s.date, [...(byDate.get(s.date) ?? []), s]);

  return (
    <section className="panel">
      <h2>Vuorot</h2>
      {[...byDate].map(([date, shifts]) => (
        <div key={date} className="day">
          <h3>{formatDate(date)}</h3>
          <ul className="shift-list">
            {shifts.map(s => (
              <li key={s.id} className={`shift ${s.id === selectedShiftId ? "selected" : ""}`}>
                <div className="shift-main">
                  <span className="time">{s.start}–{s.end}</span>
                  <span>{siteOf(s.siteId)}</span>
                  <span>
                    {s.employeeId
                      ? nameOf(s.employeeId)
                      : `Ei tekijää (alun perin ${nameOf(s.originalEmployeeId)})`}
                  </span>
                  <span className={`badge badge-${s.status}`}>{STATUS_LABELS[s.status]}</span>
                </div>

                {s.status === "avoin" && (
                  <button type="button" onClick={() => onSelect(s.id)}>Etsi sijainen</button>
                )}

                {s.status === "odottaa_suostumusta" && (
                  <div className="consent-card">
                    <p>Kysytään: <strong>{nameOf(s.pendingEmployeeId)}</strong></p>
                    <button type="button" onClick={() => dispatch({ type: "ACCEPT", shiftId: s.id })}>
                      Suostui
                    </button>
                    <button type="button" className="secondary"
                      onClick={() => dispatch({ type: "DECLINE", shiftId: s.id })}>
                      Kieltäytyi
                    </button>
                  </div>
                )}

                {s.status === "kasittelyyn" && (
                  <button type="button" className="secondary"
                    onClick={() => dispatch({ type: "RETURN_TO_SEARCH", shiftId: s.id })}>
                    Palauta hakuun
                  </button>
                )}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}