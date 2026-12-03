import { useEffect, useReducer } from "react";
import { loadState, reducer, saveState } from "./state/store";

export default function App() {
  const [state, dispatch] = useReducer(reducer, undefined, loadState);

  // Save after every change, so a page reload keeps the state
  useEffect(() => saveState(state), [state]);

  return (
    <main>
      <h1>Sijaishaku</h1>
      <button onClick={() => dispatch({ type: "RESET" })}>Palauta demotiedot</button>
      <button onClick={() => dispatch({ type: "RECORD_ABSENCE", employeeId: "e1", from: "2026-12-07", to: "2026-12-07" })}>
        Testi: Aino poissa 7.12.
      </button>
      <ul>
        {state.shifts.map(s => (
          <li key={s.id}>{s.id} {s.date} {s.start}–{s.end} {s.employeeId ?? "-"} ({s.status})</li>
        ))}
      </ul>
    </main>
  );
}