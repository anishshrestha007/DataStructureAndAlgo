import { useEffect, useMemo, useState } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { Add as AddIcon } from "@mui/icons-material";

import { MAX_SKILLS } from "../Reducer";
import { findSkills, mentions } from "../helpers/keywords";
import { LIMITS } from "../helpers/validation";

// Why a skill can't be added, or "" when it can.
export function skillError(skill, skills) {
  const value = skill.trim();
  if (!value) return "";
  if (value.length > LIMITS.skill) return `A skill can be at most ${LIMITS.skill} characters`;
  if (skills.some((s) => s.toLowerCase() === value.toLowerCase())) return `“${value}” is already in your list`;
  if (skills.length >= MAX_SKILLS) return `You can add up to ${MAX_SKILLS} skills. Remove one to add another`;
  return "";
}

export default function Skills({ cv, dispatch, onDirtyChange }) {
  const { skills } = cv;
  const [input, setInput] = useState("");
  const [message, setMessage] = useState("");

  // Typed but not added yet? The builder asks before leaving the step.
  const dirty = Boolean(input.trim());
  useEffect(() => {
    onDirtyChange?.(dirty);
  }, [dirty, onDirtyChange]);
  useEffect(() => () => onDirtyChange?.(false), [onDirtyChange]);

  const error = skillError(input, skills);

  // Suggest known skills already mentioned in the job descriptions.
  const suggestions = useMemo(() => {
    const text = [cv.personalInformation.description, ...cv.experienceList.map((e) => `${e.position}\n${e.description}`)].join("\n");
    // Skip anything your list already covers, e.g. don't suggest ".NET" when you have ".NET Core".
    const yourSkills = skills.join(", ");
    return findSkills(text).filter((s) => !mentions(yourSkills, s));
  }, [cv.personalInformation.description, cv.experienceList, skills]);

  // Adds one skill, or several when pasted with commas or new lines ("React, Node.js, SQL").
  function add(raw) {
    const parts = raw.split(/[,;\n]/).map((s) => s.trim()).filter(Boolean);
    if (!parts.length) return;
    let current = skills;
    const skipped = [];
    parts.forEach((part) => {
      const problem = skillError(part, current);
      if (problem) skipped.push(problem);
      else {
        dispatch({ type: "skills/add", skill: part });
        current = [...current, part];
      }
    });
    if (skipped.length && parts.length === 1) {
      setMessage(skipped[0]);
      return; // keep the text so it can be fixed
    }
    setMessage(skipped.length ? `Added ${parts.length - skipped.length}; skipped ${skipped.length} (duplicates or over the limit).` : "");
    setInput("");
  }

  function handleKeyDown(e) {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      add(input);
    } else if (e.key === "Backspace" && !input && skills.length) {
      // Backspace in an empty box removes the last skill, like most tag inputs.
      dispatch({ type: "skills/remove", skill: skills[skills.length - 1] });
    }
  }

  const shownError = error || message;

  return (
    <>
      <Typography variant="h6" component="h2">
        Skills
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
        Recruiters and applicant tracking systems search for skills by name, so list the tools and strengths you
        really have. Use the words job ads use (“JavaScript”, not “JS”). 6–15 skills is plenty.
      </Typography>

      <Stack direction="row" spacing={1} alignItems="flex-start">
        <TextField
          id="skill-input"
          label="Add a skill"
          placeholder="e.g. React, then press Enter"
          value={input}
          onChange={(e) => {
            setInput(e.target.value);
            setMessage("");
          }}
          onKeyDown={handleKeyDown}
          onPaste={(e) => {
            const text = e.clipboardData.getData("text");
            if (/[,;\n]/.test(text)) {
              e.preventDefault();
              add(input + text);
            }
          }}
          inputProps={{ maxLength: LIMITS.skill + 10 }}
          error={Boolean(shownError) && !message.startsWith("Added")}
          helperText={shownError || `Press Enter or type a comma to add. ${skills.length}/${MAX_SKILLS}`}
        />
        <Button
          variant="outlined"
          startIcon={<AddIcon />}
          onClick={() => add(input)}
          disabled={!input.trim() || Boolean(error)}
          sx={{ mt: 1, flex: "none" }}
        >
          Add
        </Button>
      </Stack>

      <Box sx={{ mt: 2 }}>
        {skills.length ? (
          <Stack direction="row" useFlexGap flexWrap="wrap" spacing={1} component="ul" sx={{ p: 0, m: 0, listStyle: "none" }} aria-label="Your skills">
            {skills.map((skill) => (
              <li key={skill}>
                <Chip
                  label={skill}
                  onDelete={() => dispatch({ type: "skills/remove", skill })}
                  deleteIcon={<span aria-label={`Remove ${skill}`}>×</span>}
                  sx={{ "& .MuiChip-deleteIcon": { fontSize: 18, lineHeight: 1, px: 0.5 } }}
                />
              </li>
            ))}
          </Stack>
        ) : (
          <Typography variant="body2" color="text.secondary">
            No skills added yet.
          </Typography>
        )}
      </Box>

      {suggestions.length > 0 && (
        <Box sx={{ mt: 3 }}>
          <Typography variant="subtitle2" component="h3">
            Mentioned in your experience
          </Typography>
          <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 1 }}>
            Click to add any that are true for you.
          </Typography>
          <Stack direction="row" useFlexGap flexWrap="wrap" spacing={1}>
            {suggestions.map((skill) => (
              <Chip
                key={skill}
                label={skill}
                icon={<AddIcon />}
                variant="outlined"
                color="primary"
                onClick={() => add(skill)}
                aria-label={`Add ${skill}`}
              />
            ))}
          </Stack>
        </Box>
      )}
    </>
  );
}
