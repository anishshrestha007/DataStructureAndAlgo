import { useMemo, useState } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import ButtonBase from "@mui/material/ButtonBase";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import Snackbar from "@mui/material/Snackbar";
import CircularProgress from "@mui/material/CircularProgress";
import Dialog from "@mui/material/Dialog";
import DialogTitle from "@mui/material/DialogTitle";
import DialogContent from "@mui/material/DialogContent";
import DialogActions from "@mui/material/DialogActions";
import {
  FileDownloadOutlined as FileDownloadOutlinedIcon,
  PrintOutlined as PrintOutlinedIcon,
  DescriptionOutlined as DescriptionOutlinedIcon,
  ManageSearchOutlined as ManageSearchOutlinedIcon,
  CheckCircle as CheckCircleIcon,
} from "@mui/icons-material";

import { ScaledCv } from "../common/LivePreview";
import KeywordChecker from "./KeywordChecker";
import { cvToPlainText, fileBaseName, saveBlob } from "../export/cvModel";
// The PDF builder is small; jsPDF itself is only loaded when someone downloads.
import { buildTextPdf, unsupportedCharacters } from "../export/textPdf";
import { compareWithJobAd } from "../helpers/keywords";

const FIELD_LABELS = {
  firstName: "First name",
  lastName: "Last name",
  title: "Job title",
  email: "Email",
  phone: "Phone",
  address: "Location",
  github: "GitHub",
  linkedin: "LinkedIn",
  description: "Summary",
};

// ---------- Downloads ----------

// The text PDF, built from real text so it can be searched and read by ATS software.
// If the CV uses characters the PDF's built-in font can't show (e.g. non-Latin
// scripts), it falls back to a picture of the CV and says so.
async function downloadTextPdf(cv) {
  const { jsPDF } = await import("jspdf");
  const missing = unsupportedCharacters(cv);
  if (missing.length) {
    await downloadImagePdf(document.getElementById("resume-wrapper"), `${fileBaseName(cv)}.pdf`, jsPDF);
    return { fallback: missing };
  }
  buildTextPdf(jsPDF, cv).save(`${fileBaseName(cv)}.pdf`);
  return { fallback: null };
}

// Fallback: a picture of the CV laid out on A4 pages (looks right, but has no real text).
async function downloadImagePdf(element, fileName, jsPDF) {
  const { default: html2canvas } = await import("html2canvas");
  const A4 = { width: 210, height: 297 };
  // The on-screen CV is shrunk to fit; capture it at full size.
  const scaled = element.closest(".cv-preview-page");
  const previousTransform = scaled?.style.transform;
  if (scaled) scaled.style.transform = "none";
  element.classList.add("cv--export");
  try {
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const canvas = await html2canvas(element, { scale: 2, backgroundColor: "#ffffff", windowWidth: 1200 });
    const image = canvas.toDataURL("image/jpeg", 0.92);
    const pdf = new jsPDF({ unit: "mm", format: "a4" });
    const imageHeight = (canvas.height * A4.width) / canvas.width;
    let offset = 0;
    pdf.addImage(image, "JPEG", 0, offset, A4.width, imageHeight);
    while (imageHeight + offset > A4.height + 1) {
      offset -= A4.height;
      pdf.addPage();
      pdf.addImage(image, "JPEG", 0, offset, A4.width, imageHeight);
    }
    pdf.save(fileName);
  } finally {
    element.classList.remove("cv--export");
    if (scaled) scaled.style.transform = previousTransform;
  }
}

async function downloadWord(cv) {
  const [docx, { buildDocx }] = await Promise.all([import("docx"), import("../export/docx")]);
  const blob = await docx.Packer.toBlob(buildDocx(docx, cv));
  saveBlob(blob, `${fileBaseName(cv)}.docx`);
}

// ---------- Templates ----------

// Small drawings of each layout, so choosing a template is a visual choice.
function Thumbnail({ layout }) {
  const line = (width, color = "#D3D1C7") => <Box sx={{ height: 3, width, bgcolor: color, borderRadius: 1, my: "3px" }} />;
  return (
    <Box aria-hidden="true" sx={{ height: 76, bgcolor: "#fff", border: "1px solid #E3E1D9", borderRadius: 1, display: "flex", overflow: "hidden" }}>
      {layout === "classic" && (
        <Box sx={{ width: "32%", bgcolor: "#2C2C2A", p: 0.75 }}>
          <Box sx={{ width: 14, height: 14, borderRadius: "50%", bgcolor: "#888780", mx: "auto", mb: 0.75 }} />
          {line("80%", "#5F5E5A")}
          {line("60%", "#5F5E5A")}
        </Box>
      )}
      <Box sx={{ flex: 1, p: 0.75 }}>
        {line("55%", "#2C2C2A")}
        {line("35%", "#534AB7")}
        <Box sx={{ height: 2, bgcolor: "#534AB7", my: 0.5 }} />
        {line("90%")}
        {line("75%")}
        {line("85%")}
      </Box>
    </Box>
  );
}

