import { useEffect, useState } from "react";
import Grid from "@mui/material/Grid";
import TextField from "@mui/material/TextField";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const THIS_YEAR = new Date().getFullYear();
const YEARS = Array.from({ length: 60 }, (_, i) => String(THIS_YEAR - i));

// A month + year picker made of two native dropdowns. Native selects are easy
// to use on phones and need no extra library. The value is "YYYY-MM", or ""
// until both parts are picked.
export default function MonthYearField({ id, label, value, onChange, error, helperText, disabled, required }) {
  const [month, setMonth] = useState(value ? value.slice(5, 7) : "");
  const [year, setYear] = useState(value ? value.slice(0, 4) : "");

  // Follow outside changes, e.g. when an entry is loaded for editing or the form resets.
  useEffect(() => {
    setMonth(value ? value.slice(5, 7) : "");
    setYear(value ? value.slice(0, 4) : "");
  }, [value]);

  function update(nextMonth, nextYear) {
    setMonth(nextMonth);
    setYear(nextYear);
    onChange(nextMonth && nextYear ? `${nextYear}-${nextMonth}` : "");
  }

  const common = {
    select: true,
    SelectProps: { native: true },
    InputLabelProps: { shrink: true },
    disabled,
    error: Boolean(error),
    required,
  };

  return (
    <Grid container columnSpacing={1}>
      <Grid item xs={6}>
        <TextField
          {...common}
          id={`${id}-month`}
          label={`${label} month`}
          value={month}
          onChange={(e) => update(e.target.value, year)}
          helperText={error || helperText || " "}
        >
          <option value="">Select…</option>
          {MONTHS.map((m, i) => (
            <option key={m} value={String(i + 1).padStart(2, "0")}>
              {m}
            </option>
          ))}
        </TextField>
      </Grid>
      <Grid item xs={6}>
        <TextField
          {...common}
          id={`${id}-year`}
          label={`${label} year`}
          value={year}
          onChange={(e) => update(month, e.target.value)}
          helperText=" "
        >
          <option value="">Select…</option>
          {YEARS.map((y) => (
            <option key={y} value={y}>
              {y}
            </option>
          ))}
        </TextField>
      </Grid>
    </Grid>
  );
}
