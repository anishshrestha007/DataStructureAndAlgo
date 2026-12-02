import { useState } from "react";
import Grid from "@mui/material/Grid";
import Typography from "@mui/material/Typography";
import TextField from "@mui/material/TextField";
import Divider from "@mui/material/Divider";
import CustomImage from "../common/CustomImage";
import { LIMITS, normalizeUrl } from "../helpers/validation";

const LINK_FIELDS = ["github", "linkedin"];

// Fully controlled: values come from the CV in props and every keystroke is
// dispatched straight away, so nothing is lost when you change steps.
//
// Errors show for a field once you've left it ("touched"), or for every field
// after you press Next. They then update as you type, so you can see a fix work.
export default function PersonalInformation({ personalInfo: info, dispatch, errors, showErrors }) {
  const [touched, setTouched] = useState({});

  const set = (field, value) => dispatch({ type: "personal/update", field, value });

  function handleBlur(name) {
    setTouched((t) => (t[name] ? t : { ...t, [name]: true }));
    const value = info[name];
    // Tidy up when leaving a field: drop extra spaces, and add https:// to bare links.
    const tidy = LINK_FIELDS.includes(name) ? normalizeUrl(value) : name === "description" ? value.trim() : value.trim().replace(/\s+/g, " ");
    if (tidy !== value) set(name, tidy);
  }

  const field = (name, label, { helperText, maxLength, ...props } = {}) => {
    const error = (showErrors || touched[name]) && errors[name];
    return (
      <TextField
        id={name}
        name={name}
        label={label}
        value={info[name]}
        onChange={(e) => set(name, e.target.value)}
        onBlur={() => handleBlur(name)}
        {...props}
        inputProps={{ maxLength, ...props.inputProps }}
        error={Boolean(error)}
        helperText={error || helperText || " "}
      />
    );
  };

  return (
    <>
      <Typography variant="h6" component="h2">
        About you
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
        Fields marked * are needed for your CV.
      </Typography>

      <Grid container columnSpacing={2} rowSpacing={1}>
        <Grid item xs={12} sm={6}>
          {field("firstName", "First name", { required: true, autoComplete: "given-name", maxLength: LIMITS.name })}
        </Grid>
        <Grid item xs={12} sm={6}>
          {field("lastName", "Last name", { required: true, autoComplete: "family-name", maxLength: LIMITS.name })}
        </Grid>
        <Grid item xs={12}>
          {field("title", "Job title", {
            autoComplete: "organization-title",
            placeholder: "e.g. Frontend Developer",
            maxLength: LIMITS.title,
          })}
        </Grid>
        <Grid item xs={12}>
          <CustomImage
            photo={info.photo}
            name={`${info.firstName} ${info.lastName}`}
            setPhoto={(value) => set("photo", value)}
          />
        </Grid>
      </Grid>

      <Divider sx={{ my: 3 }} />
      <Typography variant="subtitle1" component="h3" sx={{ fontWeight: 700, mb: 2 }}>
        Contact
      </Typography>
      <Grid container columnSpacing={2} rowSpacing={1}>
        <Grid item xs={12} sm={6}>
          {field("email", "Email", { required: true, type: "email", autoComplete: "email", maxLength: LIMITS.email })}
        </Grid>
        <Grid item xs={12} sm={6}>
          {field("phone", "Phone", {
            type: "tel",
            autoComplete: "tel",
            maxLength: 25,
            helperText: "Include your country code, e.g. +44 7700 900123",
          })}
        </Grid>
        <Grid item xs={12}>
          {field("address", "Location", {
            autoComplete: "address-level2",
            maxLength: LIMITS.address,
            helperText: "A city and country is enough; skip your street address.",
          })}
        </Grid>
        <Grid item xs={12} sm={6}>
          {field("github", "GitHub profile", {
            type: "url",
            placeholder: "https://github.com/your-name",
            maxLength: LIMITS.url,
          })}
        </Grid>
        <Grid item xs={12} sm={6}>
          {field("linkedin", "LinkedIn profile", {
            type: "url",
            placeholder: "https://www.linkedin.com/in/your-name",
            maxLength: LIMITS.url,
          })}
        </Grid>
      </Grid>

      <Divider sx={{ my: 3 }} />
      <Typography variant="subtitle1" component="h3" sx={{ fontWeight: 700, mb: 2 }}>
        Summary
      </Typography>
      {field("description", "Professional summary", {
        multiline: true,
        minRows: 4,
        maxLength: LIMITS.summary,
        helperText: `2–4 sentences about what you do and what you're good at. ${info.description.length}/${LIMITS.summary}`,
      })}
    </>
  );
}
