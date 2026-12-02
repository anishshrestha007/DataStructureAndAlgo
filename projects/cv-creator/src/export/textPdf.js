// Builds the CV as a real, text-based PDF with jsPDF's drawing commands.
// Unlike a screenshot, the text can be selected, searched, and read by applicant
// tracking systems (ATS). Text is drawn in reading order (name → contact → summary
// → skills → experience → education), which is the order text-extraction tools use.

import { buildCvModel } from "./cvModel";

// ---------- Characters ----------
// jsPDF's built-in Helvetica covers Latin-1 (é, ü, ñ, £…), not typographic extras.
const REPLACEMENTS = {
  "–": "-", // en dash
  "—": "-", // em dash
  "‘": "'",
  "’": "'",
  "“": '"',
  "”": '"',
  "•": "-", // bullet
  "…": "...",
  "€": "EUR ",
  "™": "(TM)",
  " ": " ",
  " ": " ",
  " ": " ",
};

export function cleanText(text = "") {
  return String(text).replace(/[–—‘’“”•…€™   ]/g, (c) => REPLACEMENTS[c]);
}

// Characters the built-in font can't show (e.g. Devanagari or emoji), after cleaning.
export function unsupportedCharacters(cv) {
  // Every text value in the CV, without the photo (which is image data, not text).
  const all = JSON.stringify({ ...cv, personalInformation: { ...cv.personalInformation, photo: "" } });
  const found = new Set();
  for (const ch of cleanText(all)) {
    if (ch.codePointAt(0) > 0xff) found.add(ch);
  }
  return [...found];
}

// ---------- Page and style ----------
const PAGE = { width: 595.28, height: 841.89 }; // A4 in points
const COLOR = {
  ink: [31, 41, 55],
  muted: [107, 114, 128],
  accent: [29, 78, 216],
  rule: [203, 213, 225],
  side: [30, 41, 59],
  sideInk: [226, 232, 240],
  sideMuted: [148, 163, 184],
  white: [255, 255, 255],
};

// A column of text that flows onto the next page when it runs out of room.
function makeColumn(doc, { x, width, top, bottom, nextTop = top, onNewPage }) {
  return {
    x,
    width,
    y: top,
    page: 1,
    bottom,
    nextTop,
    // Makes sure `height` fits below the cursor; otherwise moves to the next page.
    ensure(height) {
      doc.setPage(this.page);
      if (this.y + height <= this.bottom) return;
      this.page += 1;
      if (this.page > doc.getNumberOfPages()) {
        doc.addPage();
        onNewPage?.();
      }
      doc.setPage(this.page);
      this.y = this.nextTop;
    },
  };
}

function setStyle(doc, { size, bold = false, color = COLOR.ink }) {
  doc.setFont("helvetica", bold ? "bold" : "normal");
  doc.setFontSize(size);
  doc.setTextColor(...color);
}

// Splits [{ text, bold }] segments into lines that fit `maxWidth`.
function wrapSegments(doc, segments, maxWidth, size) {
  const words = [];
  segments.forEach(({ text, bold }) => {
    cleanText(text)
      .split(/(\s+)/)
      .forEach((part) => {
        if (!part) return;
        if (/^\s+$/.test(part)) {
          if (words.length) words[words.length - 1].spaceAfter = true;
          return;
        }
        words.push({ text: part, bold, spaceAfter: false });
      });
  });

  const lines = [];
  let line = [];
  let width = 0;
  doc.setFontSize(size);
  const spaceWidth = (() => {
    doc.setFont("helvetica", "normal");
    return doc.getTextWidth(" ");
  })();

  words.forEach((word, i) => {
    doc.setFont("helvetica", word.bold ? "bold" : "normal");
    let wordWidth = doc.getTextWidth(word.text);
    const gap = line.length && words[i - 1]?.spaceAfter ? spaceWidth : 0;
    if (line.length && width + gap + wordWidth > maxWidth) {
      lines.push(line);
      line = [];
      width = 0;
    }
    // A single word longer than the line (e.g. a long link) is broken up.
    if (wordWidth > maxWidth) {
      const pieces = doc.splitTextToSize(word.text, maxWidth);
      pieces.slice(0, -1).forEach((p) => lines.push([{ text: p, bold: word.bold, x: 0 }]));
      word = { ...word, text: pieces[pieces.length - 1] };
      wordWidth = doc.getTextWidth(word.text);
    }
    const spaceBefore = line.length > 0 && Boolean(words[i - 1]?.spaceAfter);
    const x = line.length ? width + (spaceBefore ? spaceWidth : 0) : 0;
    line.push({ text: word.text, bold: word.bold, x, spaceBefore });
    width = x + wordWidth;
  });
  if (line.length) lines.push(line);
  return lines;
}

