import { useEffect, useState } from "react";
import Alert from "@mui/material/Alert";
import Grid from "@mui/material/Grid";
import Typography from "@mui/material/Typography";
import TextField from "@mui/material/TextField";
import Button from "@mui/material/Button";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Box from "@mui/material/Box";
import IconButton from "@mui/material/IconButton";
import Tooltip from "@mui/material/Tooltip";
import Snackbar from "@mui/material/Snackbar";
import FormControlLabel from "@mui/material/FormControlLabel";
import Checkbox from "@mui/material/Checkbox";
import { EditOutlined as EditOutlinedIcon } from "@mui/icons-material";
import { DeleteOutline as DeleteOutlineIcon } from "@mui/icons-material";

import MonthYearField from "./MonthYearField";
import { newId } from "../Reducer";
import { LIMITS, hasEntryContent, validateEntry } from "../helpers/validation";
import { byMostRecent, formatRange } from "../helpers/DateHelper";
import { FormattedText, parseBullets } from "../helpers/formatText";

// Under a bullet-point field: shows how the text will look on the CV, once
// there's formatting to see (two or more lines, or **bold**).
function BulletPreview({ text }) {
  const lines = parseBullets(text);
  if (!lines.length) return null;
  const showPreview = lines.length >= 2 || /\*\*.+?\*\*/.test(text);
  // Instant feedback: numbers make achievements concrete, so nudge towards them.
  const hasNumber = lines.some((l) => /\d/.test(l));
  return (
    <>
      {showPreview && (
        <Box sx={{ mt: -1, mb: 1, px: 1.5, py: 1, borderLeft: 3, borderColor: "primary.main", bgcolor: "action.hover" }}>
          <Typography variant="caption" color="text.secondary" component="p">
            Shows on your CV as:
          </Typography>
          <Typography variant="body2" component="div">
            <FormattedText text={text} listClassName="entry-bullets" paragraphClassName="entry-text" />
          </Typography>
        </Box>
      )}
      <Typography
        variant="body2"
        role="status"
        sx={{
          mb: 1,
          px: 1.5,
          py: 0.75,
          borderLeft: 3,
          borderColor: hasNumber ? "success.light" : "warning.light",
          bgcolor: hasNumber ? "custom.successTint" : "custom.warningTint",
          color: hasNumber ? "custom.successText" : "custom.warningText",
        }}
      >
        {hasNumber
          ? "Nice, a number makes an achievement stand out."
          : "Tip: add a number to show impact, e.g. “for 2,000 users” or “cut costs by 15%”."}
      </Typography>
    </>
  );
}

