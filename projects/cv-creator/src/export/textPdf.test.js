// @vitest-environment node
// Checks the downloaded PDF the way an ATS would: by pulling the text back out.
import { jsPDF } from "jspdf";
import * as pdfjs from "pdfjs-dist/legacy/build/pdf.mjs";
import { buildTextPdf, cleanText, unsupportedCharacters } from "./textPdf";
import { cvToPlainText, fileBaseName } from "./cvModel";
import sampleCv from "../sampleData";

async function extractText(doc) {
  const data = new Uint8Array(doc.output("arraybuffer"));
  const pdf = await pdfjs.getDocument({
    data,
    isEvalSupported: false,
    standardFontDataUrl: new URL("../../node_modules/pdfjs-dist/standard_fonts/", import.meta.url).href,
  }).promise;
  const pages = [];
  for (let i = 1; i <= pdf.numPages; i++) {
    const content = await (await pdf.getPage(i)).getTextContent();
    pages.push(content.items.map((item) => item.str).join(" "));
  }
  return { text: pages.join("\n").replace(/\s+/g, " "), pages: pdf.numPages };
}

// Index of each phrase in the text; -1 if missing.
const positions = (text, phrases) => phrases.map((p) => text.indexOf(p));

for (const layout of ["classic", "single"]) {
  test(`the ${layout} PDF contains real text in reading order`, async () => {
    const { text, pages } = await extractText(buildTextPdf(jsPDF, { ...sampleCv, layout }));
    expect(pages).toBe(1);

    const order = positions(text, [
      "Jane",
      "Doe",
      "jane.doe@example.com",
      "Summary".toUpperCase(),
      "Experience".toUpperCase(),
      "Software Engineer",
      "Education".toUpperCase(),
      "University of Example",
    ]);
    order.forEach((index) => expect(index).toBeGreaterThanOrEqual(0)); // everything is there
    expect(order).toEqual([...order].sort((a, b) => a - b)); // and in this order

    // Skills, bold numbers and dates come through as text too.
    expect(text).toContain("TypeScript");
    expect(text).toContain("50k");
    expect(text).toContain("Mar 2021 - Present");
  });
}

test("a long CV flows onto a second page", async () => {
  const many = Array.from({ length: 12 }, (_, i) => ({
    ...sampleCv.experienceList[0],
    id: `job-${i}`,
    position: `Job number ${i + 1}`,
    fromDate: `20${10 + i}-01`,
  }));
  const { text, pages } = await extractText(buildTextPdf(jsPDF, { ...sampleCv, layout: "single", experienceList: many }));
  expect(pages).toBeGreaterThan(1);
  expect(text).toContain("Job number 1");
  expect(text).toContain("Job number 12");
});

test("typographic characters are swapped for ones the PDF font has", () => {
  expect(cleanText("Mar 2021 – Present “quoted” €5…")).toBe('Mar 2021 - Present "quoted" EUR 5...');
  expect(unsupportedCharacters(sampleCv)).toEqual([]);
  const nepali = { ...sampleCv, personalInformation: { ...sampleCv.personalInformation, firstName: "अनिश" } };
  expect(unsupportedCharacters(nepali).length).toBeGreaterThan(0);
});

test("file names keep accents and combining marks", () => {
  const named = (firstName, lastName) => fileBaseName({ ...sampleCv, personalInformation: { ...sampleCv.personalInformation, firstName, lastName } });
  expect(named("Zoë", "O'Neil")).toBe("Zoë-ONeil-CV");
  expect(named("अनिश", "Doe")).toBe("अनिश-Doe-CV");
  expect(named("", "")).toBe("My-CV");
});

test("the plain-text view lists sections in ATS order", () => {
  const text = cvToPlainText(sampleCv);
  const order = positions(text, ["JANE DOE", "Email: jane.doe@example.com", "SUMMARY", "SKILLS", "EXPERIENCE", "EDUCATION"]);
  order.forEach((index) => expect(index).toBeGreaterThanOrEqual(0));
  expect(order).toEqual([...order].sort((a, b) => a - b));
  expect(text).toContain("- Led the move from class components to hooks, cutting bundle size by 20%");
  expect(text).not.toContain("**");
});
