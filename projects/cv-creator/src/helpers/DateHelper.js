import { format, parse, isValid } from "date-fns";

// CV dates only need a month and year, stored as "YYYY-MM" strings
// so they save to localStorage cleanly.

function toMonthString(date) {
  return date && isValid(date) ? format(date, "yyyy-MM") : "";
}

function fromMonthString(value) {
  if (!value) return null;
  const date = parse(value.slice(0, 7), "yyyy-MM", new Date());
  return isValid(date) ? date : null;
}

function formatMonth(value) {
  const date = fromMonthString(value);
  return date ? format(date, "MMM yyyy") : "";
}

function formatRange(from, to, current) {
  const end = current ? "Present" : formatMonth(to);
  return [formatMonth(from), end].filter(Boolean).join(" – ");
}

// Most recent first: ongoing entries, then by end date, then by start date.
function byMostRecent(a, b) {
  const endA = a.current ? "9999" : a.toDate || a.fromDate || "";
  const endB = b.current ? "9999" : b.toDate || b.fromDate || "";
  return endB.localeCompare(endA) || (b.fromDate || "").localeCompare(a.fromDate || "");
}

export { toMonthString, fromMonthString, formatMonth, formatRange, byMostRecent };
