// One ordered description of the CV, shared by every export: the text PDF,
// the Word file and the "What an ATS sees" plain text. Keeping a single model
// means they can never disagree about what's on the CV or in what order.
//
// The order is the one applicant tracking systems (ATS) handle best:
// name → title → contact → summary → skills → experience → education.

import { byMostRecent, formatRange } from "../helpers/DateHelper";
import { parseBullets } from "../helpers/formatText";
import { prettyUrl } from "../helpers/validation";

// "Cut costs by **30%**" → [{ text: "Cut costs by ", bold: false }, { text: "30%", bold: true }]
export function boldSegments(text) {
  const segments = [];
  const pattern = /\*\*(.+?)\*\*/g;
  let last = 0;
  let match;
  while ((match = pattern.exec(text)) !== null) {
    if (match.index > last) segments.push({ text: text.slice(last, match.index), bold: false });
    segments.push({ text: match[1], bold: true });
    last = match.index + match[0].length;
  }
  if (last < text.length) segments.push({ text: text.slice(last), bold: false });
  return segments;
}

export function buildCvModel(cv) {
  const p = cv.personalInformation;
  const name = [p.firstName, p.lastName].filter(Boolean).join(" ").trim() || "Your Name";

  const contact = [
    p.email && { label: "Email", text: p.email, url: `mailto:${p.email}` },
    p.phone && { label: "Phone", text: p.phone, url: `tel:${p.phone.replace(/\s/g, "")}` },
    p.address && { label: "Location", text: p.address },
  ].filter(Boolean);

  const links = [
    p.github && { label: "GitHub", text: prettyUrl(p.github), url: p.github },
    p.linkedin && { label: "LinkedIn", text: prettyUrl(p.linkedin), url: p.linkedin },
  ].filter(Boolean);

  const experience = [...cv.experienceList].sort(byMostRecent).map((e) => ({
    title: e.position,
    org: [e.company, e.city].filter(Boolean).join(", "),
    dates: formatRange(e.fromDate, e.toDate, e.current),
    bullets: parseBullets(e.description).map(boldSegments),
  }));

  const education = [...cv.educationList].sort(byMostRecent).map((e) => ({
    title: [e.degree, e.subject].filter(Boolean).join(", "),
    org: [e.university, e.city].filter(Boolean).join(", "),
    dates: formatRange(e.fromDate, e.toDate, e.current),
    bullets: [],
  }));

  return {
    name,
    firstName: p.firstName,
    lastName: p.lastName,
    title: p.title,
    photo: p.photo,
    contact,
    links,
    summary: p.description.trim(),
    skills: cv.skills || [],
    experience,
    education,
    layout: cv.layout === "single" ? "single" : "classic",
  };
}

// Roughly what an ATS extracts from the text PDF or Word file: plain text, in reading order.
export function cvToPlainText(cv) {
  const m = buildCvModel(cv);
  const lines = [m.name.toUpperCase()];
  if (m.title) lines.push(m.title);
  const details = [...m.contact, ...m.links].map((d) => `${d.label}: ${d.text}`);
  if (details.length) lines.push(details.join(" | "));

  const section = (heading, body) => {
    if (!body.length) return;
    lines.push("", heading.toUpperCase(), ...body);
  };

  section("Summary", m.summary ? [m.summary] : []);
  section("Skills", m.skills.length ? [m.skills.join(", ")] : []);

  const entries = (items) =>
    items.flatMap((item, i) => [
      ...(i > 0 ? [""] : []),
      [item.title, item.org].filter(Boolean).join(" - "),
      ...(item.dates ? [item.dates.replace("–", "-")] : []),
      ...item.bullets.map((segments) => `- ${segments.map((s) => s.text).join("")}`),
    ]);
  section("Experience", entries(m.experience));
  section("Education", entries(m.education));

  return lines.join("\n");
}

export function fileBaseName(cv) {
  const p = cv.personalInformation;
  // Keep letters, digits and combining marks (e.g. the vowel signs in "अनिश"); drop anything else.
  const name = [p.firstName, p.lastName].filter(Boolean).join("-").replace(/[^\p{L}\p{M}\p{N}-]+/gu, "");
  return `${name || "My"}-CV`;
}

// Starts a download of a Blob in the browser.
export function saveBlob(blob, fileName) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
