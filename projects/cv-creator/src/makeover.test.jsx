import { render, screen, fireEvent } from "@testing-library/react";
import App from "./App";
import { emptyCv } from "./Reducer";
import { cvStrength, STEP } from "./helpers/strength";
import sampleCv from "./sampleData";

beforeEach(() => localStorage.clear());

test("CV strength scores what's there and lists the biggest wins first", () => {
  expect(cvStrength(emptyCv).score).toBe(0);
  expect(cvStrength(sampleCv).score).toBe(100);
  expect(cvStrength(sampleCv).todo).toEqual([]);

  // Three of six skills earns half the skills points (20 → 10).
  const someSkills = { ...emptyCv, skills: ["A", "B", "C"] };
  expect(cvStrength(someSkills).score).toBe(10);

  const todo = cvStrength(emptyCv).todo;
  expect(todo[0]).toMatchObject({ id: "skills", step: STEP.skills });
  expect(todo.map((t) => t.points)).toEqual([...todo.map((t) => t.points)].sort((a, b) => b - a));
});

test("a 'To improve' tip takes you to the right step", () => {
  render(<App />);
  fireEvent.click(screen.getByRole("button", { name: /start your cv/i }));
  fireEvent.click(screen.getByRole("button", { name: /cv strength 0%/i }));
  fireEvent.click(screen.getByRole("button", { name: /add a job or internship/i }));
  expect(screen.getByRole("heading", { name: "Work experience" })).toBeInTheDocument();
});

test("job bullet points get instant feedback about numbers", () => {
  render(<App />);
  fireEvent.click(screen.getByRole("button", { name: /see an example/i }));
  fireEvent.click(screen.getByRole("button", { name: /^next$/i })); // to Experience
  const box = screen.getByLabelText(/what you did/i);

  fireEvent.change(box, { target: { value: "Served customers" } });
  expect(screen.getByText(/add a number to show impact/i)).toBeInTheDocument();

  fireEvent.change(box, { target: { value: "Served 200 customers a day" } });
  expect(screen.getByText(/a number makes an achievement stand out/i)).toBeInTheDocument();
});

test("the step header shows where you are", () => {
  render(<App />);
  fireEvent.click(screen.getByRole("button", { name: /see an example/i }));
  expect(screen.getByRole("button", { name: /step 1 of 5: personal/i })).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: /^next$/i }));
  expect(screen.getByRole("button", { name: /step 2 of 5: experience/i })).toBeInTheDocument();
});
