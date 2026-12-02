import { useEffect, useMemo, useReducer, useState } from "react";
import { ThemeProvider } from "@mui/material/styles";
import CssBaseline from "@mui/material/CssBaseline";
import useMediaQuery from "@mui/material/useMediaQuery";
import AppBar from "@mui/material/AppBar";
import Toolbar from "@mui/material/Toolbar";
import Typography from "@mui/material/Typography";
import Button from "@mui/material/Button";
import ButtonBase from "@mui/material/ButtonBase";
import Box from "@mui/material/Box";
import Link from "@mui/material/Link";
import {
  DescriptionOutlined as DescriptionOutlinedIcon,
  CloudDoneOutlined as CloudDoneOutlinedIcon,
  WarningAmber as WarningAmberIcon,
} from "@mui/icons-material";

import Home from "./components/Home";
import CreateCv from "./components/CreateCv";
import reducer, { emptyCv, hasContent, loadDraft, saveDraft } from "./Reducer";
import sampleCv from "./sampleData";
import { createAppTheme } from "./theme";
import "./css/App.css";

export default function App() {
  const prefersDark = useMediaQuery("(prefers-color-scheme: dark)");
  const theme = useMemo(() => createAppTheme(prefersDark ? "dark" : "light"), [prefersDark]);

  // The whole CV lives here (one source of truth) and is saved as a draft.
  const [cv, dispatch] = useReducer(reducer, undefined, loadDraft);
  const [view, setView] = useState("home");
  const [saveFailed, setSaveFailed] = useState(false);

  useEffect(() => {
    setSaveFailed(!saveDraft(cv));
  }, [cv]);

  const startBlank = () => {
    dispatch({ type: "reset", data: emptyCv });
    setView("builder");
  };
  const startSample = () => {
    dispatch({ type: "reset", data: sampleCv });
    setView("builder");
  };

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <AppBar
        position="sticky"
        color="inherit"
        elevation={0}
        className="no-print"
        sx={{ borderBottom: 1, borderColor: "divider", bgcolor: "background.paper" }}
      >
        <Toolbar sx={{ gap: 1.5, maxWidth: 1480, width: "100%", mx: "auto", px: { xs: 2, sm: 3 } }}>
          <ButtonBase
            onClick={() => setView("home")}
            aria-label="CV Creator home"
            sx={{ gap: 1.25, borderRadius: 2, px: 0.5, py: 0.5, mx: -0.5 }}
          >
            <Box
              aria-hidden="true"
              sx={{ width: 30, height: 30, borderRadius: 2, display: "grid", placeItems: "center", bgcolor: "primary.main", color: "primary.contrastText" }}
            >
              <DescriptionOutlinedIcon sx={{ fontSize: 18 }} />
            </Box>
            <Typography sx={{ fontWeight: 700, fontSize: 17, letterSpacing: "-0.01em" }}>CV Creator</Typography>
          </ButtonBase>
          <Box sx={{ flex: 1 }} />
          {view === "builder" && (
            <Typography
              variant="body2"
              role="status"
              sx={{ display: "flex", alignItems: "center", gap: 0.75, color: saveFailed ? "warning.main" : "text.secondary" }}
            >
              {saveFailed ? <WarningAmberIcon fontSize="small" /> : <CloudDoneOutlinedIcon fontSize="small" />}
              <Box component="span" sx={{ display: { xs: saveFailed ? "inline" : "none", sm: "inline" } }}>
                {saveFailed ? "Not saved: your browser blocked storage" : "Saved in this browser"}
              </Box>
            </Typography>
          )}
          {view === "home" && hasContent(cv) && (
            <Button variant="outlined" onClick={() => setView("builder")}>
              Continue your CV
            </Button>
          )}
        </Toolbar>
      </AppBar>

      <Box component="main" sx={{ minHeight: "calc(100vh - 64px - 56px)" }}>
        {view === "home" ? (
          <Home hasDraft={hasContent(cv)} onContinue={() => setView("builder")} onStartBlank={startBlank} onStartSample={startSample} />
        ) : (
          <CreateCv cv={cv} dispatch={dispatch} onStartOver={startBlank} />
        )}
      </Box>

      {view === "home" && (
        <Box component="footer" className="no-print" sx={{ py: 3, textAlign: "center", borderTop: 1, borderColor: "divider" }}>
          <Typography variant="body2" color="text.secondary">
            Made by{" "}
            <Link color="inherit" href="https://github.com/anishshrestha007" target="_blank" rel="noopener">
              Anish Shrestha
            </Link>{" "}
            · Your CV stays in this browser and is never uploaded.
          </Typography>
        </Box>
      )}
    </ThemeProvider>
  );
}
