import { useState, type Dispatch, type FormEvent } from "react";
import { validateAbsence, type Action, type State } from "../state/store";

type Props = { state: State; dispatch: Dispatch<Action> };

export function AbsenceForm({ state, dispatch }: Props) {
  const [employeeId, setEmployeeId] = useState("");
  const [from, setFrom] = useState("2026-12-07");
  const [to, setTo] = useState("2026-12-07");
  const [error, setError] = useState<string | null>(null);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    // Validate before dispatching, so invalid input never reaches the state
    const err = validateAbsence(state, employeeId, from, to);
    setError(err);
    if (!err) dispatch({ type: "RECORD_ABSENCE", employeeId, from, to });
  }

  return (
    <section className="panel">
      <h2>Poissaolon kirjaus</h2>
      <form onSubmit={handleSubmit} className="absence-form" noValidate>
        <label>
          Työntekijä
          <select value={employeeId} onChange={e => setEmployeeId(e.target.value)}>
            <option value="">Valitse…</option>
            {state.employees.map(emp => (
              <option key={emp.id} value={emp.id}>{emp.name}</option>
            ))}
          </select>
        </label>
        <label>
          Alkupäivä
          <input type="date" value={from} onChange={e => setFrom(e.target.value)} />
        </label>
        <label>
          Loppupäivä
          <input type="date" value={to} onChange={e => setTo(e.target.value)} />
        </label>
        <button type="submit">Kirjaa poissaolo</button>
        {/* role="alert" makes screen readers announce the error */}
        {error && <p className="error" role="alert">{error}</p>}
      </form>
    </section>
  );
}