// "CV strength": a 0–100 score built from concrete checks recruiters and
// applicant tracking systems care about. Each check says how to improve and
// which step to go to, so the score is a to-do list, not just a number.

import { validatePersonal } from "./validation";
import { parseBullets } from "./formatText";

// Steps in the builder (must match CreateCv's order).
export const STEP = { personal: 0, experience: 1, education: 2, skills: 3, review: 4 };

const HAS_NUMBER = /\d/;

export function cvStrength(cv) {
  const p = cv.personalInformation;
  const personalErrors = validatePersonal(p);
  const bullets = cv.experienceList.flatMap((e) => parseBullets(e.description));
  const withNumbers = bullets.filter((b) => HAS_NUMBER.test(b)).length;
  const skills = cv.skills || [];

  const checks = [
    {
      id: "contact",
      points: 15,
      done: !personalErrors.firstName && !personalErrors.lastName && !personalErrors.email && Boolean(p.email),
      label: "Add your name and email",
      step: STEP.personal,
    },
    { id: "title", points: 5, done: Boolean(p.title.trim()), label: "Add a job title under your name", step: STEP.personal },
    {
      id: "summary",
      points: 10,
      done: p.description.trim().length >= 100,
      label: p.description.trim() ? "Write a few more words in your summary" : "Write a short summary",
      step: STEP.personal,
    },
    {
      id: "links",
      points: 5,
      done: Boolean(p.linkedin || p.github),
      label: "Add your LinkedIn or GitHub",
      step: STEP.personal,
    },
    { id: "experience", points: 15, done: cv.experienceList.length > 0, label: "Add a job or internship", step: STEP.experience },
    {
      id: "bullets",
      points: 10,
      done: bullets.length >= 3,
      label: `Add ${Math.max(1, 3 - bullets.length)} more bullet point${3 - bullets.length === 1 ? "" : "s"} about what you did`,
      step: STEP.experience,
    },
    {
      id: "numbers",
      points: 10,
      done: withNumbers >= 2,
      label: `Add numbers to ${2 - withNumbers} more bullet${2 - withNumbers === 1 ? "" : "s"} (%, users, £)`,
      step: STEP.experience,
    },
    { id: "education", points: 10, done: cv.educationList.length > 0, label: "Add your education", step: STEP.education },
    {
      id: "skills",
      points: 20,
      // Partial credit: 6 skills or more gets full points.
      partial: Math.min(skills.length, 6) / 6,
      done: skills.length >= 6,
      label: `Add ${Math.max(1, 6 - skills.length)} more skill${6 - skills.length === 1 ? "" : "s"}`,
      step: STEP.skills,
    },
  ];

  const score = Math.round(
    checks.reduce((sum, c) => sum + (c.done ? c.points : c.partial !== undefined ? c.points * c.partial : 0), 0)
  );
  // Biggest wins first, so the top of the list is the most useful thing to do.
  const todo = checks.filter((c) => !c.done).sort((a, b) => b.points - a.points);
  return { score, checks, todo };
}

// A word for the score, used next to the bar.
export function strengthLabel(score) {
  if (score >= 85) return "Excellent";
  if (score >= 65) return "Good";
  if (score >= 40) return "Getting there";
  return "Just started";
}
