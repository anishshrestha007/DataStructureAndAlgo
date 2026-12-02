import EntrySection from "../common/EntrySection";
import { LIMITS } from "../helpers/validation";

const FIELDS = [
  { name: "position", label: "Job title", required: true },
  { name: "company", label: "Company", required: true },
  { name: "city", label: "City", sm: 12 },
  {
    name: "description",
    label: "What you did",
    sm: 12,
    multiline: true,
    maxLength: LIMITS.description,
    bullets: true,
    placeholder: "Built a React checkout used by 50k customers a month\nCut page load time by **30%**",
    helperText: "Each line becomes a bullet point. Start with a verb, and wrap key results in **double asterisks** to make them bold.",
  },
];

export default function Experience({ experienceInfo, dispatch, onDirtyChange, onEditingChange }) {
  return (
    <EntrySection
      list="experience"
      items={experienceInfo}
      dispatch={dispatch}
      title="Work experience"
      intro="Add your jobs, internships or freelance work. They're shown most recent first. No experience yet? You can skip this step."
      fields={FIELDS}
      currentLabel="I currently work here"
      addLabel="Add job"
      emptyText="No jobs added yet. Start with your current or most recent one."
      heading={(item) => item.position}
      subheading={(item) => [item.company, item.city].filter(Boolean).join(", ")}
      onDirtyChange={onDirtyChange}
      onEditingChange={onEditingChange}
    />
  );
}
