import { render, screen, fireEvent, within } from "@testing-library/react";
import App from "./App";
import reducer, { emptyCv, loadDraft, MAX_SKILLS } from "./Reducer";
import { findSkills, compareWithJobAd } from "./helpers/keywords";
import sampleCv from "./sampleData";

beforeEach(() => localStorage.clear());

const openSample = () => {
  render(<App />);
  fireEvent.click(screen.getByRole("button", { name: /see an example/i }));
};
// On test-sized (narrow) screens, steps are reached through the "Step x of 5" menu.
const goToStep = (name) => {
  fireEvent.click(screen.getByRole("button", { name: /change step/i }));
  fireEvent.click(screen.getByRole("menuitem", { name: new RegExp(name, "i") }));
};

test("finds skills by name or alias, without false matches", () => {
  expect(findSkills("Strong JS, ES6 and Node.js; k8s is a plus. CI/CD with GitHub Actions.")).toEqual([
    "JavaScript",
    "Node.js",
    "Kubernetes",
    "CI/CD",
    "GitHub Actions",
  ]);
  expect(findSkills("JavaScript only")).toEqual(["JavaScript"]); // not Java
  expect(findSkills("Ready to go live")).toEqual([]); // "go" isn't Go
  expect(findSkills("HTML and CSS")).toEqual(["HTML", "CSS"]); // "ml" isn't machine learning
});

test("compares a job ad with the CV text", () => {
  const result = compareWithJobAd("React, TypeScript, Docker and AWS. Agile team.", "Built React apps in TS in an agile team.");
  expect(result.found).toEqual(["TypeScript", "React", "Agile"]);
  expect(result.missing).toEqual(["AWS", "Docker"]);
  expect(result.score).toBe(60);
});

test("skills are added without duplicates and up to a limit", () => {
  let state = reducer(emptyCv, { type: "skills/add", skill: "  React  " });
  state = reducer(state, { type: "skills/add", skill: "react" });
  expect(state.skills).toEqual(["React"]);
  for (let i = 0; i < 40; i++) state = reducer(state, { type: "skills/add", skill: `Skill ${i}` });
  expect(state.skills).toHaveLength(MAX_SKILLS);
  expect(reducer(state, { type: "skills/remove", skill: "React" }).skills).not.toContain("React");
});

test("drafts saved before skills existed still load", () => {
  localStorage.setItem(
    "cv-creator:draft",
    JSON.stringify({ personalInformation: { firstName: "Old" }, experienceList: [], educationList: [] })
  );
  const cv = loadDraft();
  expect(cv.skills).toEqual([]);
  expect(cv.layout).toBe("classic");
  expect(cv.personalInformation.firstName).toBe("Old");
});

test("the Skills step adds, rejects duplicates, splits pasted lists and removes", () => {
  openSample();
  goToStep("Skills");
  const input = screen.getByLabelText(/add a skill/i);

  fireEvent.change(input, { target: { value: "Docker" } });
  fireEvent.keyDown(input, { key: "Enter" });
  expect(screen.getByRole("list", { name: /your skills/i })).toHaveTextContent("Docker");

  fireEvent.change(input, { target: { value: "react" } });
  expect(screen.getByText(/“react” is already in your list/i)).toBeInTheDocument();

  fireEvent.change(input, { target: { value: "" } });
  fireEvent.paste(input, { clipboardData: { getData: () => "Figma, SQL\nLinux" } });
  const list = screen.getByRole("list", { name: /your skills/i });
  ["Figma", "SQL", "Linux"].forEach((s) => expect(list).toHaveTextContent(s));

  fireEvent.click(within(list).getByLabelText("Remove Docker"));
  expect(list).not.toHaveTextContent("Docker");
});

test("the keyword checker shows gaps and adds a missing skill in one click", () => {
  openSample();
  goToStep("Review");
  fireEvent.click(screen.getByText(/check against a job ad/i));
  fireEvent.change(screen.getByLabelText(/paste the job ad/i), {
    target: { value: "We use React and TypeScript, deploy with Docker on AWS, and work in an agile way." },
  });
  // The sample CV has React and TypeScript, but not Docker, AWS or Agile: 2 of 5.
  expect(screen.getByText(/40% match/i)).toBeInTheDocument();

  fireEvent.click(screen.getByRole("button", { name: /add docker to your skills/i }));
  expect(screen.getByText(/60% match/i)).toBeInTheDocument();
  expect(document.querySelector(".cv-skills")).toHaveTextContent("Docker");
});

test("switching to the single-column layout changes the CV and is saved", () => {
  openSample();
  goToStep("Review");
  fireEvent.click(screen.getByRole("radio", { name: /simple/i }));
  expect(document.getElementById("resume-wrapper")).toHaveClass("cv--single");
  expect(document.getElementById("resume-wrapper")).toHaveTextContent("Email: jane.doe@example.com");
  expect(JSON.parse(localStorage.getItem("cv-creator:draft")).layout).toBe("single");
});

test("'What an ATS sees' shows the CV as plain text", () => {
  openSample();
  goToStep("Review");
  fireEvent.click(screen.getByRole("button", { name: /what an ats sees/i }));
  const text = screen.getByLabelText(/plain text of your cv/i).textContent;
  expect(text.startsWith("JANE DOE")).toBe(true);
  expect(text).toContain("SKILLS\nJavaScript, TypeScript");
  expect(sampleCv.skills.every((s) => text.includes(s))).toBe(true);
});