// Draws wrapped rich text in a column, moving to a new page between lines if needed.
// onFirstLine runs after the first line is drawn, so anything it adds (dates, bullet dots)
// comes after that line in the reading order.
function drawRich(doc, col, segments, { size, color = COLOR.ink, indent = 0, lineHeight = 1.4, onFirstLine } = {}) {
  const lines = wrapSegments(doc, segments, col.width - indent, size);
  const step = size * lineHeight;
  lines.forEach((line, i) => {
    col.ensure(step);
    // Each word is placed at its own measured position, so viewers whose stand-in
    // font is slightly wider can't let a long line creep over the next word. Each
    // word also carries its real trailing space, so text extraction (and ATS
    // software) reads "TypeScript, React", not "TypeScript,React".
    line.forEach((word, w) => {
      const next = line[w + 1];
      setStyle(doc, { size, bold: word.bold, color });
      doc.text(word.text + (next?.spaceBefore ? " " : ""), col.x + indent + word.x, col.y, { baseline: "top" });
    });
    if (i === 0) onFirstLine?.(col.y);
    col.y += step;
  });
}

function drawHeading(doc, col, text, { color = COLOR.accent, size = 9.5, space = 16 } = {}) {
  col.ensure(size * 1.4 + 24); // keep a heading with at least a line of what follows
  col.y += space;
  setStyle(doc, { size, bold: true, color });
  // No letter spacing: spaced letters are extracted as "S U M M A R Y", which ATS software can't match.
  doc.text(text.toUpperCase(), col.x, col.y, { baseline: "top" });
  col.y += size * 1.4 + 4;
}

function drawEntries(doc, col, items) {
  items.forEach((item, index) => {
    if (index > 0) col.y += 8;
    const dates = cleanText(item.dates);
    setStyle(doc, { size: 9, color: COLOR.muted });
    const datesWidth = dates ? doc.getTextWidth(dates) + 10 : 0;

    // Title on the left, dates on the right of its first line.
    const titleCol = { ...col, width: col.width - datesWidth, ensure: col.ensure.bind(col) };
    Object.defineProperty(titleCol, "y", { get: () => col.y, set: (v) => (col.y = v) });
    drawRich(doc, titleCol, [{ text: item.title || "", bold: true }], {
      size: 11,
      lineHeight: 1.3,
      onFirstLine: (y) => {
        if (!dates) return;
        setStyle(doc, { size: 9, color: COLOR.muted });
        doc.text(dates, col.x + col.width, y + 1.5, { baseline: "top", align: "right" });
      },
    });
    if (item.org) drawRich(doc, col, [{ text: item.org }], { size: 9.5, color: COLOR.muted, lineHeight: 1.35 });

    item.bullets.forEach((segments) => {
      col.y += 2;
      drawRich(doc, col, segments, {
        size: 9.5,
        indent: 11,
        lineHeight: 1.4,
        onFirstLine: (y) => {
          doc.setFillColor(...COLOR.accent);
          doc.circle(col.x + 3.5, y + 4.6, 1.5, "F");
        },
      });
    });
  });
}

function drawSections(doc, col, model, { includeSkills }) {
  if (model.summary) {
    drawHeading(doc, col, "Summary");
    drawRich(doc, col, [{ text: model.summary }], { size: 10 });
  }
  if (includeSkills && model.skills.length) {
    drawHeading(doc, col, "Skills");
    drawRich(doc, col, [{ text: model.skills.join(", ") }], { size: 10 });
  }
  if (model.experience.length) {
    drawHeading(doc, col, "Experience");
    drawEntries(doc, col, model.experience);
  }
  if (model.education.length) {
    drawHeading(doc, col, "Education");
    drawEntries(doc, col, model.education);
  }
}

