import {
  EmailOutlined as EmailOutlinedIcon,
  PhoneOutlined as PhoneOutlinedIcon,
  PlaceOutlined as PlaceOutlinedIcon,
  GitHub as GitHubIcon,
  LinkedIn as LinkedInIcon,
} from "@mui/icons-material";

import "../css/Review.css";
import { byMostRecent, formatRange } from "../helpers/DateHelper";
import { prettyUrl } from "../helpers/validation";
import { FormattedText } from "../helpers/formatText";

const listItem = ({ icon: Icon, text, href }) => (
  <li key={text}>
    <Icon className="cv-icon" aria-hidden="true" />
    {href ? (
      <a href={href} target="_blank" rel="noopener noreferrer">
        {text}
      </a>
    ) : (
      <span>{text}</span>
    )}
  </li>
);

function Name({ personal }) {
  return (
    <header className="cv-header">
      <h1 className="cv-name">
        {personal.firstName || "Your"} <strong>{personal.lastName || "Name"}</strong>
      </h1>
      {personal.title && <p className="cv-title">{personal.title}</p>}
    </header>
  );
}

function Summary({ text }) {
  if (!text) return null;
  return (
    <section className="cv-section">
      <h2 className="cv-heading">Summary</h2>
      <p className="cv-text">{text}</p>
    </section>
  );
}

const entryClass = (id, highlightId) => (id && id === highlightId ? "cv-entry cv-entry--active" : "cv-entry");

function Experience({ items, highlightId }) {
  if (!items.length) return null;
  return (
    <section className="cv-section">
      <h2 className="cv-heading">Experience</h2>
      {items.map((e) => (
        <div className={entryClass(e.id, highlightId)} key={e.id}>
          <div className="cv-entry-head">
            <h3>{e.position}</h3>
            <span className="cv-dates">{formatRange(e.fromDate, e.toDate, e.current)}</span>
          </div>
          <p className="cv-org">{[e.company, e.city].filter(Boolean).join(", ")}</p>
          <FormattedText text={e.description} listClassName="cv-bullets" paragraphClassName="cv-text" />
        </div>
      ))}
    </section>
  );
}

function Education({ items, highlightId }) {
  if (!items.length) return null;
  return (
    <section className="cv-section">
      <h2 className="cv-heading">Education</h2>
      {items.map((e) => (
        <div className={entryClass(e.id, highlightId)} key={e.id}>
          <div className="cv-entry-head">
            <h3>{[e.degree, e.subject].filter(Boolean).join(", ")}</h3>
            <span className="cv-dates">{formatRange(e.fromDate, e.toDate, e.current)}</span>
          </div>
          <p className="cv-org">{[e.university, e.city].filter(Boolean).join(", ")}</p>
        </div>
      ))}
    </section>
  );
}

function Placeholder() {
  return (
    <p className="cv-placeholder no-print">
      Add a summary, your experience, education and skills to fill in this space.
    </p>
  );
}

// The CV itself, drawn from the CV data. Used by the Review step (where it is
// printed) and by the live preview beside the form, so both always look the same.
//
// Two layouts:
// - "classic": a dark sidebar (photo, contact, links, skills) beside the main column.
// - "single": one column, top to bottom, with text labels and no photo. Applicant
//   tracking systems (ATS) read this kind of layout most reliably.
export default function CvDocument({ cv, id, className = "", label = "CV preview", highlightId = null }) {
  const personal = cv.personalInformation;
  const skills = cv.skills || [];
  const experience = [...cv.experienceList].sort(byMostRecent);
  const education = [...cv.educationList].sort(byMostRecent);
  const isEmpty = !personal.description && !experience.length && !education.length && !skills.length;
  const single = cv.layout === "single";

  const contact = [
    personal.email && { icon: EmailOutlinedIcon, label: "Email", text: personal.email, href: `mailto:${personal.email}` },
    personal.phone && { icon: PhoneOutlinedIcon, label: "Phone", text: personal.phone, href: `tel:${personal.phone.replace(/s/g, "")}` },
    personal.address && { icon: PlaceOutlinedIcon, label: "Location", text: personal.address },
  ].filter(Boolean);
  const links = [
    personal.github && { icon: GitHubIcon, label: "GitHub", text: prettyUrl(personal.github), href: personal.github },
    personal.linkedin && { icon: LinkedInIcon, label: "LinkedIn", text: prettyUrl(personal.linkedin), href: personal.linkedin },
  ].filter(Boolean);

  if (single) {
    const details = [...contact, ...links];
    return (
      <article id={id} className={`cv cv--single ${className}`.trim()} aria-label={label}>
        <div className="cv-main">
          <Name personal={personal} />
          {details.length > 0 && (
            <p className="cv-contact-line">
              {details.map((d, i) => (
                <span key={d.label}>
                  {i > 0 && <span className="cv-sep"> | </span>}
                  <span className="cv-contact-label">{d.label}: </span>
                  {d.href ? (
                    <a href={d.href} target="_blank" rel="noopener noreferrer">
                      {d.text}
                    </a>
                  ) : (
                    d.text
                  )}
                </span>
              ))}
            </p>
          )}
          <Summary text={personal.description} />
          {skills.length > 0 && (
            <section className="cv-section">
              <h2 className="cv-heading">Skills</h2>
              {/* Real commas (not CSS), so copied or extracted text stays readable */}
              <p className="cv-text">{skills.join(", ")}</p>
            </section>
          )}
          <Experience items={experience} highlightId={highlightId} />
          <Education items={education} highlightId={highlightId} />
          {isEmpty && <Placeholder />}
        </div>
      </article>
    );
  }

  return (
    <article id={id} className={`cv ${className}`.trim()} aria-label={label}>
      <aside className="cv-side">
        {personal.photo && <img className="cv-photo" src={personal.photo} alt="" />}
        {contact.length > 0 && (
          <section>
            <h2 className="cv-side-title">Contact</h2>
            <ul className="cv-list">{contact.map(listItem)}</ul>
          </section>
        )}
        {links.length > 0 && (
          <section>
            <h2 className="cv-side-title">Links</h2>
            <ul className="cv-list">{links.map(listItem)}</ul>
          </section>
        )}
        {skills.length > 0 && (
          <section>
            <h2 className="cv-side-title">Skills</h2>
            <ul className="cv-skills">
              {skills.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
          </section>
        )}
      </aside>

      <div className="cv-main">
        <Name personal={personal} />
        <Summary text={personal.description} />
        <Experience items={experience} highlightId={highlightId} />
        <Education items={education} highlightId={highlightId} />
        {isEmpty && <Placeholder />}
      </div>
    </article>
  );
}
