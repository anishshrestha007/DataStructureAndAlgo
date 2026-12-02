// Builds the CV as a Word (.docx) file. It's always single-column: that's what
// applicant tracking systems read most reliably, and it's easy to edit in Word.
// Bullets use Word's real list formatting and headings use Word's heading styles.

import { buildCvModel } from "./cvModel";

const ACCENT = "1D4ED8";
const MUTED = "6B7280";
const PAGE = { width: 11906, height: 16838, margin: 1134 }; // A4 with 2 cm margins, in twips
const TEXT_WIDTH = PAGE.width - PAGE.margin * 2;

// `docx` is passed in so the (large) library is only loaded when someone downloads.
export function buildDocx(docx, cv) {
  const { Document, Paragraph, TextRun, ExternalHyperlink, HeadingLevel, TabStopType, BorderStyle, LevelFormat, AlignmentType } = docx;
  const model = buildCvModel(cv);
  const children = [];

  // Name: first name regular, last name bold, like the on-screen CV.
  children.push(
    new Paragraph({
      spacing: { after: 40 },
      children: [
        new TextRun({ text: model.firstName || (model.lastName ? "" : "Your"), size: 48 }),
        new TextRun({ text: model.firstName && model.lastName ? " " : "", size: 48 }),
        new TextRun({ text: model.lastName || (model.firstName ? "" : "Name"), size: 48, bold: true }),
      ],
    })
  );
  if (model.title) {
    // allCaps changes how it looks, not the text itself, so ATS still reads "Software Engineer".
    children.push(
      new Paragraph({
        spacing: { after: 80 },
        children: [new TextRun({ text: model.title, bold: true, allCaps: true, color: ACCENT, size: 22 })],
      })
    );
  }

  const details = [...model.contact, ...model.links];
  if (details.length) {
    const runs = [];
    details.forEach((d, i) => {
      if (i > 0) runs.push(new TextRun({ text: "  |  ", color: "CBD5E1" }));
      runs.push(new TextRun({ text: `${d.label}: `, bold: true }));
      runs.push(
        d.url
          ? new ExternalHyperlink({ link: d.url, children: [new TextRun({ text: d.text, color: MUTED })] })
          : new TextRun({ text: d.text, color: MUTED })
      );
    });
    children.push(
      new Paragraph({
        spacing: { after: 120 },
        border: { bottom: { color: ACCENT, space: 8, style: BorderStyle.SINGLE, size: 18 } },
        children: runs,
      })
    );
  }

  const heading = (text) =>
    new Paragraph({
      heading: HeadingLevel.HEADING_2,
      spacing: { before: 280, after: 100 },
      children: [new TextRun({ text, bold: true, allCaps: true, color: ACCENT, size: 21 })],
    });

  const runsFor = (segments) => segments.map((s) => new TextRun({ text: s.text, bold: s.bold }));

  const entries = (items) => {
    items.forEach((item, index) => {
      // Title on the left, dates on the right (using a right-aligned tab stop).
      children.push(
        new Paragraph({
          spacing: { before: index ? 200 : 0 },
          keepNext: true,
          tabStops: [{ type: TabStopType.RIGHT, position: TEXT_WIDTH }],
          children: [
            new TextRun({ text: item.title || "", bold: true, size: 22 }),
            ...(item.dates ? [new TextRun({ text: `\t${item.dates}`, color: MUTED, size: 19 })] : []),
          ],
        })
      );
      if (item.org) {
        children.push(new Paragraph({ keepNext: item.bullets.length > 0, children: [new TextRun({ text: item.org, color: MUTED })] }));
      }
      item.bullets.forEach((segments) => {
        children.push(new Paragraph({ numbering: { reference: "cv-bullets", level: 0 }, spacing: { before: 40 }, children: runsFor(segments) }));
      });
    });
  };

  if (model.summary) {
    children.push(heading("Summary"), new Paragraph({ children: [new TextRun(model.summary)] }));
  }
  if (model.skills.length) {
    children.push(heading("Skills"), new Paragraph({ children: [new TextRun(model.skills.join(", "))] }));
  }
  if (model.experience.length) {
    children.push(heading("Experience"));
    entries(model.experience);
  }
  if (model.education.length) {
    children.push(heading("Education"));
    entries(model.education);
  }

  return new Document({
    creator: "CV Creator",
    title: `${model.name} - CV`,
    description: "Curriculum vitae",
    styles: {
      default: { document: { run: { font: "Calibri", size: 21, color: "1F2937" }, paragraph: { spacing: { line: 276 } } } },
    },
    numbering: {
      config: [
        {
          reference: "cv-bullets",
          levels: [
            {
              level: 0,
              format: LevelFormat.BULLET,
              text: "•",
              alignment: AlignmentType.LEFT,
              style: { paragraph: { indent: { left: 360, hanging: 240 } } },
            },
          ],
        },
      ],
    },
    sections: [
      {
        properties: {
          page: {
            size: { width: PAGE.width, height: PAGE.height },
            margin: { top: PAGE.margin, right: PAGE.margin, bottom: PAGE.margin, left: PAGE.margin },
          },
        },
        children,
      },
    ],
  });
}
