import { useState } from "react";
import Container from "@mui/material/Container";
import Typography from "@mui/material/Typography";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import Box from "@mui/material/Box";
import Dialog from "@mui/material/Dialog";
import DialogTitle from "@mui/material/DialogTitle";
import DialogContent from "@mui/material/DialogContent";
import DialogContentText from "@mui/material/DialogContentText";
import DialogActions from "@mui/material/DialogActions";
import {
  ArrowForward as ArrowForwardIcon,
  VerifiedUserOutlined as VerifiedUserOutlinedIcon,
  LockOutlined as LockOutlinedIcon,
  DescriptionOutlined as DescriptionOutlinedIcon,
  PersonOutline as PersonOutlineIcon,
  WorkOutline as WorkOutlineIcon,
  SchoolOutlined as SchoolOutlinedIcon,
  PsychologyOutlined as PsychologyOutlinedIcon,
  FileDownloadOutlined as FileDownloadOutlinedIcon,
} from "@mui/icons-material";

const STEPS = [
  { icon: PersonOutlineIcon, title: "About you", text: "Name, contact details and a short summary." },
  { icon: WorkOutlineIcon, title: "Experience", text: "Jobs, with achievements as bullet points." },
  { icon: SchoolOutlinedIcon, title: "Education", text: "Degrees, courses and where you studied." },
  { icon: PsychologyOutlinedIcon, title: "Skills", text: "The tools and strengths recruiters search for." },
  { icon: FileDownloadOutlinedIcon, title: "Download", text: "Check it against a job ad, then download." },
];

// A small drawing of a finished CV, so you can see what you'll get before starting.
function CvIllustration() {
  const line = (width, color = "#D3D1C7") => <Box sx={{ height: 5, width, bgcolor: color, borderRadius: 1, my: 0.75 }} />;
  return (
    <Box aria-hidden="true" sx={{ bgcolor: "action.hover", borderRadius: 5, p: { xs: 3, md: 5 }, display: "flex", justifyContent: "center" }}>
      <Box sx={{ width: 230, bgcolor: "#fff", borderRadius: 1.5, border: "1px solid #E3E1D9", p: 2.5, color: "#2C2C2A", transform: "rotate(-1.5deg)" }}>
        <Typography sx={{ fontSize: 18, lineHeight: 1.2, fontFamily: "Roboto, sans-serif", fontWeight: 300 }}>
          Jane <b style={{ fontWeight: 700 }}>Doe</b>
        </Typography>
        <Typography sx={{ fontSize: 10, letterSpacing: "0.04em", color: "#534AB7", fontWeight: 600, mt: 0.25, mb: 1 }}>SOFTWARE ENGINEER</Typography>
        <Box sx={{ height: 2, bgcolor: "#534AB7", mb: 1.25 }} />
        {line("100%")}
        {line("80%")}
        <Typography sx={{ fontSize: 9, letterSpacing: "0.08em", color: "#534AB7", fontWeight: 700, mt: 1.5 }}>EXPERIENCE</Typography>
        {line("92%")}
        {line("70%")}
        {line("84%")}
        <Typography sx={{ fontSize: 9, letterSpacing: "0.08em", color: "#534AB7", fontWeight: 700, mt: 1.5 }}>SKILLS</Typography>
        <Stack direction="row" spacing={0.5} sx={{ mt: 0.75 }}>
          {["React", "TypeScript", "SQL"].map((s) => (
            <Box key={s} sx={{ fontSize: 9, px: 0.75, py: 0.25, border: "1px solid #D3D1C7", borderRadius: 4 }}>
              {s}
            </Box>
          ))}
        </Stack>
        <Box sx={{ mt: 2, display: "inline-flex", alignItems: "center", gap: 0.5, fontSize: 11, fontWeight: 600, px: 1, py: 0.25, borderRadius: 4, bgcolor: "#E1F5EE", color: "#085041" }}>
          <VerifiedUserOutlinedIcon sx={{ fontSize: 13 }} /> ATS-friendly
        </Box>
      </Box>
    </Box>
  );
}

