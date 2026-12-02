import { render, screen, fireEvent } from "@testing-library/react";
import App from "./App";
import reducer, { emptyCv } from "./Reducer";
import { validatePersonal, validateEntry, normalizeUrl } from "./helpers/validation";
import { formatRange, byMostRecent } from "./helpers/DateHelper";

beforeEach(() => localStorage.clear());

test("shows the landing page and opens the builder with sample data", () => {
  render(<App />);
  expect(screen.getByRole("heading", { name: /build a clean, professional cv/i })).toBeInTheDocument();

  fireEvent.click(screen.getByRole("button", { name: /see an example/i }));
  expect(screen.getByLabelText(/first name/i)).toHaveValue("Jane");
});

test("blocks Next until the required personal details are filled in", () => {
  render(<App />);
  fireEvent.click(screen.getByRole("button", { name: /start your cv/i }));
  fireEvent.click(screen.getByRole("button", { name: /^next$/i }));
  expect(screen.getByText("Enter your first name")).toBeInTheDocument();
  expect(screen.getByText("Enter your email address")).toBeInTheDocument();
});

test("the preview shows what you type straight away", () => {
  render(<App />);
  fireEvent.click(screen.getByRole("button", { name: /start your cv/i }));
  fireEvent.change(screen.getByLabelText(/first name/i), { target: { value: "Ada" } });
  fireEvent.change(screen.getByLabelText(/last name/i), { target: { value: "Lovelace" } });
  fireEvent.change(screen.getByLabelText(/job title/i), { target: { value: "Analyst" } });

  // In tests the screen counts as narrow, so the preview opens in a dialog.
  fireEvent.click(screen.getByRole("button", { name: /^preview$/i }));
  const dialog = screen.getByRole("dialog", { name: /preview/i });
  expect(dialog).toHaveTextContent("Ada Lovelace");
  expect(dialog).toHaveTextContent("Analyst");
});

test("reducer returns new objects instead of changing the old state", () => {
  const next = reducer(emptyCv, { type: "personal/update", field: "firstName", value: "Ada" });
  expect(next).not.toBe(emptyCv);
  expect(next.personalInformation.firstName).toBe("Ada");
  expect(emptyCv.personalInformation.firstName).toBe("");

  const added = reducer(next, { type: "list/add", list: "experience", item: { id: "a" } });
  const removed = reducer(added, { type: "list/remove", list: "experience", id: "a" });
  expect(added.experienceList).toHaveLength(1);
  expect(removed.experienceList).toHaveLength(0);
});

test("validates personal details and entries", () => {
  const errors = validatePersonal({ ...emptyCv.personalInformation, firstName: "A", lastName: "B", email: "nope" });
  expect(errors).toEqual({ email: expect.stringMatching(/name@example.com/) });

  const fields = [{ name: "position", label: "Job title", required: true }];
  expect(validateEntry({ position: "Dev", fromDate: "2022-05", toDate: "2021-01", current: false }, fields)).toEqual({
    toDate: "The end can't be before the start",
  });
  expect(validateEntry({ position: "Dev", fromDate: "2022-05", toDate: "", current: true }, fields)).toEqual({});
});

test("checks names, phone numbers and profile links", () => {
  const base = { ...emptyCv.personalInformation, firstName: "Jane", lastName: "Doe", email: "jane@example.com" };
  const check = (changes) => validatePersonal({ ...base, ...changes });

  expect(check({})).toEqual({});
  expect(check({ firstName: "Zoë", lastName: "O'Neil-Smith" })).toEqual({}); // accents, apostrophes, hyphens are fine
  expect(check({ firstName: "Jane2" }).firstName).toMatch(/letters/);
  expect(check({ email: "jane@example" }).email).toMatch(/name@example.com/);

  expect(check({ phone: "+44 7700 900123" })).toEqual({});
  expect(check({ phone: "12345" }).phone).toMatch(/7 and 15 digits/);
  expect(check({ phone: "07700 abc" }).phone).toMatch(/digits/);

  expect(check({ github: "https://github.com/jane" })).toEqual({});
  expect(check({ github: "https://gitlab.com/jane" }).github).toMatch(/github.com/);
  expect(check({ github: "https://github.com/" }).github).toMatch(/profile link/);
  expect(check({ linkedin: "https://uk.linkedin.com/in/jane-doe" })).toEqual({});
  expect(check({ linkedin: "https://www.linkedin.com/company/acme" }).linkedin).toMatch(/linkedin.com\/in/);

  expect(normalizeUrl("github.com/jane")).toBe("https://github.com/jane");
  expect(normalizeUrl("https://github.com/jane")).toBe("https://github.com/jane");
});

