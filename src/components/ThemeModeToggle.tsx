import { useColorScheme } from '@mui/material/styles'
import IconButton from '@mui/material/IconButton'
import Tooltip from '@mui/material/Tooltip'
import BrightnessAutoIcon from '@mui/icons-material/BrightnessAuto'
import DarkModeIcon from '@mui/icons-material/DarkMode'
import LightModeIcon from '@mui/icons-material/LightMode'

/** `system` follows the browser / OS setting; the others are explicit overrides. */
const modes = ['system', 'light', 'dark'] as const
type Mode = (typeof modes)[number]

const labels: Record<Mode, string> = {
  system: 'Theme: follow system',
  light: 'Theme: light',
  dark: 'Theme: dark',
}

const icons: Record<Mode, typeof BrightnessAutoIcon> = {
  system: BrightnessAutoIcon,
  light: LightModeIcon,
  dark: DarkModeIcon,
}

/**
 * Cycles the colour scheme between system / light / dark.
 *
 * The selection is persisted by MUI in `localStorage` (`mui-mode`) and applied
 * through the `data-mui-color-scheme` attribute that the theme CSS variables
 * are scoped to, so Tailwind utilities referencing `--mui-palette-*` follow
 * along. `mode` is `undefined` during the very first paint, which we treat as
 * `system` — matching both the inline script in `index.html` and the
 * `defaultMode` passed to `ThemeProvider`.
 */
export function ThemeModeToggle() {
  const { mode, setMode } = useColorScheme()

  const current: Mode = modes.includes(mode as Mode) ? (mode as Mode) : 'system'
  const next = modes[(modes.indexOf(current) + 1) % modes.length]
  const Icon = icons[current]

  return (
    <Tooltip title={labels[current]}>
      <IconButton
        size="small"
        aria-label={`${labels[current]} — switch to ${next}`}
        onClick={() => setMode(next)}
      >
        <Icon fontSize="small" />
      </IconButton>
    </Tooltip>
  )
}