function drawName(doc, col, model, size = 26) {
  col.ensure(size * 1.2);
  const first = cleanText(model.firstName || (model.lastName ? "" : "Your"));
  const last = cleanText(model.lastName || (model.firstName ? "" : "Name"));
  setStyle(doc, { size, color: COLOR.ink });
  doc.text(first, col.x, col.y, { baseline: "top" });
  const gap = first ? doc.getTextWidth(`${first} `) : 0;
  setStyle(doc, { size, bold: true, color: COLOR.ink });
  doc.text(last, col.x + gap, col.y, { baseline: "top" });
  col.y += size * 1.2;
  if (model.title) {
    setStyle(doc, { size: 11, bold: true, color: COLOR.accent });
    doc.text(cleanText(model.title).toUpperCase(), col.x, col.y + 2, { baseline: "top" });
    col.y += 18;
  }
}

function drawRule(doc, col, color = COLOR.accent, width = 2.2) {
  col.y += 8;
  doc.setDrawColor(...color);
  doc.setLineWidth(width);
  doc.line(col.x, col.y, col.x + col.width, col.y);
  col.y += 4;
}

// "Email: x | Phone: y | GitHub: z", wrapping between items, with clickable links.
function drawDetailsLine(doc, col, details) {
  const size = 9.5;
  const step = size * 1.6;
  let x = 0;
  col.ensure(step);
  details.forEach((d, i) => {
    const label = `${d.label}: `;
    const value = cleanText(d.text);
    const sep = i > 0 ? "  |  " : "";
    setStyle(doc, { size, bold: true });
    const labelWidth = doc.getTextWidth(label);
    setStyle(doc, { size });
    const valueWidth = doc.getTextWidth(value);
    const sepWidth = doc.getTextWidth(sep);
    if (x > 0 && x + sepWidth + labelWidth + valueWidth > col.width) {
      col.y += step;
      col.ensure(step);
      x = 0;
    } else if (sep) {
      setStyle(doc, { size, color: COLOR.rule });
      doc.text(sep, col.x + x, col.y, { baseline: "top" });
      x += sepWidth;
    }
    setStyle(doc, { size, bold: true });
    doc.text(label, col.x + x, col.y, { baseline: "top" });
    x += labelWidth;
    setStyle(doc, { size, color: COLOR.muted });
    doc.text(value, col.x + x, col.y, { baseline: "top" });
    if (d.url) doc.link(col.x + x, col.y, valueWidth, size * 1.2, { url: d.url });
    x += valueWidth;
  });
  col.y += step;
}

function drawPhoto(doc, photo, x, y, size) {
  try {
    // Round crop: clip to a circle, draw the image, then restore.
    doc.saveGraphicsState();
    doc.circle(x + size / 2, y + size / 2, size / 2, null);
    doc.clip();
    doc.discardPath();
    doc.addImage(photo, "JPEG", x, y, size, size);
    doc.restoreGraphicsState();
  } catch (e) {
    try {
      doc.restoreGraphicsState();
    } catch (ignored) {
      /* nothing to restore */
    }
    doc.addImage(photo, "JPEG", x, y, size, size); // square, if clipping isn't available
  }
}

