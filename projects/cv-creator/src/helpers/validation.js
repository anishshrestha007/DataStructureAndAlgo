// Form validation for the CV.
// Every validate* function returns { fieldName: "message" } for each problem;
// an empty object means everything is fine.

// Maximum lengths. Inputs also use these as maxLength, so you can't type past them;
// the checks here catch older saved drafts and pasted text.
export const LIMITS = {
  name: 50,
  title: 80,
  email: 254,
  address: 100,
  url: 200,
  summary: 600,
  entryText: 100,
  description: 1000,
  skill: 40,
};

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
// Letters from any language, plus spaces, hyphens, apostrophes and full stops (e.g. "Mary-Jane O'Neil Jr.")
const NAME = /^\p{L}[\p{L}\p{M}' .-]*$/u;
const PHONE_CHARS = /^\+?[\d\s().-]+$/;

function parseUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:" ? url : null;
  } catch (e) {
    return null;
  }
}

// Adds https:// when someone types "github.com/me". Used when a link field loses focus.
export function normalizeUrl(value) {
  const trimmed = value.trim();
  if (!trimmed || /^[a-z][a-z\d+.-]*:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed.replace(/^\/+/, "")}`;
}

function checkLength(errors, field, value, max, label) {
  if (value.length > max) errors[field] = `${label} can be at most ${max} characters`;
}

function checkName(errors, field, value, label) {
  const v = value.trim();
  if (!v) errors[field] = `Enter your ${label.toLowerCase()}`;
  else if (v.length > LIMITS.name) errors[field] = `${label} can be at most ${LIMITS.name} characters`;
  else if (!NAME.test(v)) errors[field] = "Use letters, spaces, hyphens or apostrophes only";
}

function checkProfileLink(errors, field, value, { host, pathPrefix, example }) {
  if (!value.trim()) return;
  const url = parseUrl(value.trim());
  if (!url) {
    errors[field] = `Enter a full link, like ${example}`;
    return;
  }
  const hostname = url.hostname.replace(/^www\./, "");
  const rightSite = hostname === host || hostname.endsWith(`.${host}`);
  const path = url.pathname.replace(/\/+$/, "");
  if (!rightSite || !path.startsWith(pathPrefix) || path.length <= pathPrefix.length) {
    errors[field] = `Use your profile link, like ${example}`;
  } else if (value.length > LIMITS.url) {
    errors[field] = `Links can be at most ${LIMITS.url} characters`;
  }
}

export function validatePersonal(info) {
  const errors = {};
  checkName(errors, "firstName", info.firstName, "First name");
  checkName(errors, "lastName", info.lastName, "Last name");
  checkLength(errors, "title", info.title.trim(), LIMITS.title, "Job title");

  const email = info.email.trim();
  if (!email) errors.email = "Enter your email address";
  else if (email.length > LIMITS.email || !EMAIL.test(email)) errors.email = "Enter an email like name@example.com";

  const phone = info.phone.trim();
  if (phone) {
    const digits = phone.replace(/\D/g, "").length;
    if (!PHONE_CHARS.test(phone)) errors.phone = "Use digits, spaces, brackets, dashes and an optional + only";
    else if (digits < 7 || digits > 15) errors.phone = "Phone numbers have between 7 and 15 digits";
  }

  checkLength(errors, "address", info.address.trim(), LIMITS.address, "Location");
  checkProfileLink(errors, "github", info.github, {
    host: "github.com",
    pathPrefix: "/",
    example: "https://github.com/your-name",
  });
  checkProfileLink(errors, "linkedin", info.linkedin, {
    host: "linkedin.com",
    pathPrefix: "/in/",
    example: "https://www.linkedin.com/in/your-name",
  });
  checkLength(errors, "description", info.description, LIMITS.summary, "Your summary");
  return errors;
}

// The current month as "YYYY-MM" (dates in the CV can't be in the future).
export function thisMonth(now = new Date()) {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

// fields: [{ name, label, required, maxLength }] from the section's config.
// existing: the entries already added, to catch duplicates. editingId: the entry being edited.
export function validateEntry(entry, fields, { existing = [], editingId = null, now = thisMonth() } = {}) {
  const errors = {};
  fields.forEach((f) => {
    const value = String(entry[f.name] || "").trim();
    const max = f.maxLength || LIMITS.entryText;
    if (f.required && !value) errors[f.name] = `Enter the ${f.label.toLowerCase()}`;
    else if (value.length > max) errors[f.name] = `${f.label} can be at most ${max} characters`;
  });

  if (!entry.fromDate) errors.fromDate = "Pick a start month and year";
  else if (entry.fromDate > now) errors.fromDate = "The start can't be in the future";

  if (!entry.current) {
    if (!entry.toDate) errors.toDate = "Pick an end month and year, or tick the box below";
    else if (entry.toDate > now) errors.toDate = "The end can't be in the future. Still there? Tick the box below";
    else if (entry.fromDate && entry.toDate < entry.fromDate) errors.toDate = "The end can't be before the start";
  }

  // Same text in every field and the same start date counts as a duplicate.
  const key = (e) =>
    [...fields.map((f) => String(e[f.name] || "").trim().toLowerCase()), e.fromDate].join("|");
  if (!Object.keys(errors).length && existing.some((e) => e.id !== editingId && key(e) === key(entry))) {
    errors.form = "You've already added this one";
  }
  return errors;
}

// True when any field of an entry form has something typed in it.
export function hasEntryContent(entry, fields) {
  return fields.some((f) => String(entry[f.name] || "").trim()) || Boolean(entry.fromDate || entry.toDate);
}

// "https://www.linkedin.com/in/x/" → "linkedin.com/in/x"
export function prettyUrl(value) {
  return value.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");
}