const TEMPLATES = [
  { value: "classic", name: "Classic", note: "Two columns with a sidebar and photo" },
  { value: "single", name: "Simple", note: "One column, best for ATS" },
];

function TemplatePicker({ layout, dispatch }) {
  return (
    <Box role="radiogroup" aria-label="Template" sx={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 1.5 }}>
      {TEMPLATES.map((t) => {
        const selected = layout === t.value;
        return (
          <ButtonBase
            key={t.value}
            role="radio"
            aria-checked={selected}
            aria-label={`${t.name}: ${t.note}`}
            onClick={() => dispatch({ type: "layout/set", layout: t.value })}
            sx={{
              display: "block",
              textAlign: "left",
              p: 1.25,
              borderRadius: 3,
              border: selected ? 2 : 1,
              borderColor: selected ? "primary.main" : "divider",
              m: selected ? 0 : "1px",
              "&:hover": { borderColor: selected ? "primary.main" : "text.secondary" },
            }}
          >
            <Thumbnail layout={t.value} />
            <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mt: 1 }}>
              <Typography variant="body2" sx={{ fontWeight: 600 }}>
                {t.name}
              </Typography>
              {selected && <CheckCircleIcon color="primary" sx={{ fontSize: 18 }} />}
            </Stack>
            <Typography variant="caption" color="text.secondary">
              {t.note}
            </Typography>
          </ButtonBase>
        );
      })}
    </Box>
  );
}

// ---------- Score tiles ----------

function ScoreTile({ label, value, tone, note, onClick }) {
  const Root = onClick ? ButtonBase : Box;
  return (
    <Root
      onClick={onClick}
      sx={{
        display: "block",
        textAlign: "left",
        width: "100%",
        p: 1.5,
        borderRadius: 3,
        bgcolor: "action.hover",
        ...(onClick && { "&:hover": { bgcolor: "action.selected" } }),
      }}
    >
      <Typography variant="caption" color="text.secondary" component="p">
        {label}
      </Typography>
      <Typography sx={{ fontSize: 22, fontWeight: 700, lineHeight: 1.3, color: tone ? `${tone}.main` : "text.primary" }}>{value}</Typography>
      <Typography variant="caption" color="text.secondary" component="p">
        {note}
      </Typography>
    </Root>
  );
}

function atsReadability(cv, missingChars) {
  if (missingChars.length) return { value: "Fair", tone: "warning", note: "Some characters only work in Word or Print" };
  if (cv.layout === "single") return { value: "Excellent", tone: "success", note: "Real text, one column" };
  return { value: "Good", tone: "success", note: "Real text. Simple is safest" };
}

// ---------- The step ----------