function drawSidebar(doc, col, model) {
  if (model.photo) {
    const size = 96;
    col.ensure(size + 10);
    drawPhoto(doc, model.photo, col.x + (col.width - size) / 2, col.y, size);
    col.y += size + 6;
  }

  const sideHeading = (text) => drawHeading(doc, col, text, { color: COLOR.white, size: 9, space: 18 });

  if (model.contact.length) {
    sideHeading("Contact");
    model.contact.forEach((d) => {
      drawRich(doc, col, [{ text: d.label }], { size: 8, color: COLOR.sideMuted, lineHeight: 1.3 });
      const startY = col.y;
      drawRich(doc, col, [{ text: d.text }], { size: 9.5, color: COLOR.sideInk, lineHeight: 1.35 });
      if (d.url) doc.link(col.x, startY, col.width, col.y - startY, { url: d.url });
      col.y += 5;
    });
  }

  if (model.links.length) {
    sideHeading("Links");
    model.links.forEach((d) => {
      drawRich(doc, col, [{ text: d.label }], { size: 8, color: COLOR.sideMuted, lineHeight: 1.3 });
      const startY = col.y;
      drawRich(doc, col, [{ text: d.text }], { size: 9.5, color: COLOR.sideInk, lineHeight: 1.35 });
      doc.link(col.x, startY, col.width, col.y - startY, { url: d.url });
      col.y += 5;
    });
  }

  if (model.skills.length) {
    sideHeading("Skills");
    // Skills as outlined "pills" that wrap across lines; the text stays real text.
    const size = 8.5;
    const padX = 6;
    const lineStep = 10;
    const gap = 5;
    let x = 0;
    let rowHeight = 15;
    model.skills.forEach((skill) => {
      const text = cleanText(skill);
      setStyle(doc, { size, color: COLOR.sideInk });
      const textWidth = doc.getTextWidth(text);
      const fits = textWidth + padX * 2 <= col.width;
      // A skill too long for the sidebar wraps onto extra lines inside a taller pill.
      const lines = fits ? [text] : doc.splitTextToSize(text, col.width - padX * 2 - 2);
      const width = fits ? textWidth + padX * 2 : col.width;
      const height = 15 + (lines.length - 1) * lineStep;
      if (x > 0 && x + width > col.width) {
        x = 0;
        col.y += rowHeight + gap;
        rowHeight = 15;
      }
      col.ensure(height + gap);
      doc.setDrawColor(...COLOR.sideMuted);
      doc.setLineWidth(0.6);
      doc.roundedRect(col.x + x, col.y, width, height, 7, 7, "S");
      setStyle(doc, { size, color: COLOR.sideInk });
      lines.forEach((l, i) => doc.text(l, col.x + x + padX, col.y + 3.6 + i * lineStep, { baseline: "top" }));
      rowHeight = Math.max(rowHeight, height);
      x += width + gap;
    });
    col.y += rowHeight + gap;
  }
}

// Builds the PDF and returns the jsPDF document. `jsPDF` is passed in so the
// (large) library can be loaded only when someone downloads.
export function buildTextPdf(jsPDF, cv) {
  const model = buildCvModel(cv);
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  doc.setProperties({ title: `${cleanText(model.name)} - CV`, subject: "Curriculum vitae", author: cleanText(model.name), creator: "CV Creator" });
  doc.setLanguage?.("en-GB");

  if (model.layout === "single") {
    const margin = 56;
    const col = makeColumn(doc, { x: margin, width: PAGE.width - margin * 2, top: margin, bottom: PAGE.height - margin, nextTop: 48 });
    drawName(doc, col, model);
    const details = [...model.contact, ...model.links];
    if (details.length) {
      col.y += 4;
      drawDetailsLine(doc, col, details);
    }
    drawRule(doc, col);
    drawSections(doc, col, model, { includeSkills: true });
    return doc;
  }

  // Classic: a dark sidebar on every page, with the main column beside it.
  const sideWidth = 178;
  const paintSidebar = () => {
    doc.setFillColor(...COLOR.side);
    doc.rect(0, 0, sideWidth, PAGE.height, "F");
  };
  paintSidebar();
  const main = makeColumn(doc, {
    x: sideWidth + 32,
    width: PAGE.width - sideWidth - 32 - 36,
    top: 48,
    bottom: PAGE.height - 48,
    nextTop: 44,
    onNewPage: paintSidebar,
  });
  const side = makeColumn(doc, { x: 22, width: sideWidth - 44, top: 40, bottom: PAGE.height - 40, nextTop: 40, onNewPage: paintSidebar });

  // Reading order: name first, then the sidebar's contact details, then the main sections.
  drawName(doc, main, model);
  drawRule(doc, main);
  drawSidebar(doc, side, model);
  drawSections(doc, main, model, { includeSkills: false });
  return doc;
}
