import { createTheme } from '@mui/material/styles'

/**
 * MUI theme used by the app shell.
 *
 * Tailwind CSS handles layout / spacing utilities, while MUI owns the
 * component library (inputs, buttons, feedback). Both share the custom
 * properties declared in `src/index.css` so the two systems stay consistent.
 */
export const theme = createTheme({
  cssVariables: true,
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
  },
  components: {
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: { root: { borderRadius: 8 } },
    },
    MuiCard: {
      defaultProps: { elevation: 0 },
      styleOverrides: { root: { border: '1px solid #e6e8f0', borderRadius: 14 } },
    },
    MuiPaper: { styleOverrides: { rounded: { borderRadius: 14 } } },
  },
})
