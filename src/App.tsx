import { useEffect, useReducer, useState } from "react";
import { loadState, reducer, saveState } from "./state/store";
import { AbsenceForm } from "./components/AbsenceForm";
import { ShiftList } from "./components/ShiftList";
import { SubstitutePanel } from "./components/SubstitutePanel";
import { EventLog } from "./components/EventLog";

export default function App() {
  const [state, dispatch] = useReducer(reducer, undefined, loadState);
  // UI-only state: which shift's substitutes are shown. Not saved.
  const [selectedShiftId, setSelectedShiftId] = useState<string | null>(null);

  useEffect(() => saveState(state), [state]);

  function handleReset() {
    dispatch({ type: "RESET" });
    setSelectedShiftId(null);
  }

  return (
    <>
      <header className="topbar">
        <div>
          <h1>Sijaishaku</h1>
          <p className="demo-note">Demo: kuvitteellista dataa, ei oikeita henkilötietoja</p>
        </div>
        <button type="button" className="secondary" onClick={handleReset}>Palauta demotiedot</button>
      </header>

      <main className="layout">
        <div className="column">
          <AbsenceForm state={state} dispatch={dispatch} />
          <ShiftList state={state} dispatch={dispatch}
            selectedShiftId={selectedShiftId} onSelect={setSelectedShiftId} />
        </div>
        <div className="column">
          {selectedShiftId && <SubstitutePanel state={state} dispatch={dispatch} shiftId={selectedShiftId} />}
          <EventLog log={state.log} />
        </div>
      </main>
    </>
  );
}