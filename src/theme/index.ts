import { createTheme } from '@mui/material/styles'

/**
 * MUI theme used by the app shell.
 *
 * Tailwind CSS handles layout / spacing utilities, while MUI owns the
 * component library (inputs, buttons, feedback). Both share the custom
 * properties declared in `src/index.css` so the two systems stay consistent.
 *
 * Theming notes:
 * - `colorSchemes` declares the light and dark palettes. MUI exposes them as
 *   CSS custom properties (`--mui-palette-*`) scoped to the
 *   `data-mui-color-scheme` attribute, so Tailwind utilities referencing those
 *   variables follow the active scheme as well.
 * - the default mode is `system`: the browser / OS `prefers-color-scheme`
 *   setting decides which scheme is applied, and a manual override from
 *   `ThemeModeToggle` is persisted by MUI in `localStorage` (`mui-mode`).
 * - `data-mui-color-scheme` is set by a tiny inline script in `index.html`
 *   before the bundle loads, which avoids a flash of the wrong scheme.
 *
 * Responsive notes:
 * - breakpoints mirror Tailwind's defaults (`md` = 768px) plus an `xs` step for
 *   320px-wide phones, so `sx={{ display: { xs: 'none', md: 'flex' } }}` and
 *   `hidden md:flex` always agree.
 * - charts, tables and long text get explicit overflow/scroll defaults below.
 */

/** Attribute MUI toggles to switch the active colour scheme. */
export const COLOR_SCHEME_ATTRIBUTE = 'data-mui-color-scheme'

export const theme = createTheme({
  cssVariables: { colorSchemeSelector: `[${COLOR_SCHEME_ATTRIBUTE}="%s"]` },
  colorSchemes: {
    light: {
      palette: {
        mode: 'light',
        // Brand greens, tone 500 of the seed below pinned to the spec colour
        // (`primary` #4caf50, material-green 500). `dark` is the 700 tone so
        // white button labels keep >= 5.8:1 contrast, and `light` is the 100
        // tone used as a tinted surface.
        primary: { main: '#4caf50', light: '#ceedd9', dark: '#1b7439' },
        // Brand yellow (spec `secondary` #ffea00, yellow 500). Its 500 tone is
        // too bright for text or to sit on a light surface, so every use that
        // needs contrast (buttons, chips, chart series) takes `dark` (the 700
        // tone) instead.
        secondary: { main: '#ffea00', light: '#fffbcc', dark: '#ad9f00' },
        background: { default: '#f6f7fb', paper: '#ffffff' },
        divider: '#e6e8f0',
      },
    },
    dark: {
      palette: {
        mode: 'dark',
        // Brand colours lifted for contrast on dark surfaces; `light` / `dark`
        // are reshuffled into contrasted pairs because they are used as
        // chip-like avatar foreground / background combinations: `light` stays
        // a mid tone, `dark` becomes the pale foreground (same convention as
        // the previous palette, where `dark` held the brightest value).
        // `main` keeps the brand hue but is lightened enough to clear 4.5:1 on
        // both dark surfaces.
        primary: { main: '#51cd7a', light: '#19602f', dark: '#b9e8c6' },
        // Yellow 500 already clears 15:1 on the dark background.
        secondary: { main: '#ffea00', light: '#3f3a00', dark: '#fff3a3' },
        background: { default: '#0b0f16', paper: '#151c27' },
        divider: 'rgba(148, 163, 184, 0.24)',
      },
    },
  },
  breakpoints: {
    values: { xs: 0, sm: 640, md: 768, lg: 1024, xl: 1280 },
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
        // `vars` keeps the hairline border in sync with the active colour scheme.
        root: ({ theme: t }) => ({
          border: `1px solid ${t.vars.palette.divider}`,
          borderRadius: 14,
          overflow: 'hidden',
        }),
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
