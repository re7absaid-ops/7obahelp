const fmt = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");

export function googleCalendarUrl(title: string, dueISO: string, details = "") {
  const start = new Date(dueISO);
  const end = new Date(start.getTime() + 30 * 60000);
  const q = new URLSearchParams({ action: "TEMPLATE", text: title, dates: `${fmt(start)}/${fmt(end)}`, details });
  return `https://calendar.google.com/calendar/render?${q.toString()}`;
}

const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");

export function icsContent(id: string, title: string, dueISO: string, leadMin: number) {
  const start = new Date(dueISO);
  const end = new Date(start.getTime() + 30 * 60000);
  const trigger = leadMin === 0 ? "PT0S" : `-PT${leadMin}M`;
  return [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//7oba//Reminders//EN", "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT", `UID:${id}@7oba`, `DTSTAMP:${fmt(new Date())}`, `DTSTART:${fmt(start)}`, `DTEND:${fmt(end)}`,
    `SUMMARY:${esc(title)}`,
    "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${esc(title)}`, `TRIGGER:${trigger}`, "END:VALARM",
    "END:VEVENT", "END:VCALENDAR",
  ].join("\r\n");
}

export function downloadIcs(id: string, title: string, dueISO: string, leadMin: number) {
  const blob = new Blob([icsContent(id, title, dueISO, leadMin)], { type: "text/calendar;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "7oba-reminder.ics";
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

export function toLocalInput(iso: string) {
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}
