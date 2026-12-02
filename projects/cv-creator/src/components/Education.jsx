import EntrySection from "../common/EntrySection";

const FIELDS = [
  { name: "degree", label: "Qualification", required: true, placeholder: "e.g. BSc (Hons), A-Levels" },
  { name: "subject", label: "Subject", placeholder: "e.g. Computer Science" },
  { name: "university", label: "School or university", required: true },
  { name: "city", label: "City" },
];

export default function Education({ educationInfo, dispatch, onDirtyChange, onEditingChange }) {
  return (
    <EntrySection
      list="education"
      items={educationInfo}
      dispatch={dispatch}
      title="Education"
      intro="Add degrees, diplomas and courses, most recent first."
      fields={FIELDS}
      currentLabel="I'm currently studying here"
      addLabel="Add qualification"
      emptyText="No education added yet."
      heading={(item) => [item.degree, item.subject].filter(Boolean).join(", ")}
      subheading={(item) => [item.university, item.city].filter(Boolean).join(", ")}
      onDirtyChange={onDirtyChange}
      onEditingChange={onEditingChange}
    />
  );
}