test("entries can't be in the future or added twice", () => {
  const fields = [{ name: "position", label: "Job title", required: true }];
  const now = "2024-06";
  const job = { position: "Dev", fromDate: "2023-01", toDate: "2024-01", current: false };

  expect(validateEntry({ ...job, fromDate: "2024-07" }, fields, { now }).fromDate).toMatch(/future/);
  expect(validateEntry({ ...job, toDate: "2025-01" }, fields, { now }).toDate).toMatch(/future/);
  expect(validateEntry({ ...job, position: "x".repeat(101) }, fields, { now }).position).toMatch(/at most 100/);

  const existing = [{ ...job, id: "1", position: "dev" }];
  expect(validateEntry(job, fields, { now, existing }).form).toMatch(/already added/);
  // Editing that same entry isn't a duplicate of itself.
  expect(validateEntry(job, fields, { now, existing, editingId: "1" })).toEqual({});
});

test("shows a field's error as soon as you leave it", () => {
  render(<App />);
  fireEvent.click(screen.getByRole("button", { name: /start your cv/i }));
  const email = screen.getByLabelText(/email/i);
  fireEvent.change(email, { target: { value: "jane@" } });
  expect(screen.queryByText(/enter an email like/i)).not.toBeInTheDocument();
  fireEvent.blur(email);
  expect(screen.getByText(/enter an email like/i)).toBeInTheDocument();

  // Bare links get https:// added when you leave the field.
  const github = screen.getByLabelText(/github profile/i);
  fireEvent.change(github, { target: { value: "github.com/jane" } });
  fireEvent.blur(github);
  expect(github).toHaveValue("https://github.com/jane");
});

test("warns before leaving a step with a job that wasn't added", () => {
  render(<App />);
  fireEvent.click(screen.getByRole("button", { name: /see an example/i }));
  fireEvent.click(screen.getByRole("button", { name: /^next$/i })); // to Experience
  fireEvent.change(screen.getByLabelText(/job title/i), { target: { value: "Barista" } });
  fireEvent.click(screen.getByRole("button", { name: /^next$/i }));

  expect(screen.getByRole("dialog", { name: /hasn't been added yet/i })).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: /stay and finish it/i }));
  expect(screen.getByLabelText(/job title/i)).toHaveValue("Barista");
});

test("can't download until the required details are fixed", () => {
  localStorage.setItem(
    "cv-creator:draft",
    JSON.stringify({ ...emptyCv, personalInformation: { ...emptyCv.personalInformation, firstName: "Jane" } })
  );
  render(<App />);
  fireEvent.click(screen.getAllByRole("button", { name: /continue your cv/i })[0]);
  fireEvent.click(screen.getByRole("button", { name: /change step/i }));
  fireEvent.click(screen.getByRole("menuitem", { name: /review/i }));
  expect(screen.getByRole("button", { name: /download pdf/i })).toBeDisabled();
  expect(screen.getByText("Enter your last name")).toBeInTheDocument();
});

test("formats and sorts dates, most recent first", () => {
  expect(formatRange("2021-03", "", true)).toBe("Mar 2021 – Present");
  const items = [
    { fromDate: "2015-01", toDate: "2016-01" },
    { fromDate: "2020-01", toDate: "", current: true },
    { fromDate: "2017-01", toDate: "2019-12" },
  ];
  expect(items.sort(byMostRecent).map((i) => i.fromDate)).toEqual(["2020-01", "2017-01", "2015-01"]);
});
