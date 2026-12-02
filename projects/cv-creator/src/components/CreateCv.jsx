import { useMemo, useState } from "react";
import Box from "@mui/material/Box";
import Paper from "@mui/material/Paper";
import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";
import Stack from "@mui/material/Stack";
import Divider from "@mui/material/Divider";
import Dialog from "@mui/material/Dialog";
import DialogTitle from "@mui/material/DialogTitle";
import DialogContent from "@mui/material/DialogContent";
import DialogContentText from "@mui/material/DialogContentText";
import DialogActions from "@mui/material/DialogActions";
import IconButton from "@mui/material/IconButton";
import MenuItem from "@mui/material/MenuItem";
import useMediaQuery from "@mui/material/useMediaQuery";
import {
  VisibilityOutlined as VisibilityOutlinedIcon,
  Close as CloseIcon,
  ArrowForward as ArrowForwardIcon,
  RestartAlt as RestartAltIcon,
} from "@mui/icons-material";

import PersonalInformation from "./PersonalInformation";
import Experience from "./Experience";
import Education from "./Education";
import Review from "./Review";
import Skills from "./Skills";
import { StepSidebar, StepHeader } from "./StepNav";
import LivePreview, { ScaledCv } from "../common/LivePreview";
import { validatePersonal } from "../helpers/validation";
import { cvStrength } from "../helpers/strength";

const steps = [
  { label: "Personal", hint: "You and your contact details" },
  { label: "Experience", hint: "Jobs and achievements" },
  { label: "Education", hint: "Degrees and courses" },
  { label: "Skills", hint: "What you're good at" },
  { label: "Review", hint: "Template and download" },
];
// What an unfinished form on each step holds, for the "not added yet" warning.
const UNSAVED = {
  1: { thing: "job", button: "Add job" },
  2: { thing: "qualification", button: "Add qualification" },
  3: { thing: "skill", button: "Add" },
};
const PREVIEW_KEY = "cv-creator:show-preview";

function loadPreviewSetting() {
  try {
    return localStorage.getItem(PREVIEW_KEY) !== "false";
  } catch (e) {
    return true;
  }
}

