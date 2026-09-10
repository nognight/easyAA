import { createTheme } from '@mui/material/styles'

/**
 * MUI theme used by the app shell.
 *
 * Tailwind CSS handles layout / spacing utilities, while MUI owns the
 * component library (inputs, buttons, feedback). Both share the custom
 * properties declared in `src/index.css` so the two systems stay consistent.
 *
 * Responsive notes:
 * - breakpoints mirror Tailwind's defaults (`md` = 768px) plus an `xs` step for
 *   320px-wide phones, so `sx={{ display: { xs: 'none', md: 'flex' } }}` and
 *   `hidden md:flex` always agree.
 * - charts, tables and long text get explicit overflow/scroll defaults below.
 */
export const theme = createTheme({
  cssVariables: true,
  breakpoints: {
    values: { xs: 0, sm: 640, md: 768, lg: 1024, xl: 1280 },
  },
  palette: {
    mode: 'light',
    primary: { main: '#4f7cff', dark: '#2f4fb4', light: '#d9e5ff' },
    secondary: { main: '#12b981' },
    background: { default: '#f6f7fb', paper: '#ffffff' },
  },
  shape: { borderRadius: 10 },
  typography: {
    fontFamily:
      "'Inter', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif",
    h1: { fontSize: '2.25rem', fontWeight: 700, letterSpacing: '-0.02em' },
    h2: { fontSize: '1.5rem', fontWeight: 700, letterSpacing: '-0.01em' },
    button: { textTransform: 'none', fontWeight: 600 },
    // Fluid type prevents oversized headings on narrow phones.
    h3: { fontSize: 'clamp(1.05rem, 0.95rem + 1vw, 1.25rem)' },
    h4: { fontSize: 'clamp(1.6rem, 1.2rem + 2.5vw, 2.25rem)', fontWeight: 700 },
  },
  components: {
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: { root: { borderRadius: 8, minHeight: 40 } },
    },
    MuiCard: {
      defaultProps: { elevation: 0 },
      styleOverrides: {
        root: { border: '1px solid #e6e8f0', borderRadius: 14, overflow: 'hidden' },
      },
    },
    MuiPaper: { styleOverrides: { rounded: { borderRadius: 14 } } },
    MuiCardContent: {
      styleOverrides: {
        root: ({ theme: t }) => ({
          padding: t.spacing(2),
          [t.breakpoints.up('sm')]: { padding: t.spacing(2.5) },
          '&:last-child': {
            paddingBottom: t.spacing(2),
            [t.breakpoints.up('sm')]: { paddingBottom: t.spacing(2.5) },
          },
        }),
      },
    },
    MuiToolbar: {
      styleOverrides: {
        root: ({ theme: t }) => ({
          minHeight: 56,
          paddingInline: t.spacing(1.5),
          [t.breakpoints.up('sm')]: { paddingInline: t.spacing(3) },
        }),
      },
    },
    MuiTableContainer: { defaultProps: { sx: { overflowX: 'auto' } } },
    // Values such as "$1,170.00" must not wrap mid-number, but labels should
    // shrink gracefully on a 320px screen; the container scrolls when needed.
    MuiTableCell: {
      defaultProps: { padding: 'normal' },
      styleOverrides: {
        root: ({ theme: t }) => ({
          padding: t.spacing(1),
          whiteSpace: 'nowrap',
          '&:first-of-type': { whiteSpace: 'normal' },
          [t.breakpoints.up('sm')]: {
            padding: t.spacing(1.5),
            '&:first-of-type': { whiteSpace: 'nowrap' },
          },
        }),
      },
    },
    MuiListItemText: {
      styleOverrides: { primary: { overflowWrap: 'anywhere' } },
    },
  },
})
