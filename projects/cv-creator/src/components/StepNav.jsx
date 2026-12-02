import { useState } from "react";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import ListItemIcon from "@mui/material/ListItemIcon";
import ListItemText from "@mui/material/ListItemText";
import Popover from "@mui/material/Popover";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { Check as CheckIcon, PriorityHigh as PriorityHighIcon, ExpandMore as ExpandMoreIcon } from "@mui/icons-material";

import StrengthPanel, { StrengthBar } from "./StrengthPanel";

// The round marker beside each step: a tick when done, "!" when it needs fixing,
// otherwise the step number (filled for the current step).
function StepDot({ index, state }) {
  const styles = {
    done: { bgcolor: "custom.successTint", color: "custom.successText" },
    error: { bgcolor: "error.main", color: "error.contrastText" },
    current: { bgcolor: "primary.main", color: "primary.contrastText" },
    todo: { border: 1, borderColor: "divider", color: "text.secondary" },
  }[state];
  return (
    <Box
      aria-hidden="true"
      sx={{
        width: 24,
        height: 24,
        flex: "none",
        borderRadius: "50%",
        display: "grid",
        placeItems: "center",
        fontSize: 12,
        fontWeight: 600,
        ...styles,
      }}
    >
      {state === "done" ? <CheckIcon sx={{ fontSize: 15 }} /> : state === "error" ? <PriorityHighIcon sx={{ fontSize: 15 }} /> : index + 1}
    </Box>
  );
}

const stateOf = (i, { activeStep, completed, errorStep }) =>
  i === errorStep && i !== activeStep ? "error" : i === activeStep ? "current" : completed[i] ? "done" : "todo";

// Desktop: steps down the side, with the CV strength and "To improve" list below.
export function StepSidebar({ steps, activeStep, completed, errorStep, onSelect, strength, footer }) {
  return (
    <Box component="nav" aria-label="Steps" className="no-print" sx={{ position: "sticky", top: 88 }}>
      <Box component="ol" sx={{ listStyle: "none", p: 0, m: 0 }}>
        {steps.map((step, i) => {
          const state = stateOf(i, { activeStep, completed, errorStep });
          const current = i === activeStep;
          return (
            <li key={step.label}>
              <ButtonBase
                onClick={() => onSelect(i)}
                aria-current={current ? "step" : undefined}
                sx={{
                  width: "100%",
                  justifyContent: "flex-start",
                  gap: 1.5,
                  px: 1.25,
                  py: 1,
                  mb: 0.5,
                  borderRadius: 2.5,
                  textAlign: "left",
                  bgcolor: current ? "custom.tint" : "transparent",
                  color: current ? "custom.tintText" : "text.primary",
                  "&:hover, &:focus-visible": { bgcolor: current ? "custom.tint" : "action.hover" },
                }}
              >
                <StepDot index={i} state={state} />
                <Box sx={{ minWidth: 0 }}>
                  <Typography variant="body2" sx={{ fontWeight: current ? 650 : 500 }}>
                    {step.label}
                  </Typography>
                  <Typography variant="caption" sx={{ color: state === "error" ? "error.main" : current ? "inherit" : "text.secondary", opacity: current ? 0.85 : 1 }}>
                    {state === "error" ? "Needs fixing" : step.hint}
                  </Typography>
                </Box>
              </ButtonBase>
            </li>
          );
        })}
      </Box>

      <Box sx={{ mt: 2.5, pt: 2.5, borderTop: 1, borderColor: "divider" }}>
        <StrengthPanel strength={strength} onGo={onSelect} />
      </Box>
      {footer}
    </Box>
  );
}

// Phones and tablets: "Step 2 of 5 · Experience" with a progress bar. Tapping the
// step opens a menu to jump to any step; tapping the score shows what to improve.
export function StepHeader({ steps, activeStep, completed, errorStep, onSelect, strength, extraMenuItems }) {
  const [menuAnchor, setMenuAnchor] = useState(null);
  const [tipsAnchor, setTipsAnchor] = useState(null);
  const progress = ((activeStep + 1) / steps.length) * 100;

  return (
    <Box
      className="no-print"
      sx={{
        position: "sticky",
        top: { xs: 56, sm: 64 },
        zIndex: 2,
        mx: { xs: -2, sm: -3 },
        mb: 2,
        px: { xs: 2, sm: 3 },
        pt: 1.25,
        pb: 1.5,
        bgcolor: "background.default",
        borderBottom: 1,
        borderColor: "divider",
      }}
    >
      <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={1}>
        <ButtonBase
          onClick={(e) => setMenuAnchor(e.currentTarget)}
          aria-haspopup="menu"
          aria-label={`Step ${activeStep + 1} of ${steps.length}: ${steps[activeStep].label}. Change step`}
          sx={{ gap: 0.5, borderRadius: 2, px: 0.5, mx: -0.5, py: 0.25, typography: "body2" }}
        >
          <Box component="span" sx={{ color: "text.secondary" }}>
            Step {activeStep + 1} of {steps.length} ·
          </Box>
          <Box component="span" sx={{ fontWeight: 650 }}>
            {steps[activeStep].label}
          </Box>
          <ExpandMoreIcon sx={{ fontSize: 18, color: "text.secondary" }} />
        </ButtonBase>
        <ButtonBase
          onClick={(e) => setTipsAnchor(e.currentTarget)}
          aria-label={`CV strength ${strength.score}%. Show what to improve`}
          sx={{ gap: 0.75, borderRadius: 2, px: 0.75, py: 0.25, typography: "body2", color: "text.secondary" }}
        >
          <Box sx={{ width: 44 }}>
            <StrengthBar score={strength.score} height={5} />
          </Box>
          {strength.score}%
        </ButtonBase>
      </Stack>
      <Box
        role="progressbar"
        aria-label="Progress through the steps"
        aria-valuenow={activeStep + 1}
        aria-valuemin={1}
        aria-valuemax={steps.length}
        sx={{ mt: 1, height: 4, borderRadius: 2, bgcolor: "divider", overflow: "hidden" }}
      >
        <Box sx={{ width: `${progress}%`, height: "100%", bgcolor: "primary.main", transition: "width .25s" }} />
      </Box>

      <Menu anchorEl={menuAnchor} open={Boolean(menuAnchor)} onClose={() => setMenuAnchor(null)}>
        {steps.map((step, i) => (
          <MenuItem
            key={step.label}
            selected={i === activeStep}
            onClick={() => {
              setMenuAnchor(null);
              onSelect(i);
            }}
          >
            <ListItemIcon>
              <StepDot index={i} state={stateOf(i, { activeStep, completed, errorStep })} />
            </ListItemIcon>
            <ListItemText>{step.label}</ListItemText>
          </MenuItem>
        ))}
        {extraMenuItems?.(() => setMenuAnchor(null))}
      </Menu>

      <Popover
        open={Boolean(tipsAnchor)}
        anchorEl={tipsAnchor}
        onClose={() => setTipsAnchor(null)}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
        transformOrigin={{ vertical: "top", horizontal: "right" }}
        slotProps={{ paper: { sx: { p: 2, width: 300, maxWidth: "calc(100vw - 32px)" } } }}
      >
        <StrengthPanel
          strength={strength}
          limit={5}
          onGo={(step) => {
            setTipsAnchor(null);
            onSelect(step);
          }}
        />
      </Popover>
    </Box>
  );
}
