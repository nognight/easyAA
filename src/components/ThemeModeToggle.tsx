import BrightnessAutoIcon from '@mui/icons-material/BrightnessAuto'
import DarkModeIcon from '@mui/icons-material/DarkMode'
import LightModeIcon from '@mui/icons-material/LightMode'
import IconButton from '@mui/material/IconButton'
import { useColorScheme } from '@mui/material/styles'
import Tooltip from '@mui/material/Tooltip'
import { useTranslation } from '~/i18n/useTranslation'

/** `system` follows the browser / OS setting; the others are explicit overrides. */
const modes = ['system', 'light', 'dark'] as const
type Mode = (typeof modes)[number]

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
  const { t } = useTranslation()

  const current: Mode = modes.includes(mode as Mode) ? (mode as Mode) : 'system'
  const next = modes[(modes.indexOf(current) + 1) % modes.length]
  const Icon = icons[current]

  const label = t(`theme.${current}`)

  return (
    <Tooltip title={label}>
      <IconButton
        size="small"
        aria-label={`${label} — ${t('theme.switchTo', { mode: t(`theme.names.${next}`) })}`}
        onClick={() => setMode(next)}
      >
        <Icon fontSize="small" />
      </IconButton>
    </Tooltip>
  )
}
