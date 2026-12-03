import type { LogEntry } from "../domain/types";
import { formatTime } from "./format";

export function EventLog({ log }: { log: LogEntry[] }) {
  return (
    <section className="panel">
      <h2>Tapahtumaloki</h2>
      {log.length === 0 ? (
        <p>Ei tapahtumia vielä.</p>
      ) : (
        <ul className="log">
          {/* The reducer already stores the newest entry first */}
          {log.map((entry, i) => (
            <li key={`${entry.time}-${i}`}>
              <time dateTime={entry.time}>{formatTime(entry.time)}</time> {entry.text}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}