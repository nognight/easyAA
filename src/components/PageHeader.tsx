import Box from '@mui/material/Box'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import type { ReactNode } from 'react'

interface PageHeaderProps {
  title: string
  subtitle?: string
  action?: ReactNode
  /** Optional media (e.g. the brand `Logo`) shown before the title. */
  icon?: ReactNode
}

export function PageHeader({ title, subtitle, action, icon }: PageHeaderProps) {
  return (
    <Stack
      direction={{ xs: 'column', sm: 'row' }}
      spacing={{ xs: 1.5, sm: 2 }}
      className="mb-4 sm:mb-5"
      alignItems={{ xs: 'stretch', sm: 'center' }}
      justifyContent="space-between"
    >
      <Stack
        direction="row"
        spacing={1.5}
        alignItems="center"
        className="min-w-0"
      >
        {icon ? <Box sx={{ flexShrink: 0 }}>{icon}</Box> : null}
        <Box className="min-w-0">
          <Typography
            variant="h1"
            sx={{
              fontSize: 'clamp(1.35rem, 1rem + 2.4vw, 1.75rem)',
              fontWeight: 700,
            }}
          >
            {title}
          </Typography>
          {subtitle ? (
            <Typography variant="body2" color="text.secondary" className="mt-1">
              {subtitle}
            </Typography>
          ) : null}
        </Box>
      </Stack>
      {action ? (
        // Stretch actions on phones so full-width buttons stay thumb friendly,
        // shrink to content from `sm` upwards.
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            '& > *': { maxWidth: '100%' },
          }}
        >
          {action}
        </Box>
      ) : null}
    </Stack>
  )
}
