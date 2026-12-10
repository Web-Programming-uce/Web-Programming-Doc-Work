import { createTheme } from "@mui/material/styles";
import type {} from "@mui/material/themeCssVarsAugmentation";

const palette = {
  primary: {
    main: "var(--sc-color-primary)",
    dark: "var(--sc-color-primary-hover)",
    contrastText: "var(--sc-color-on-primary)",
  },
  secondary: { main: "var(--sc-brand-secondary)" },
  background: { default: "var(--sc-color-background)", paper: "var(--sc-color-surface)" },
  text: { primary: "var(--sc-color-text)", secondary: "var(--sc-color-text-muted)" },
  error: { main: "var(--sc-color-danger-text)", contrastText: "var(--sc-color-on-danger)" },
  success: { main: "var(--sc-color-success-text)" },
  warning: { main: "var(--sc-color-accent-text)" },
  divider: "var(--sc-color-divider)",
};
const focus = { outline: "var(--sc-focus-width) solid var(--sc-color-focus)", outlineOffset: "var(--sc-focus-offset)" };

export const muiTheme = createTheme({
  cssVariables: {
    nativeColor: true,
    cssVarPrefix: "lab-mui",
    colorSchemeSelector: '[data-lab-mui="%s"]',
    disableCssColorScheme: true,
  },
  colorSchemes: { light: { palette }, dark: { palette } },
  typography: { fontFamily: "var(--sc-font-sans)", button: { textTransform: "none", fontWeight: 600 } },
  spacing: (factor: number) => `calc(var(--sc-space-sm) * ${factor})`,
  shape: { borderRadius: 10 },
  components: {
    MuiButtonBase: { defaultProps: { disableRipple: true } },
    MuiButton: {
      styleOverrides: {
        root: {
          minHeight: "max(44px, var(--sc-min-target-size))",
          borderRadius: "var(--sc-radius-md)",
          "&.Mui-focusVisible": focus,
          "&.Mui-disabled": { color: "var(--sc-color-on-disabled)", backgroundColor: "var(--sc-color-disabled)" },
          "&.MuiButton-contained.MuiButton-colorPrimary:hover": { backgroundColor: "var(--sc-color-primary-hover)" },
          "&.MuiButton-contained.MuiButton-colorPrimary:active": { backgroundColor: "var(--sc-color-primary-active)" },
          "&.MuiButton-outlined.MuiButton-colorPrimary": { borderColor: "var(--sc-color-control-border)" },
        },
      },
    },
    MuiTextField: {
      defaultProps: { variant: "outlined", size: "small", fullWidth: true },
      styleOverrides: { root: { "& .MuiFormHelperText-root": { marginInline: 0 } } },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          minHeight: "max(44px, var(--sc-min-target-size))",
          borderRadius: "var(--sc-radius-md)",
          "& .MuiOutlinedInput-notchedOutline": { borderColor: "var(--sc-color-control-border)" },
          "&.Mui-focused": focus,
        },
      },
    },
    MuiCheckbox: { styleOverrides: { root: { "&.Mui-focusVisible": focus } } },
    MuiDialog: {
      defaultProps: { transitionDuration: 0 },
      styleOverrides: {
        paper: {
          borderRadius: "var(--sc-radius-lg)",
          margin: "var(--sc-space-md)",
          backgroundImage: "none",
          border: "var(--sc-border-width) solid var(--sc-color-control-border)",
        },
      },
    },
  },
});
