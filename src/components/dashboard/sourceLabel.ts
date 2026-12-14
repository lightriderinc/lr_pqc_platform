/** Where an uploaded scan came from, for people. */
export function sourceLabel(source: string, client: string | null): string {
  if (client) return client;
  if (source === "veloce-desktop") return "Veloce Desktop";
  if (source === "sdk") return "SDK";
  return source;
}

export function formatWhen(iso: string): string {
  const d = new Date(iso);
  return `${d.toLocaleDateString(undefined, { dateStyle: "medium" })}, ${d.toLocaleTimeString(undefined, { timeStyle: "short" })}`;
}