// Shared by the Experience and Education steps: a form to add or edit an
// entry, and the list of entries already added. `list` is "experience" or "education".
export default function EntrySection({
  list,
  items,
  dispatch,
  title,
  intro,
  fields,
  currentLabel,
  addLabel,
  emptyText,
  heading,
  subheading,
  onDirtyChange,
  onEditingChange,
}) {
  const blank = () => ({
    ...Object.fromEntries(fields.map((f) => [f.name, ""])),
    fromDate: "",
    toDate: "",
    current: false,
  });

  const [draft, setDraft] = useState(blank);
  const [editingId, setEditingId] = useState(null);
  const [showErrors, setShowErrors] = useState(false);
  const [touched, setTouched] = useState({});
  const [removed, setRemoved] = useState(null);

  const errors = validateEntry(draft, fields, { existing: items, editingId });
  const set = (name, value) => setDraft((d) => ({ ...d, [name]: value }));
  const touch = (name) => setTouched((t) => (t[name] ? t : { ...t, [name]: true }));
  // A field shows its error once you've left it, or after you try to add the entry.
  const fieldError = (name) => (showErrors || touched[name] ? errors[name] : "");

  // Tell the builder when something is typed but not added yet, so it can
  // warn before you move to another step and lose it.
  const dirty = Boolean(editingId) || hasEntryContent(draft, fields);
  useEffect(() => {
    onDirtyChange?.(dirty);
  }, [dirty, onDirtyChange]);
  useEffect(() => () => onDirtyChange?.(false), [onDirtyChange]);
  // Tell the builder which entry is being edited, so the live preview can highlight it.
  useEffect(() => {
    onEditingChange?.(editingId);
  }, [editingId, onEditingChange]);

  function reset() {
    setDraft(blank());
    setEditingId(null);
    setShowErrors(false);
    setTouched({});
  }

  function submit(e) {
    e.preventDefault();
    const problems = Object.keys(errors);
    if (problems.length) {
      setShowErrors(true);
      // Move focus to the first field that needs attention.
      const first = problems[0];
      const id = first === "fromDate" || first === "toDate" ? `${list}-${first}-month` : `${list}-${first}`;
      document.getElementById(id)?.focus();
      return;
    }
    const item = { ...draft, toDate: draft.current ? "" : draft.toDate };
    if (editingId) dispatch({ type: "list/update", list, item: { ...item, id: editingId } });
    else dispatch({ type: "list/add", list, item: { ...item, id: newId() } });
    reset();
  }

  function edit(item) {
    setDraft({ ...blank(), ...item });
    setEditingId(item.id);
    setShowErrors(false);
    setTouched({});
    document.getElementById(`${list}-form`)?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function remove(item) {
    dispatch({ type: "list/remove", list, id: item.id });
    if (editingId === item.id) reset();
    setRemoved(item);
  }

  const monthPicker = (name, label, extra = {}) => (
    <MonthYearField
      id={`${list}-${name}`}
      label={label}
      value={draft[name]}
      onChange={(value) => {
        set(name, value);
        if (value) touch(name); // check a date as soon as both month and year are picked
      }}
      error={fieldError(name)}
      {...extra}
    />
  );

  const sorted = [...items].sort(byMostRecent);

  return (
    <>
      <Typography variant="h6" component="h2">
        {title}
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
        {intro}
      </Typography>

      {/* Entries already added */}
      {sorted.length > 0 ? (
        <Paper variant="outlined" component="ul" aria-label={title} sx={{ listStyle: "none", p: 0, m: 0, mb: 3, borderRadius: 3, overflow: "hidden" }}>
          {sorted.map((item, i) => {
            const bulletCount = parseBullets(item.description || "").length;
            const editing = editingId === item.id;
            return (
              <Box
                component="li"
                key={item.id}
                sx={{
                  px: 2,
                  py: 1.25,
                  display: "flex",
                  gap: 0.5,
                  alignItems: "center",
                  borderTop: i ? 1 : 0,
                  borderColor: "divider",
                  bgcolor: editing ? "custom.tint" : "transparent",
                }}
              >
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography variant="body2" sx={{ fontWeight: 600 }} noWrap>
                    {heading(item)}
                    {editing && (
                      <Box component="span" sx={{ ml: 1, fontWeight: 500, color: "custom.tintText" }}>
                        · editing
                      </Box>
                    )}
                  </Typography>
                  <Typography variant="caption" color="text.secondary" component="p" noWrap>
                    {[
                      subheading(item),
                      formatRange(item.fromDate, item.toDate, item.current),
                      bulletCount ? `${bulletCount} bullet point${bulletCount === 1 ? "" : "s"}` : "",
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </Typography>
                </Box>
              <Tooltip title="Edit">
                <IconButton aria-label={`Edit ${heading(item)}`} onClick={() => edit(item)}>
                  <EditOutlinedIcon />
                </IconButton>
              </Tooltip>
              <Tooltip title="Delete">
                <IconButton aria-label={`Delete ${heading(item)}`} onClick={() => remove(item)}>
                  <DeleteOutlineIcon />
                </IconButton>
              </Tooltip>
              </Box>
            );
          })}
        </Paper>
      ) : (
        <Paper variant="outlined" sx={{ p: 2, mb: 3, borderStyle: "dashed", borderRadius: 3, color: "text.secondary" }}>
          <Typography variant="body2">{emptyText}</Typography>
        </Paper>
      )}

      {/* Add / edit form */}
      <Box
        component="form"
        id={`${list}-form`}
        noValidate
        onSubmit={submit}
        sx={{
          scrollMarginTop: 140,
          p: { xs: 2, sm: 2.5 },
          border: 1,
          borderStyle: editingId ? "solid" : "dashed",
          borderColor: editingId ? "primary.main" : "divider",
          borderRadius: 3,
        }}
      >
        <Typography variant="subtitle1" component="h3" sx={{ mb: 2 }}>
          {editingId ? `Edit ${heading(draft) || "entry"}` : addLabel}
        </Typography>
        <Grid container columnSpacing={2} rowSpacing={1}>
          {fields.map((f) => {
            const max = f.maxLength || LIMITS.entryText;
            const length = String(draft[f.name] || "").length;
            // Long text boxes show a character counter.
            const counter = f.multiline ? ` ${length}/${max}` : "";
            return (
              <Grid item xs={12} sm={f.sm || 6} key={f.name}>
                <TextField
                  id={`${list}-${f.name}`}
                  label={f.label}
                  required={f.required}
                  multiline={f.multiline}
                  minRows={f.multiline ? 3 : undefined}
                  placeholder={f.placeholder}
                  value={draft[f.name]}
                  onChange={(e) => set(f.name, e.target.value)}
                  onBlur={() => {
                    touch(f.name);
                    const value = draft[f.name];
                    const tidy = f.multiline ? value.trim() : value.trim().replace(/\s+/g, " ");
                    if (tidy !== value) set(f.name, tidy);
                  }}
                  inputProps={{ maxLength: max }}
                  error={Boolean(fieldError(f.name))}
                  helperText={fieldError(f.name) || `${f.helperText || ""}${counter}`.trim() || " "}
                />
                {f.bullets && <BulletPreview text={draft[f.name]} />}
              </Grid>
            );
          })}
          <Grid item xs={12} sm={6}>
            {monthPicker("fromDate", "Start", { required: true })}
          </Grid>
          <Grid item xs={12} sm={6}>
            {monthPicker("toDate", "End", {
              disabled: draft.current,
              required: !draft.current,
              helperText: draft.current ? "Shown as “Present”" : "",
            })}
          </Grid>
          <Grid item xs={12}>
            <FormControlLabel
              control={<Checkbox checked={draft.current} onChange={(e) => set("current", e.target.checked)} />}
              label={currentLabel}
            />
          </Grid>
        </Grid>
        {showErrors && errors.form && (
          <Alert severity="warning" sx={{ mt: 1 }}>
            {errors.form}. Change something, or press Cancel to clear the form.
          </Alert>
        )}
        <Stack direction="row" spacing={1} sx={{ mt: 1 }}>
          <Button type="submit" variant="outlined">
            {editingId ? "Save changes" : addLabel}
          </Button>
          {(editingId || showErrors) && <Button onClick={reset}>Cancel</Button>}
        </Stack>
      </Box>

      <Snackbar
        open={Boolean(removed)}
        autoHideDuration={6000}
        onClose={(e, reason) => reason !== "clickaway" && setRemoved(null)}
        message={removed ? `Deleted ${heading(removed)}` : ""}
        action={
          <Button
            color="primary"
            size="small"
            onClick={() => {
              dispatch({ type: "list/add", list, item: removed });
              setRemoved(null);
            }}
          >
            Undo
          </Button>
        }
      />
    </>
  );
}
