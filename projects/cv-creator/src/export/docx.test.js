// @vitest-environment node
// Opens the generated .docx (a zip file) and reads the text Word and ATS software will see.
import * as docx from "docx";
import { unzipSync, strFromU8 } from "fflate";
import { buildDocx } from "./docx";
import sampleCv from "../sampleData";

async function docxText(cv) {
  const buffer = await docx.Packer.toBuffer(buildDocx(docx, cv));
  const files = unzipSync(new Uint8Array(buffer));
  const xml = strFromU8(files["word/document.xml"]);
  // Paragraphs separated by new lines, tabs as spaces, tags removed.
  return xml
    .replace(/<w:tab\/>/g, " ")
    .replace(/<\/w:p>/g, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&");
}

test("the Word file contains the CV text in ATS order", async () => {
  const text = await docxText(sampleCv);
  const order = ["Jane", "Doe", "Software Engineer", "Email: jane.doe@example.com", "Summary", "Skills", "TypeScript", "Experience", "Example Tech Ltd", "Education", "University of Example"].map((p) => text.indexOf(p));
  order.forEach((i) => expect(i).toBeGreaterThanOrEqual(0));
  expect(order).toEqual([...order].sort((a, b) => a - b));
  expect(text).toContain("Mar 2021 – Present");
  expect(text).not.toContain("**"); // bold markers become real bold
});

test("bullets use Word's list formatting and links are clickable", async () => {
  const buffer = await docx.Packer.toBuffer(buildDocx(docx, sampleCv));
  const files = unzipSync(new Uint8Array(buffer));
  const xml = strFromU8(files["word/document.xml"]);
  expect((xml.match(/<w:numPr>/g) || []).length).toBe(4); // 3 + 1 job bullets
  expect(xml).toContain("<w:hyperlink");
  expect(strFromU8(files["word/_rels/document.xml.rels"])).toContain("mailto:jane.doe@example.com");
});
