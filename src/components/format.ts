import type { ShiftStatus } from "../domain/types";
import type { Category } from "../domain/substitutes";

const WEEKDAYS = ["su", "ma", "ti", "ke", "to", "pe", "la"];

/** "2026-12-07" -> "ma 7.12." */
export function formatDate(date: string): string {
  const d = new Date(`${date}T00:00:00Z`);
  return `${WEEKDAYS[d.getUTCDay()]} ${d.getUTCDate()}.${d.getUTCMonth() + 1}.`;
}

/** ISO timestamp -> local "18:52" */
export function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString("fi-FI", { hour: "2-digit", minute: "2-digit" });
}

// Status is always shown as text too, never by color alone
export const STATUS_LABELS: Record<ShiftStatus, string> = {
  vahvistettu: "Vahvistettu",
  avoin: "Avoin",
  odottaa_suostumusta: "Odottaa suostumusta",
  kasittelyyn: "Käsittelyyn",
};

export const CATEGORY_LABELS: Record<Category, string> = {
  normaali: "Normaali",
  vaihteleva: "Vaihteleva työaika",
  lisatyo: "Lisätyö",
  ylityo: "Ylityö",
};