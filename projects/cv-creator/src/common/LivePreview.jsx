import { useLayoutEffect, useRef, useState } from "react";
import Box from "@mui/material/Box";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import Button from "@mui/material/Button";
import { VisibilityOffOutlined as VisibilityOffOutlinedIcon, OpenInFull as OpenInFullIcon } from "@mui/icons-material";

import CvDocument from "./CvDocument";

const A4_WIDTH_PX = 794; // A4 width at 96 dpi; the CV is always drawn at this size

// Draws the CV at real A4 width, then shrinks it to fit the space available,
// so the preview shows the actual page layout rather than a squashed one.
//
// decorative: true for the live preview (a picture of the form you're filling
// in, hidden from screen readers); false on the Review step, where the CV is
// the main content and must be readable, printable and exportable.
export function ScaledCv({ cv, id, highlightId, decorative = true }) {
  const frame = useRef(null);
  const page = useRef(null);
  const [scale, setScale] = useState(0.5);
  const [height, setHeight] = useState(0);

  useLayoutEffect(() => {
    function measure() {
      if (!frame.current || !page.current) return;
      // Round so sub-pixel changes don't trigger another render and resize.
      const next = Math.round(Math.min(1, frame.current.clientWidth / A4_WIDTH_PX) * 1000) / 1000;
      setScale(next);
      setHeight(Math.ceil(page.current.offsetHeight * next));
    }
    measure();
    if (typeof ResizeObserver === "undefined") return undefined; // e.g. in tests
    const observer = new ResizeObserver(measure);
    observer.observe(frame.current);
    observer.observe(page.current); // the CV grows as you add content
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={frame} className="cv-preview-frame" style={{ height }}>
      <div
        ref={page}
        className={`cv-preview-page${decorative ? "" : " cv-preview-page--live"}`}
        style={{ width: A4_WIDTH_PX, transform: `scale(${scale})` }}
        aria-hidden={decorative ? "true" : undefined}
        inert={decorative ? "" : undefined}
      >
        <CvDocument cv={cv} id={id} className="cv--a4" label={decorative ? "Live preview" : "Your CV"} highlightId={highlightId} />
      </div>
    </div>
  );
}

// The panel shown beside the form on wide screens.
export default function LivePreview({ cv, highlightId, onHide, onOpenReview }) {
  return (
    <Paper
      variant="outlined"
      component="aside"
      aria-label="Live preview"
      className="no-print"
      sx={{
        position: "sticky",
        top: 88,
        maxHeight: "calc(100vh - 104px)",
        overflowY: "auto",
        // Always reserve room for the scrollbar. Otherwise the scrollbar appearing
        // narrows the preview, which shrinks the CV, which removes the scrollbar,
        // which widens the preview again... and it flickers between two sizes.
        scrollbarGutter: "stable",
        borderRadius: 4,
        bgcolor: "background.default",
      }}
    >
      <Stack
        direction="row"
        alignItems="center"
        justifyContent="space-between"
        sx={{ px: 2, py: 1.25, borderBottom: 1, borderColor: "divider", bgcolor: "background.paper" }}
      >
        <Box>
          <Typography variant="subtitle2" component="h2">
            Live preview
          </Typography>
          <Typography variant="caption" color="text.secondary">
            {highlightId ? "The entry you're editing is highlighted" : "Updates as you type"}
          </Typography>
        </Box>
        <Stack direction="row" spacing={0.5}>
          <Button size="small" onClick={onOpenReview} startIcon={<OpenInFullIcon />}>
            Full view
          </Button>
          <Button size="small" color="inherit" onClick={onHide} startIcon={<VisibilityOffOutlinedIcon />}>
            Hide
          </Button>
        </Stack>
      </Stack>
      <Box sx={{ p: 2.5 }}>
        <ScaledCv cv={cv} highlightId={highlightId} />
      </Box>
    </Paper>
  );
}