export default function CreateCv({ cv, dispatch, onStartOver }) {
  const [activeStep, setActiveStep] = useState(0);
  const [showPersonalErrors, setShowPersonalErrors] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  // The job or qualification being edited, so the preview can highlight it.
  const [editingEntryId, setEditingEntryId] = useState(null);

  // Layout: a step sidebar from tablet width up, and the live preview beside
  // the form on wide screens. Smaller screens get a header and a bottom bar.
  const desktop = useMediaQuery((theme) => theme.breakpoints.up("md"));
  const wide = useMediaQuery((theme) => theme.breakpoints.up("lg"));
  const [showPreview, setShowPreview] = useState(loadPreviewSetting);
  const [previewOpen, setPreviewOpen] = useState(false);

  function togglePreview(value) {
    setShowPreview(value);
    try {
      localStorage.setItem(PREVIEW_KEY, String(value));
    } catch (e) {
      /* the setting just won't be remembered */
    }
  }

  const personalErrors = validatePersonal(cv.personalInformation);
  const personalValid = Object.keys(personalErrors).length === 0;
  const strength = useMemo(() => cvStrength(cv), [cv]);
  const completed = [personalValid, cv.experienceList.length > 0, cv.educationList.length > 0, cv.skills.length > 0, false];
  const errorStep = showPersonalErrors && !personalValid ? 0 : null;

  // True while the Experience, Education or Skills form has something typed that
  // hasn't been added yet. Leaving the step would lose it, so we ask first.
  const [entryDirty, setEntryDirty] = useState(false);
  const [pendingStep, setPendingStep] = useState(null);

  function goTo(step, { force = false } = {}) {
    if (step === activeStep) return;
    if (!force && entryDirty && UNSAVED[activeStep]) {
      setPendingStep(step);
      return;
    }
    // Leaving the first step shows what's missing, but never blocks you:
    // the Review step won't download until it's fixed.
    if (activeStep === 0 && !personalValid) setShowPersonalErrors(true);
    setEntryDirty(false);
    setEditingEntryId(null);
    setActiveStep(step);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handleNext() {
    if (activeStep === 0 && !personalValid) {
      setShowPersonalErrors(true);
      // Move focus to the first field that needs attention.
      const first = Object.keys(personalErrors)[0];
      document.getElementById(first)?.focus();
      return;
    }
    goTo(activeStep + 1);
  }

  let content;
  switch (activeStep) {
    case 0:
      content = (
        <PersonalInformation
          personalInfo={cv.personalInformation}
          dispatch={dispatch}
          errors={personalErrors}
          showErrors={showPersonalErrors}
        />
      );
      break;
    case 1:
      content = (
        <Experience
          experienceInfo={cv.experienceList}
          dispatch={dispatch}
          onDirtyChange={setEntryDirty}
          onEditingChange={setEditingEntryId}
        />
      );
      break;
    case 2:
      content = (
        <Education
          educationInfo={cv.educationList}
          dispatch={dispatch}
          onDirtyChange={setEntryDirty}
          onEditingChange={setEditingEntryId}
        />
      );
      break;
    case 3:
      content = <Skills cv={cv} dispatch={dispatch} onDirtyChange={setEntryDirty} />;
      break;
    default:
      content = <Review cvInfo={cv} dispatch={dispatch} personalErrors={personalErrors} onEdit={() => goTo(0)} />;
  }

  const isReview = activeStep === steps.length - 1;
  const sidePreview = !isReview && wide && showPreview;
  const next = steps[activeStep + 1];
  const nav = { steps, activeStep, completed, errorStep, onSelect: goTo, strength };

  const formCard = (
    <Paper
      variant="outlined"
      component="section"
      aria-label={steps[activeStep].label}
      sx={{ p: { xs: 2, sm: 3, md: isReview ? 3 : 4 }, borderRadius: 4 }}
      className={isReview ? "review-paper" : undefined}
    >
      {content}

      {/* Desktop: Back / Next at the end of the form. Phones use the bottom bar. */}
      {desktop && !isReview && (
        <Stack direction="row" justifyContent="space-between" sx={{ mt: 4, pt: 3, borderTop: 1, borderColor: "divider" }}>
          <Button color="inherit" disabled={activeStep === 0} onClick={() => goTo(activeStep - 1)}>
            Back
          </Button>
          <Button variant="contained" size="large" onClick={handleNext} endIcon={<ArrowForwardIcon />}>
            {next.label === "Review" ? "Review your CV" : `Next: ${next.label.toLowerCase()}`}
          </Button>
        </Stack>
      )}
    </Paper>
  );

  return (
    <Box sx={{ maxWidth: 1480, mx: "auto", px: { xs: 2, sm: 3 }, pt: { xs: 0, md: 4 }, pb: { xs: 12, md: 6 } }}>
      {!desktop && (
        <StepHeader
          {...nav}
          extraMenuItems={(close) => [
            <Divider key="divider" />,
            <MenuItem
              key="start-over"
              onClick={() => {
                close();
                setConfirmReset(true);
              }}
            >
              Start over
            </MenuItem>,
          ]}
        />
      )}

      <Box
        sx={
          desktop
            ? {
                display: "grid",
                gap: 3,
                alignItems: "start",
                gridTemplateColumns: sidePreview ? "236px minmax(0, 1fr) minmax(0, 0.9fr)" : "236px minmax(0, 1fr)",
              }
            : undefined
        }
      >
        {desktop && (
          <StepSidebar
            {...nav}
            footer={
              <Stack spacing={0.5} sx={{ mt: 2.5, pt: 2, borderTop: 1, borderColor: "divider" }}>
                {!isReview && !sidePreview && (
                  <Button
                    color="inherit"
                    startIcon={<VisibilityOutlinedIcon />}
                    onClick={() => (wide ? togglePreview(true) : setPreviewOpen(true))}
                    sx={{ justifyContent: "flex-start" }}
                  >
                    {wide ? "Show preview" : "Preview"}
                  </Button>
                )}
                <Button
                  color="inherit"
                  startIcon={<RestartAltIcon />}
                  onClick={() => setConfirmReset(true)}
                  sx={{ justifyContent: "flex-start", color: "text.secondary" }}
                >
                  Start over
                </Button>
              </Stack>
            }
          />
        )}

        {formCard}

        {sidePreview && (
          <LivePreview
            cv={cv}
            highlightId={editingEntryId}
            onHide={() => togglePreview(false)}
            onOpenReview={() => goTo(steps.length - 1)}
          />
        )}
      </Box>

      {/* Phones: Back, Preview and Next stay within thumb reach at the bottom. */}
      {!desktop && (
        <Box
          className="no-print"
          sx={{
            position: "fixed",
            left: 0,
            right: 0,
            bottom: 0,
            zIndex: 3,
            display: "flex",
            gap: 1,
            px: 2,
            py: 1.25,
            pb: "calc(10px + env(safe-area-inset-bottom))",
            bgcolor: "background.paper",
            borderTop: 1,
            borderColor: "divider",
          }}
        >
          <Button variant="outlined" color="inherit" disabled={activeStep === 0} onClick={() => goTo(activeStep - 1)}>
            Back
          </Button>
          {!isReview && (
            <>
              <IconButton aria-label="Preview" onClick={() => setPreviewOpen(true)} sx={{ border: 1, borderColor: "divider", borderRadius: 2.5 }}>
                <VisibilityOutlinedIcon />
              </IconButton>
              <Button variant="contained" onClick={handleNext} sx={{ flex: 1 }}>
                {next.label === "Review" ? "Review" : "Next"}
              </Button>
            </>
          )}
        </Box>
      )}

      {/* Smaller screens: the preview opens full screen */}
      <Dialog fullScreen open={previewOpen && !wide && !isReview} onClose={() => setPreviewOpen(false)} aria-labelledby="preview-dialog-title">
        <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ px: 2, py: 1, borderBottom: 1, borderColor: "divider" }}>
          <Typography id="preview-dialog-title" variant="h6" component="h2">
            Preview
          </Typography>
          <IconButton aria-label="Close preview" onClick={() => setPreviewOpen(false)}>
            <CloseIcon />
          </IconButton>
        </Stack>
        <Box sx={{ p: 2, bgcolor: "background.default", flex: 1, overflowY: "auto" }}>
          <ScaledCv cv={cv} />
        </Box>
      </Dialog>

      <Dialog open={confirmReset} onClose={() => setConfirmReset(false)}>
        <DialogTitle>Start a new CV?</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Everything you've entered will be cleared. This can't be undone, so download your CV first if you want to
            keep it.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirmReset(false)}>Keep my CV</Button>
          <Button
            color="error"
            onClick={() => {
              setConfirmReset(false);
              setShowPersonalErrors(false);
              setActiveStep(0);
              onStartOver();
            }}
          >
            Clear everything
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={pendingStep !== null} onClose={() => setPendingStep(null)}>
        <DialogTitle>This {UNSAVED[activeStep]?.thing} hasn't been added yet</DialogTitle>
        <DialogContent>
          <DialogContentText>
            You've typed something but haven't pressed “{UNSAVED[activeStep]?.button}”. If you leave now, what you
            typed will be lost.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setPendingStep(null)} autoFocus>
            Stay and finish it
          </Button>
          <Button
            color="error"
            onClick={() => {
              const step = pendingStep;
              setPendingStep(null);
              goTo(step, { force: true });
            }}
          >
            Discard and continue
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
