import type { ReactNode } from 'react'
import Box from '@mui/material/Box'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'

interface StatCardProps {
  label: string
  value: string
  hint?: string
  icon?: ReactNode
}

export function StatCard({ label, value, hint, icon }: StatCardProps) {
  return (
    <Card className="h-full">
      <CardContent className="flex h-full flex-col">
        <Stack
          direction="row"
          alignItems="flex-start"
          justifyContent="space-between"
          spacing={1}
        >
          <Typography
            variant="caption"
            color="text.secondary"
            fontWeight={600}
            sx={{ minWidth: 0 }}
          >
            {label.toUpperCase()}
          </Typography>
          {icon ? <Box sx={{ flexShrink: 0 }}>{icon}</Box> : null}
        </Stack>
        {/* Long currency values shrink instead of overflowing on 320px screens. */}
        <Typography
          variant="h2"
          className="mt-2"
          sx={{ fontSize: 'clamp(1.25rem, 1rem + 1.6vw, 1.6rem)' }}
        >
          {value}
        </Typography>
        {hint ? (
          <Typography variant="caption" color="text.secondary">
            {hint}
          </Typography>
        ) : null}
      </CardContent>
    </Card>
  )
}
