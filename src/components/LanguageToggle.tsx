import LanguageIcon from '@mui/icons-material/Language'
import Button from '@mui/material/Button'
import Menu from '@mui/material/Menu'
import MenuItem from '@mui/material/MenuItem'
import Tooltip from '@mui/material/Tooltip'
import { useState } from 'react'
import { LANGUAGES, type Language } from '~/i18n/types'
import { useTranslation } from '~/i18n/useTranslation'

/**
 * Language switcher for the app bar.
 *
 * The button is labelled with the active language code (`EN` / `中文` / `日本語`)
 * rather than only an icon, so switching is discoverable and the control still
 * has a name for the accessibility tree once the UI is translated.
 *
 * The choice is written to `localStorage` (`i18nextLng`) by i18next's detector
 * and picked up again by the bootstrap script in `index.html` on the next load,
 * so `<html lang>` matches the active language before React mounts.
 */
export function LanguageToggle() {
  const { t, i18n } = useTranslation()
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null)

  const current = (LANGUAGES as readonly string[]).includes(
    i18n.resolvedLanguage ?? '',
  )
    ? (i18n.resolvedLanguage as Language)
    : 'en'

  const close = () => setAnchorEl(null)

  return (
    <>
      <Tooltip title={t('common.language')}>
        <Button
          size="small"
          color="inherit"
          startIcon={<LanguageIcon fontSize="small" />}
          aria-haspopup="menu"
          aria-expanded={anchorEl !== null}
          onClick={(event) => setAnchorEl(event.currentTarget)}
          sx={{ minWidth: 0, px: { xs: 1, sm: 1.25 } }}
        >
          {LANGUAGE_CODES[current]}
        </Button>
      </Tooltip>

      <Menu
        anchorEl={anchorEl}
        open={anchorEl !== null}
        onClose={close}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        {LANGUAGES.map((code) => (
          <MenuItem
            key={code}
            selected={code === current}
            onClick={() => {
              void i18n.changeLanguage(code)
              close()
            }}
          >
            {t(`languages.${code}`)}
          </MenuItem>
        ))}
      </Menu>
    </>
  )
}

/** Short code shown on the toolbar button. */
const LANGUAGE_CODES: Record<Language, string> = {
  en: 'EN',
  zh: '中文',
  ja: '日本語',
}
