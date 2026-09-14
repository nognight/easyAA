import { useTheme } from '@mui/material/styles'

interface LogoProps {
  /** Rendered size in px; the mark is square, so it sets both axes. */
  size?: number
  /**
   * Accessible name. Defaults to the app name; pass `''` when a visible text
   * label already names the mark, so screen readers do not hear it twice.
   */
  title?: string
}

/**
 * The EasyAA brand mark: a coin split into two equal halves along a perforated
 * tear line — an even AA share, drawn with a receipt's tear-off edge.
 *
 * Colours come from the active MUI palette (`primary` / `secondary`), so the
 * mark follows the light / dark colour scheme instead of hard-coding the brand
 * hexes. MUI exposes them as CSS custom properties (`theme.vars.palette.*`)
 * because the theme runs with `cssVariables: true` — that is what makes the
 * icon re-colour on a scheme switch without a re-render. `public/favicon.svg`
 * carries the same artwork for browser tabs, where those variables do not
 * exist; keep the two in sync when the mark changes.
 */
export function Logo({ size = 32, title = 'EasyAA' }: LogoProps) {
  const theme = useTheme()
  // `vars` is typed as optional, but `cssVariables: true` on the theme above
  // always defines it at runtime.
  const palette = theme.vars?.palette
  const brand = palette?.primary.main ?? '#4caf50'
  const accent = palette?.secondary.main ?? '#ffea00'
  const ink = palette?.primary.contrastText ?? '#ffffff'
  const labelled = title.length > 0

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      role={labelled ? 'img' : 'none'}
      aria-label={labelled ? title : undefined}
      aria-hidden={labelled ? undefined : true}
      focusable="false"
      style={{ display: 'block', flexShrink: 0 }}
    >
      {labelled ? <title>{title}</title> : null}
      <rect width="64" height="64" rx="15" fill={brand} />
      <path d="M32 12a20 20 0 0 0 0 40z" fill={ink} />
      <path d="M32 12a20 20 0 0 1 0 40z" fill={accent} />
      <path
        d="M32 12v40"
        stroke={brand}
        strokeWidth="3"
        strokeLinecap="round"
        strokeDasharray="2 5"
      />
    </svg>
  )
}