export default function Review({ cvInfo: cv, dispatch, personalErrors, onEdit }) {
  const [busy, setBusy] = useState(null); // "pdf" | "word" | null
  const [message, setMessage] = useState("");
  const [showAtsText, setShowAtsText] = useState(false);
  const [copied, setCopied] = useState(false);
  const [ad, setAd] = useState("");
  const [checkerOpen, setCheckerOpen] = useState(false);

  const missing = Object.keys(personalErrors).length > 0;
  const cvText = useMemo(() => cvToPlainText(cv), [cv]);
  const match = useMemo(() => compareWithJobAd(ad, cvText), [ad, cvText]);
  const readability = atsReadability(cv, unsupportedCharacters(cv));

  async function run(kind, action) {
    setBusy(kind);
    try {
      const result = await action();
      if (result?.fallback) {
        setMessage(
          `Your CV uses characters (${result.fallback.slice(0, 3).join(" ")}) the PDF font can't show as text, so this PDF is a picture. For an ATS-friendly copy, use Word or Print → Save as PDF.`
        );
      } else {
        setMessage(kind === "word" ? "Downloaded as a Word file" : "Downloaded as a PDF");
      }
    } catch (e) {
      setMessage("That download didn't work. Try Print → Save as PDF instead.");
    } finally {
      setBusy(null);
    }
  }

  async function copyAtsText() {
    try {
      await navigator.clipboard.writeText(cvText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (e) {
      setMessage("Couldn't copy automatically. Select the text and copy it instead.");
    }
  }

  const openChecker = () => {
    setCheckerOpen(true);
    setTimeout(() => document.getElementById("job-ad")?.focus(), 250);
  };

  return (
    <Box sx={{ display: "grid", gap: { xs: 3, lg: 4 }, gridTemplateColumns: { xs: "minmax(0, 1fr)", lg: "minmax(0, 1fr) minmax(0, 1.05fr)" }, alignItems: "start" }}>
      {/* Left: choose, check, download */}
      <Stack spacing={3} className="no-print">
        <Box>
          <Typography variant="h6" component="h2">
            {missing ? "Almost ready" : "Ready to send"}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Pick a template, check how it reads, then download.
          </Typography>
        </Box>

        {missing && (
          <Alert
            severity="error"
            action={
              <Button color="inherit" size="small" onClick={onEdit}>
                Fix now
              </Button>
            }
          >
            Fix these in the Personal step before downloading:
            <Box component="ul" sx={{ m: 0, mt: 0.5, pl: 2.5 }}>
              {Object.entries(personalErrors).map(([field, text]) => (
                <li key={field}>
                  <strong>{FIELD_LABELS[field] || field}:</strong> {text}
                </li>
              ))}
            </Box>
          </Alert>
        )}

        <Box>
          <Typography variant="subtitle2" component="h3" sx={{ mb: 1 }}>
            Template
          </Typography>
          <TemplatePicker layout={cv.layout} dispatch={dispatch} />
        </Box>

        <Box sx={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 1.5 }}>
          <ScoreTile label="ATS readability" {...readability} />
          <ScoreTile
            label="Job ad match"
            value={match.wanted.length ? `${match.score}%` : "—"}
            tone={match.wanted.length ? (match.score >= 75 ? "success" : match.score >= 50 ? "warning" : "error") : null}
            note={match.wanted.length ? `${match.found.length} of ${match.wanted.length} skills` : "Paste a job ad to check"}
            onClick={openChecker}
          />
        </Box>

        <Box>
          <Stack direction={{ xs: "column", sm: "row" }} spacing={1} useFlexGap flexWrap="wrap">
            <Button
              variant="contained"
              size="large"
              onClick={() => run("pdf", () => downloadTextPdf(cv))}
              disabled={Boolean(busy) || missing}
              startIcon={busy === "pdf" ? <CircularProgress size={18} color="inherit" /> : <FileDownloadOutlinedIcon />}
            >
              {busy === "pdf" ? "Preparing PDF…" : "Download PDF"}
            </Button>
            <Button
              variant="outlined"
              color="inherit"
              size="large"
              onClick={() => run("word", () => downloadWord(cv))}
              disabled={Boolean(busy) || missing}
              startIcon={busy === "word" ? <CircularProgress size={18} color="inherit" /> : <DescriptionOutlinedIcon />}
            >
              {busy === "word" ? "Preparing…" : "Word (.docx)"}
            </Button>
            <Button variant="outlined" color="inherit" size="large" onClick={() => window.print()} disabled={missing} startIcon={<PrintOutlinedIcon />}>
              Print
            </Button>
          </Stack>
          <Button onClick={() => setShowAtsText(true)} startIcon={<ManageSearchOutlinedIcon />} sx={{ mt: 1, ml: -1 }}>
            What an ATS sees
          </Button>
        </Box>

        <KeywordChecker
          cv={cv}
          dispatch={dispatch}
          ad={ad}
          onAdChange={setAd}
          result={match}
          expanded={checkerOpen}
          onExpandedChange={setCheckerOpen}
        />
      </Stack>

      {/* Right: the CV itself, at A4 proportions */}
      <Box className="review-preview" sx={{ position: { lg: "sticky" }, top: { lg: 88 } }}>
        <Box sx={{ bgcolor: "action.hover", borderRadius: 4, p: { xs: 1.5, sm: 2.5 } }}>
          <ScaledCv cv={cv} id="resume-wrapper" decorative={false} />
        </Box>
      </Box>

      <Dialog open={showAtsText} onClose={() => setShowAtsText(false)} maxWidth="md" fullWidth aria-labelledby="ats-title">
        <DialogTitle id="ats-title">What an applicant tracking system reads</DialogTitle>
        <DialogContent dividers>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            ATS software pulls the plain text out of your CV, in this order, and files it into fields like name, email,
            job titles and skills. Check that nothing important is missing or out of place.
          </Typography>
          <Box
            component="pre"
            tabIndex={0}
            aria-label="Plain text of your CV"
            sx={{
              m: 0,
              p: 2,
              maxHeight: "50vh",
              overflow: "auto",
              borderRadius: 2,
              bgcolor: "action.hover",
              fontFamily: "ui-monospace, Consolas, monospace",
              fontSize: 13,
              whiteSpace: "pre-wrap",
            }}
          >
            {showAtsText ? cvText : ""}
          </Box>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
            <strong>Check your real file too:</strong> open the downloaded PDF, press Ctrl+A then Ctrl+C, and paste into
            Notepad. If the text comes out in this order, an ATS can read it.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={copyAtsText}>{copied ? "Copied" : "Copy text"}</Button>
          <Button onClick={() => setShowAtsText(false)} variant="contained">
            Close
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar open={Boolean(message)} autoHideDuration={7000} onClose={() => setMessage("")} message={message} />
    </Box>
  );
}
