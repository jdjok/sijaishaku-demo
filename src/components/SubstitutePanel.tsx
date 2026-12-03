import type { Dispatch } from "react";
import { describeRejection, findSubstitutes } from "../domain/substitutes";
import type { Action, State } from "../state/store";
import { CATEGORY_LABELS, formatDate, STATUS_LABELS } from "./format";

type Props = { state: State; dispatch: Dispatch<Action>; shiftId: string };

export function SubstitutePanel({ state, dispatch, shiftId }: Props) {
  const shift = state.shifts.find(s => s.id === shiftId);
  if (!shift) return null;

  const site = state.sites.find(s => s.id === shift.siteId);
  const title = `${formatDate(shift.date)} ${shift.start}–${shift.end}, ${site?.name ?? "?"}`;

  // Search only makes sense for open shifts. After a decline the shift is open again
  // and the list is recalculated automatically.
  if (shift.status !== "avoin") {
    return (
      <section className="panel">
        <h2>Sijaisehdotukset</h2>
        <p>{title}</p>
        <p>Vuoron tila: {STATUS_LABELS[shift.status]}. Haku on käytössä vain avoimelle vuorolle.</p>
      </section>
    );
  }

  const { candidates, rejected } = findSubstitutes(
    shift, state.employees, state.shifts, state.absences, state.sites);

  return (
    <section className="panel" aria-live="polite">
      <h2>Sijaisehdotukset</h2>
      <p>{title}</p>

      {candidates.length === 0 ? (
        <p className="no-candidates">Ei sopivaa sijaista</p>
        // TODO (step 6): "Ota itselle (käsittelyyn)" and "Muuta vuoron aikaa"
      ) : (
        <ol className="candidates">
          {candidates.map(c => (
            <li key={c.employee.id}>
              <div>
                <strong>{c.employee.name}</strong>
                <span>{CATEGORY_LABELS[c.category]}</span>
                <span>{c.employee.area}{c.sameArea ? " (sama alue)" : ""}</span>
                <span>{c.weeklyHoursAfter} h / vko vuoron jälkeen</span>
              </div>
              <button type="button"
                aria-label={`Pyydä suostumusta: ${c.employee.name}`}
                onClick={() => dispatch({ type: "REQUEST_CONSENT", shiftId, employeeId: c.employee.id })}>
                Pyydä suostumusta
              </button>
            </li>
          ))}
        </ol>
      )}

      <h3>Hylätyt</h3>
      <ul className="rejected">
        {rejected.map(r => (
          <li key={r.employee.id}>
            {r.employee.name}: {describeRejection(r, shift, state.shifts, state.sites)}
          </li>
        ))}
      </ul>
    </section>
  );
}