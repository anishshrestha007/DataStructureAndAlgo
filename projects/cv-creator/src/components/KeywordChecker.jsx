import Accordion from "@mui/material/Accordion";
import AccordionSummary from "@mui/material/AccordionSummary";
import AccordionDetails from "@mui/material/AccordionDetails";
import Box from "@mui/material/Box";
import Chip from "@mui/material/Chip";
import LinearProgress from "@mui/material/LinearProgress";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { ExpandMore as ExpandMoreIcon, Add as AddIcon, Check as CheckIcon } from "@mui/icons-material";

import { MAX_SKILLS } from "../Reducer";

const MAX_AD_LENGTH = 15000;

// Paste a job ad: shows which of its skills your CV mentions and which it doesn't.
// Everything runs in the browser; the ad is never sent anywhere.
// The Review step owns the ad text and the result, so its "Job ad match" tile can show the score too.
export default function KeywordChecker({ cv, dispatch, ad, onAdChange, result, expanded, onExpandedChange }) {
  const skillsFull = cv.skills.length >= MAX_SKILLS;

  const tone = result.score >= 75 ? "success" : result.score >= 50 ? "warning" : "error";

  return (
    <Accordion
      variant="outlined"
      disableGutters
      expanded={expanded}
      onChange={(e, open) => onExpandedChange(open)}
      sx={{ borderRadius: 3, "&:before": { display: "none" }, overflow: "hidden" }}
    >
      <AccordionSummary expandIcon={<ExpandMoreIcon />} aria-controls="keyword-checker" id="keyword-checker-header">
        <Box>
          <Typography sx={{ fontWeight: 700 }}>Check against a job ad</Typography>
          <Typography variant="body2" color="text.secondary">
            See which of the ad&apos;s skills your CV mentions, and which are missing.
          </Typography>
        </Box>
      </AccordionSummary>
      <AccordionDetails id="keyword-checker">
        <TextField
          id="job-ad"
          label="Paste the job ad here"
          multiline
          minRows={5}
          maxRows={14}
          value={ad}
          onChange={(e) => onAdChange(e.target.value)}
          inputProps={{ maxLength: MAX_AD_LENGTH }}
          helperText="This stays in your browser and isn't saved or sent anywhere."
        />

        {ad.trim() && result.wanted.length === 0 && (
          <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
            No well-known skills found in this ad. The checker only recognises common skills and tools, so read the ad
            for anything specific it asks for.
          </Typography>
        )}

        {result.wanted.length > 0 && (
          <Box sx={{ mt: 2 }} aria-live="polite">
            <Stack direction="row" alignItems="center" spacing={2}>
              <Typography sx={{ fontWeight: 700, minWidth: 64 }}>{result.score}% match</Typography>
              <LinearProgress
                variant="determinate"
                value={result.score}
                color={tone}
                sx={{ flex: 1, height: 8, borderRadius: 4 }}
                aria-label={`Your CV mentions ${result.found.length} of ${result.wanted.length} skills from the ad`}
              />
            </Stack>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
              Your CV mentions {result.found.length} of the {result.wanted.length} skills this ad asks for.
            </Typography>

            {result.missing.length > 0 && (
              <Box sx={{ mt: 2 }}>
                <Typography variant="subtitle2" component="h3">
                  Not in your CV yet
                </Typography>
                <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 1 }}>
                  Only add skills you really have. Better still, mention them in a job bullet point to show how you
                  used them.
                </Typography>
                <Stack direction="row" useFlexGap flexWrap="wrap" spacing={1}>
                  {result.missing.map((skill) => (
                    <Chip
                      key={skill}
                      label={skill}
                      color="warning"
                      variant="outlined"
                      icon={<AddIcon />}
                      disabled={skillsFull}
                      onClick={() => dispatch({ type: "skills/add", skill })}
                      aria-label={`Add ${skill} to your skills`}
                    />
                  ))}
                </Stack>
              </Box>
            )}

            {result.found.length > 0 && (
              <Box sx={{ mt: 2 }}>
                <Typography variant="subtitle2" component="h3" sx={{ mb: 1 }}>
                  Already in your CV
                </Typography>
                <Stack direction="row" useFlexGap flexWrap="wrap" spacing={1}>
                  {result.found.map((skill) => (
                    <Chip key={skill} label={skill} color="success" variant="outlined" icon={<CheckIcon />} />
                  ))}
                </Stack>
              </Box>
            )}
          </Box>
        )}
      </AccordionDetails>
    </Accordion>
  );
}
