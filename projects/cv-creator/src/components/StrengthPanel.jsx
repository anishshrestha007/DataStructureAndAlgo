import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import LinearProgress from "@mui/material/LinearProgress";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { ArrowForward as ArrowForwardIcon, CheckCircleOutline as CheckIcon } from "@mui/icons-material";

import { strengthLabel } from "../helpers/strength";

export function StrengthBar({ score, height = 6 }) {
  const color = score >= 65 ? "success" : score >= 40 ? "warning" : "primary";
  return (
    <LinearProgress
      variant="determinate"
      value={score}
      color={color}
      aria-hidden="true"
      sx={{ height, borderRadius: height, bgcolor: "divider" }}
    />
  );
}

// "CV strength": the score, a bar, and the next few things to improve. Each tip
// is a button that takes you to the step where you can fix it.
export default function StrengthPanel({ strength, onGo, limit = 3 }) {
  const { score, todo } = strength;
  return (
    <Box>
      <Stack direction="row" alignItems="baseline" justifyContent="space-between" sx={{ mb: 0.75 }}>
        <Typography variant="subtitle2" component="h2">
          CV strength
        </Typography>
        <Typography variant="body2" sx={{ fontWeight: 600 }}>
          {score}% <Box component="span" sx={{ color: "text.secondary", fontWeight: 400 }}>· {strengthLabel(score)}</Box>
        </Typography>
      </Stack>
      <StrengthBar score={score} />

      {todo.length > 0 ? (
        <Box component="ul" aria-label="To improve" sx={{ listStyle: "none", p: 0, m: 0, mt: 1.5 }}>
          <Typography variant="caption" color="text.secondary" component="li" sx={{ display: "block", mb: 0.5 }}>
            To improve
          </Typography>
          {todo.slice(0, limit).map((item) => (
            <li key={item.id}>
              <ButtonBase
                onClick={() => onGo(item.step)}
                sx={{
                  width: "100%",
                  justifyContent: "space-between",
                  textAlign: "left",
                  gap: 1,
                  px: 1,
                  py: 0.75,
                  mx: -1,
                  borderRadius: 2,
                  typography: "body2",
                  color: "text.primary",
                  "&:hover, &:focus-visible": { bgcolor: "action.hover" },
                }}
              >
                <span>{item.label}</span>
                <ArrowForwardIcon sx={{ fontSize: 16, color: "text.secondary", flex: "none" }} />
              </ButtonBase>
            </li>
          ))}
        </Box>
      ) : (
        <Typography variant="body2" sx={{ mt: 1.5, display: "flex", alignItems: "center", gap: 0.75, color: "success.main" }}>
          <CheckIcon fontSize="small" /> Your CV covers everything we check
        </Typography>
      )}
    </Box>
  );
}
