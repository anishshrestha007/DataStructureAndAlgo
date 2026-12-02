# CV Creator

A small React app that helps you build a clean, professional CV in five short steps and download it as a PDF or Word file that applicant tracking systems (ATS) can read.

Built as the **CV Application** project from [The Odin Project](https://www.theodinproject.com/)'s React course.

## Features

- **Five guided steps:** Personal → Experience → Education → Skills → Review. On a computer the steps sit in a sidebar showing what's done; on a phone a "Step 2 of 5" header with a progress bar opens a menu to jump between steps, and Back / Preview / Next stay in a bar at the bottom of the screen.
- **CV strength:** a 0–100% score with a short "To improve" list (e.g. "Add numbers to 2 more bullets"). Each tip takes you to the step where you can fix it.
- **Instant feedback** under *What you did*: a nudge to add numbers, and a "Nice" when you have.
- **Live preview beside the form** that updates as you type and highlights the job you're editing. On narrower screens a **Preview** button shows it full screen, and you can hide it on wide screens (your choice is remembered).
- **Review step:** pick a template from two picture cards, see two score tiles (ATS readability and job-ad match), then download:
  - **Classic:** two columns, with a dark sidebar for photo, contact details, links and skills.
  - **Simple:** one column, read top to bottom, with labelled contact details and no photo. Best for ATS.
- **Download PDF** with real, selectable text (one or more A4 pages, named after you, e.g. `Jane-Doe-CV.pdf`).
- **Download Word (.docx)**, single-column, with real Word bullet lists and headings.
- **Print / Save as PDF** from the browser as a third option.
- **Skills step:** add skills as tags (Enter or comma; pasted lists are split), with suggestions taken from your job descriptions.
- **Job-ad keyword checker:** paste a job ad to see which of its skills your CV mentions, which are missing, and a match score. Add a missing skill in one click.
- **What an ATS sees:** shows the plain text an applicant tracking system would read from your CV, in order.
- **Saves as you type:** your draft is kept in the browser (`localStorage`), so a reload never loses your work.
- **Bullet points and bold:** in *What you did*, each line becomes a bullet point on the CV, and `**double asterisks**` make text bold (e.g. "Cut costs by **30%**"). A small box under the field shows how it will look.
- **Add, edit and delete** jobs and qualifications, with **Undo** after deleting. Entries are sorted most recent first, and "I currently work here" shows as *Present*.
- **Helpful validation:** each field is checked when you leave it, and errors clear as you fix them. You can't download until the required details are right, and you're warned before leaving a step with a job you haven't added yet (see [Validation rules](#validation-rules)).
- **Profile photo** that is cropped to a square and shrunk before saving.
- **Try it with sample data** to see a finished CV straight away.
- **Designed for focus:** one indigo accent, warm neutral greys, the Inter typeface, and fine borders instead of heavy shadows. Works on phones, follows your light or dark setting, keyboard friendly, labelled controls.
- **Private:** nothing is uploaded; your CV only exists in your browser.

## Getting started

You need [Node.js](https://nodejs.org/) 22.22 or newer (or 24.15+).

```powershell
cd projects/cv-creator
npm install
npm start
```

The app opens at <http://localhost:3000> and reloads instantly as you edit.

| Command | What it does |
| --- | --- |
| `npm start` (or `npm run dev`) | Runs the app in development mode with hot reload |
| `npm test` | Runs the tests with Vitest in watch mode (`npx vitest run` runs them once) |
| `npm run build` | Builds an optimised version into `dist/` for deploying |
| `npm run preview` | Serves the `dist/` build locally to check it before deploying |

## How it works

```
App  ── holds the whole CV in one useReducer (src/Reducer.js) and saves it to localStorage
 ├─ Home              landing page: start, continue, or load sample data
 └─ CreateCv          the builder: step sidebar (or phone header + bottom bar), the current step, live preview
     ├─ LivePreview          the CV beside the form (common/LivePreview → CvDocument)
     ├─ PersonalInformation   controlled fields → dispatch({ type: "personal/update" })
     ├─ Experience  ┐
     ├─ Education   ┘ both use common/EntrySection (form + list of cards)
     ├─ Skills                tag input and suggestions → dispatch({ type: "skills/add" })
     └─ Review                full-size CV, layout switch, downloads, keyword checker

export/cvModel.js  ── one ordered model of the CV, used by every export:
     ├─ export/textPdf.js     text-based PDF (jsPDF drawing commands)
     ├─ export/docx.js        Word file (docx library)
     └─ cvToPlainText()       the "What an ATS sees" view
```

- **One source of truth.** All CV data lives in a single reducer in `App`. Steps receive it as props and send changes with `dispatch`, so nothing is copied into local state and nothing gets lost when you switch steps.
- **Immutable updates.** Every reducer case returns a *new* object (`{ ...state, ... }`). React only re-renders when the state object changes, so never edit `state` in place.
- **One export model.** `export/cvModel.js` turns the CV into one ordered structure (name → title → contact → summary → skills → experience → education). The PDF, the Word file and the plain-text view all use it, so they can never disagree.
- **Text-based PDF.** `export/textPdf.js` draws the CV with jsPDF's text commands, in reading order, with real spaces between words and no letter-spaced headings (spaced letters are read as "S U M M A R Y"). jsPDF's built-in Helvetica covers Latin characters (é, ü, ñ, £…). Dashes and curly quotes are swapped for plain ones, and if the CV uses other scripts (e.g. Devanagari), the app falls back to a picture PDF and says to use Print instead.
- **Word export.** `export/docx.js` builds a single-column `.docx` with the `docx` library, using Word's own heading styles, bullet lists and hyperlinks.
- **Loaded on demand.** jsPDF, html2canvas and docx are only downloaded when you click a download button, which keeps the first page load small.
- **Keyword checker.** `helpers/keywords.js` has a list of about 90 common skills with their aliases (e.g. "JS" → JavaScript, "k8s" → Kubernetes) and finds them in the job ad and in the CV. It only knows skills on that list, so it's a guide, not what any particular ATS does.
- **Live preview.** `CvDocument` draws the CV from the same state the form edits, so every keystroke shows up instantly; there is nothing to sync. The preview draws the CV at real A4 width (794px) and shrinks it with a CSS `transform: scale(...)` to fit the panel. A `ResizeObserver` recalculates the size when the window changes or the CV grows.
- **Print.** A print stylesheet (`src/css/App.css`) hides everything except the CV and sizes it to A4. Use it when you want selectable text.

## Project structure

```
index.html                main page; loads src/main.jsx
vite.config.js            Vite and Vitest settings
src/
  main.jsx                starts React and loads the fonts
  App.jsx                 top bar, CV state and saving
  theme.js                colours, Inter typeface and component styles (light and dark)
  App.test.jsx            tests (Vitest + React Testing Library)
  Reducer.js              reducer, empty CV, draft load/save helpers
  sampleData.js           fictional sample CV
  components/
    Home.jsx              landing page
    CreateCv.jsx          builder layout and navigation
    StepNav.jsx           step sidebar (desktop) and step header with menu (phone)
    StrengthPanel.jsx     CV strength bar and "To improve" list
    PersonalInformation.jsx
    Experience.jsx        field config for jobs
    Education.jsx         field config for qualifications
    Skills.jsx            Skills step: tag input and suggestions
    Review.jsx            template cards, score tiles, downloads, ATS text view
    KeywordChecker.jsx    job-ad keyword checker
  common/
    CvDocument.jsx        the CV itself (both layouts), shared by the live preview and the Review step
    LivePreview.jsx       preview panel and the scaled-down A4 page
    EntrySection.jsx      shared add/edit/delete list for Experience and Education
    MonthYearField.jsx    month + year dropdowns
    CustomImage.jsx       photo picker (crop and resize)
  export/
    cvModel.js            ordered CV model, plain text, file names, download helper
    textPdf.js            text-based PDF
    docx.js               Word file
    *.test.js             read the generated PDF and Word file back and check the text
  helpers/
    strength.js           CV strength score and improvement tips
    keywords.js           known skills and aliases, job-ad comparison
    formatText.jsx        bullet points and **bold** from plain text (no HTML)
    DateHelper.js         "YYYY-MM" formatting and sorting
    validation.js         form validation rules
  css/                    app, print and CV styles
```

## Tech stack

- [React 18](https://react.dev/) with hooks (`useState`, `useReducer`, `useEffect`, `useMemo`)
- [MUI 5](https://mui.com/) components and icons, with a custom theme
- [Inter](https://rsms.me/inter/) for the interface, Roboto for the CV itself (via Fontsource)
- [date-fns](https://date-fns.org/) for date formatting
- [jsPDF](https://github.com/parallax/jsPDF) for the text PDF ([html2canvas](https://html2canvas.hertzen.com/) only for the picture fallback)
- [docx](https://docx.js.org/) for the Word file
- [pdf.js](https://mozilla.github.io/pdf.js/) (tests only) to read the PDF text back, like an ATS would
- [Vite](https://vite.dev/) for the dev server and build
- [Vitest](https://vitest.dev/) and [React Testing Library](https://testing-library.com/) for tests

## What I learned

- Splitting a UI into components and passing data down with props
- Managing form state with `useState`, and app-wide state with `useReducer`
- Why state must be updated immutably, and the bugs caused by mutating it
- Lifting state up to a single source of truth instead of syncing copies with `useEffect`
- Controlled inputs and form validation
- Using a component library (MUI) and theming it, including dark mode
- Generating files in the browser (PDF) and lazy-loading heavy libraries
- Writing tests with React Testing Library
- Moving a project from Create React App to Vite (and why: CRA is no longer maintained)

## Known limitations

- The text PDF uses jsPDF's built-in Helvetica, which only covers Latin characters. A CV in another script (e.g. Devanagari) downloads as a picture PDF instead; use **Print / Save as PDF** or the Word file for selectable text.
- The text PDF is drawn by the app, so it looks close to, but not exactly like, the on-screen preview.
- The keyword checker only recognises skills on its built-in list, and its score is a guide, not what any particular ATS calculates.
- The picture-PDF fallback splits long CVs at fixed A4 heights, which can cut through a line of text.

## Formatting job descriptions

*What you did* stays a plain text box (no rich-text editor), with two simple rules:

| You type | On the CV |
| --- | --- |
| One achievement per line | One bullet point per line |
| `- `, `* `, `• ` at the start of a line | Removed, so pasted lists don't get double bullets |
| `**30%**` | **30%** in bold |
| A single line | A normal paragraph, not a one-item list |

Why not a rich-text editor? CVs should look consistent, applicant tracking systems read plain text best, and an editor would mean storing and displaying HTML, which needs careful sanitising to stay safe. Here the text is saved as plain text and turned into React elements (`src/helpers/formatText.jsx`), so typed HTML like `<b>` always shows as text and can never run.

## Validation rules

All rules live in `src/helpers/validation.js` and are covered by the tests.

| Field | Rule |
| --- | --- |
| First / last name | Required; letters (any language), spaces, hyphens, apostrophes and full stops; up to 50 characters |
| Job title | Optional; up to 80 characters |
| Email | Required; must look like `name@example.com` |
| Phone | Optional; digits, spaces, brackets, dashes and a leading `+`; 7–15 digits |
| Location | Optional; up to 100 characters |
| GitHub | Optional; must be a `github.com/your-name` profile link |
| LinkedIn | Optional; must be a `linkedin.com/in/your-name` profile link |
| Summary | Optional; up to 600 characters (with a counter) |
| Job / qualification text | Required fields must be filled in; up to 100 characters (job descriptions up to 1,000) |
| Start / end dates | Start is required; end is required unless you tick "currently"; neither can be in the future; the end can't be before the start |
| Duplicates | The same entry with the same start date can't be added twice |
| Photo | JPG, PNG, WebP or GIF, up to 10 MB |

How errors are shown:

- **When you leave a field** its error appears, and it updates as you type, so you can see the fix work. Pressing **Next** shows every error and moves focus to the first one.
- **Tidying up:** extra spaces are removed when you leave a field, and `https://` is added to links typed without it (`github.com/me` → `https://github.com/me`).
- **Inputs stop at the length limit**, so you can't type past it.
- **The stepper** marks the Personal step with "Needs fixing" while it has errors.
- **On the Review step**, Download and Print stay disabled until the Personal details are valid, and every problem is listed with its field name and a **Fix now** button.
- **Unsaved entries:** if you've typed a job or qualification but not pressed *Add*, moving to another step asks whether to stay or discard it.

## Notes for Vite

- Files that contain JSX must end in `.jsx`.
- Import MUI icons by name, e.g. `import { GitHub as GitHubIcon } from "@mui/icons-material";`. The per-icon paths (`@mui/icons-material/GitHub`) are CommonJS files, and in a Vite build they arrive as an object instead of a component, which crashes the app with React error #130.
- `base: "./"` in `vite.config.js` makes the build work from any folder, not just the site root.

## Privacy

Your CV is stored only in your browser's `localStorage` and never leaves your device. Clearing your browser data, or using **Start over**, deletes it. Never commit real personal details to `sampleData.js`, because this repository is public.
