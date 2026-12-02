import { createTheme } from "@mui/material/styles";

// The app's look: one indigo accent, warm neutral greys, Inter for the interface,
// and flat surfaces with fine borders instead of heavy shadows.
// (The CV page itself keeps its own styles in css/Review.css.)
const PALETTE = {
  light: {
    primary: { main: "#534AB7", dark: "#3C3489", light: "#7F77DD", contrastText: "#ffffff" },
    success: { main: "#0F6E56", light: "#1D9E75" },
    warning: { main: "#854F0B", light: "#BA7517" },
    background: { default: "#F7F6F2", paper: "#FFFFFF" },
    text: { primary: "#2C2C2A", secondary: "#5F5E5A" },
    divider: "#E3E1D9",
    tint: "#EEEDFE",
    tintText: "#3C3489",
    successTint: "#E1F5EE",
    successText: "#085041",
    warningTint: "#FAEEDA",
    warningText: "#633806",
  },
  dark: {
    primary: { main: "#AFA9EC", dark: "#CECBF6", light: "#7F77DD", contrastText: "#1B1748" },
    success: { main: "#5DCAA5", light: "#9FE1CB" },
    warning: { main: "#EF9F27", light: "#FAC775" },
    background: { default: "#151514", paper: "#1E1E1C" },
    text: { primary: "#F1EFE8", secondary: "#B4B2A9" },
    divider: "#363633",
    tint: "#2A2560",
    tintText: "#CECBF6",
    successTint: "#08362C",
    successText: "#9FE1CB",
    warningTint: "#3A2405",
    warningText: "#FAC775",
  },
};

export function createAppTheme(mode) {
  const p = PALETTE[mode];
  return createTheme({
    palette: {
      mode,
      primary: p.primary,
      success: p.success,
      warning: p.warning,
      background: p.background,
      text: p.text,
      divider: p.divider,
      // Extra colours used by our own components (read via theme.palette.custom).
      custom: {
        tint: p.tint,
        tintText: p.tintText,
        successTint: p.successTint,
        successText: p.successText,
        warningTint: p.warningTint,
        warningText: p.warningText,
      },
    },
    shape: { borderRadius: 10 },
    typography: {
      fontFamily: "Inter, system-ui, -apple-system, 'Segoe UI', sans-serif",
      h1: { fontWeight: 700, letterSpacing: "-0.025em" },
      h2: { fontWeight: 700, letterSpacing: "-0.02em" },
      h5: { fontWeight: 650, letterSpacing: "-0.01em" },
      h6: { fontWeight: 650, letterSpacing: "-0.01em" },
      subtitle1: { fontWeight: 600 },
      subtitle2: { fontWeight: 600 },
      button: { textTransform: "none", fontWeight: 600, letterSpacing: 0 },
    },
    components: {
      MuiTextField: { defaultProps: { fullWidth: true } },
      MuiButton: {
        defaultProps: { disableElevation: true },
        styleOverrides: { root: { borderRadius: 10, paddingInline: 16 } },
      },
      MuiPaper: {
        defaultProps: { elevation: 0 },
        styleOverrides: { outlined: { borderColor: p.divider } },
      },
      MuiOutlinedInput: {
        styleOverrides: {
          root: { backgroundColor: mode === "light" ? "#FFFFFF" : "#191918" },
          notchedOutline: { borderColor: mode === "light" ? "#D3D1C7" : "#444441" },
        },
      },
      MuiChip: { styleOverrides: { root: { fontWeight: 500 } } },
      MuiAppBar: { styleOverrides: { root: { backgroundImage: "none" } } },
      MuiDialog: { styleOverrides: { paper: { backgroundImage: "none" } } },
    },
  });
}
