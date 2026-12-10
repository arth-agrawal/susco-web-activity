/** "2026-12-08" → "8 Dec 2026" (en-IN, UTC so it never shifts a day). */
export function formatIsoDate(iso: string): string {
  return new Date(`${iso.slice(0, 10)}T00:00:00Z`).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}
