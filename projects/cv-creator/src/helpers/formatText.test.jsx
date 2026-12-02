import { render } from "@testing-library/react";
import { FormattedText, parseBullets, renderInline } from "./formatText";
import CvDocument from "../common/CvDocument";
import sampleCv from "../sampleData";

test("each non-empty line becomes a bullet, without typed markers", () => {
  expect(parseBullets("Built the app\n\n- Cut costs\n• Led a team\n* Wrote tests\n–Shipped v2")).toEqual([
    "Built the app",
    "Cut costs",
    "Led a team",
    "Wrote tests",
    "Shipped v2",
  ]);
  expect(parseBullets("")).toEqual([]);
  // A hyphen inside a word isn't a bullet marker.
  expect(parseBullets("Re-wrote the API")).toEqual(["Re-wrote the API"]);
  // A line that starts with bold keeps its ** (and a "* " bullet before it is still removed).
  expect(parseBullets("**Led** a team\n* **Cut** costs")).toEqual(["**Led** a team", "**Cut** costs"]);
});

test("**double asterisks** make text bold", () => {
  const { container } = render(<p>{renderInline("Cut load time by **30%** and costs by **£5k**")}</p>);
  expect([...container.querySelectorAll("strong")].map((s) => s.textContent)).toEqual(["30%", "£5k"]);
  expect(container.textContent).toBe("Cut load time by 30% and costs by £5k");

  // An unmatched ** is left as typed.
  const single = render(<p>{renderInline("5 ** 2")}</p>);
  expect(single.container.textContent).toBe("5 ** 2");
});

test("typed HTML is shown as text, never run", () => {
  const { container } = render(<FormattedText text={'<img src=x onerror="alert(1)">\n<b>hi</b>'} />);
  expect(container.querySelector("img")).toBeNull();
  expect(container.querySelector("b")).toBeNull();
  expect(container.textContent).toContain('<img src=x onerror="alert(1)">');
});

test("one line is a paragraph, several lines are a list", () => {
  const one = render(<FormattedText text="Just one line" />);
  expect(one.container.querySelector("p")).not.toBeNull();
  expect(one.container.querySelector("ul")).toBeNull();

  const many = render(<FormattedText text={"First\nSecond"} />);
  expect(many.container.querySelectorAll("li")).toHaveLength(2);
});

test("the CV shows job descriptions as bullet points", () => {
  const { container } = render(<CvDocument cv={sampleCv} />);
  const bullets = [...container.querySelectorAll(".cv-bullets li")].map((li) => li.textContent);
  expect(bullets).toContain("Led the move from class components to hooks, cutting bundle size by 20%");
  expect(container.querySelector(".cv-bullets strong").textContent).toBe("50k");
});