export default function Home({ hasDraft, onContinue, onStartBlank, onStartSample }) {
  // Starting over replaces the saved draft, so ask first.
  const [confirm, setConfirm] = useState(null);
  const guard = (action) => () => (hasDraft ? setConfirm(() => action) : action());

  return (
    <Container maxWidth="lg" sx={{ py: { xs: 4, md: 8 } }}>
      <Box
        sx={{
          display: "grid",
          gap: { xs: 4, md: 6 },
          alignItems: "center",
          gridTemplateColumns: { xs: "1fr", md: "minmax(0, 1.15fr) minmax(0, 1fr)" },
        }}
      >
        <Box>
          <Box
            sx={{
              display: "inline-flex",
              alignItems: "center",
              gap: 0.75,
              px: 1.25,
              py: 0.5,
              borderRadius: 5,
              typography: "body2",
              fontWeight: 600,
              bgcolor: "custom.tint",
              color: "custom.tintText",
            }}
          >
            <VerifiedUserOutlinedIcon sx={{ fontSize: 16 }} /> ATS-friendly · free · private
          </Box>
          <Typography component="h1" variant="h2" sx={{ fontSize: { xs: 34, sm: 44, md: 52 }, lineHeight: 1.1, mt: 2.5, maxWidth: 620 }}>
            Build a clean, professional CV in minutes.
          </Typography>
          <Typography variant="h6" component="p" color="text.secondary" sx={{ mt: 2.5, maxWidth: 540, fontWeight: 400, lineHeight: 1.55 }}>
            Get past the screening software and in front of people. Five short steps with a live preview, then a PDF or
            Word file that applicant tracking systems can read.
          </Typography>

          <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} sx={{ mt: 4 }}>
            {hasDraft ? (
              <>
                <Button size="large" variant="contained" onClick={onContinue} endIcon={<ArrowForwardIcon />}>
                  Continue your CV
                </Button>
                <Button size="large" variant="outlined" color="inherit" onClick={guard(onStartBlank)}>
                  Start a new CV
                </Button>
              </>
            ) : (
              <Button size="large" variant="contained" onClick={onStartBlank} endIcon={<ArrowForwardIcon />}>
                Start your CV
              </Button>
            )}
            <Button size="large" variant={hasDraft ? "text" : "outlined"} color="inherit" onClick={guard(onStartSample)}>
              See an example
            </Button>
          </Stack>

          <Stack direction="row" spacing={3} useFlexGap flexWrap="wrap" sx={{ mt: 3, color: "text.secondary" }}>
            <Typography variant="body2" sx={{ display: "flex", alignItems: "center", gap: 0.75 }}>
              <LockOutlinedIcon fontSize="small" /> Stays in your browser
            </Typography>
            <Typography variant="body2" sx={{ display: "flex", alignItems: "center", gap: 0.75 }}>
              <DescriptionOutlinedIcon fontSize="small" /> PDF and Word
            </Typography>
          </Stack>
        </Box>

        <CvIllustration />
      </Box>

      <Box
        component="ol"
        aria-label="How it works"
        sx={{
          listStyle: "none",
          p: 0,
          m: 0,
          mt: { xs: 6, md: 10 },
          display: "grid",
          gap: 2,
          gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr", md: "repeat(5, 1fr)" },
        }}
      >
        {STEPS.map(({ icon: Icon, title, text }, i) => (
          <Box component="li" key={title} sx={{ p: 2.5, borderRadius: 4, border: 1, borderColor: "divider", bgcolor: "background.paper" }}>
            <Stack direction="row" alignItems="center" spacing={1}>
              <Box sx={{ width: 32, height: 32, borderRadius: 2, display: "grid", placeItems: "center", bgcolor: "custom.tint", color: "custom.tintText" }}>
                <Icon sx={{ fontSize: 18 }} />
              </Box>
              <Typography variant="caption" color="text.secondary">
                Step {i + 1}
              </Typography>
            </Stack>
            <Typography variant="subtitle1" sx={{ mt: 1.5 }}>
              {title}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {text}
            </Typography>
          </Box>
        ))}
      </Box>

      <Dialog open={Boolean(confirm)} onClose={() => setConfirm(null)}>
        <DialogTitle>Replace your current CV?</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Your saved CV will be replaced. This can't be undone, so download it first if you want to keep it.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirm(null)}>Keep my CV</Button>
          <Button
            color="error"
            onClick={() => {
              const action = confirm;
              setConfirm(null);
              action();
            }}
          >
            Replace it
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
}
