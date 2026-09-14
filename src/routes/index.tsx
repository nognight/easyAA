import CalculateIcon from '@mui/icons-material/Calculate'
import GroupAddIcon from '@mui/icons-material/GroupAdd'
import InsightsIcon from '@mui/icons-material/Insights'
import QrCode2Icon from '@mui/icons-material/QrCode2'
import Box from '@mui/material/Box'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Grid from '@mui/material/Grid'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { createFileRoute } from '@tanstack/react-router'
import type { ReactNode } from 'react'
import { Logo } from '~/components/Logo'
import { PageHeader } from '~/components/PageHeader'
import { LinkButton } from '~/components/RouterButton'
import { useTranslation } from '~/i18n/useTranslation'

export const Route = createFileRoute('/')({
  component: HomePage,
})

/** Feature highlights; the copy itself lives in the locale files. */
const highlights = [
  { key: 'setup', icon: <GroupAddIcon color="primary" /> },
  { key: 'invite', icon: <QrCode2Icon color="primary" /> },
  { key: 'split', icon: <CalculateIcon color="primary" /> },
  { key: 'settlement', icon: <InsightsIcon color="primary" /> },
] as const satisfies readonly { key: string; icon: ReactNode }[]

function HomePage() {
  const { t } = useTranslation()

  return (
    <>
      <PageHeader
        icon={<Logo size={44} title="" />}
        title={t('home.title')}
        subtitle={t('home.subtitle')}
        action={
          <Stack direction="row" spacing={1} rowGap={1} flexWrap="wrap">
            <LinkButton to="/group/create" variant="contained">
              {t('home.createGroup')}
            </LinkButton>
            <LinkButton
              to="/join/$code"
              params={{ code: 'ABC123' }}
              variant="outlined"
            >
              {t('home.joinDemo')}
            </LinkButton>
          </Stack>
        }
      />

      <Grid container spacing={{ xs: 1.5, sm: 2 }}>
        {highlights.map((item) => (
          <Grid key={item.key} size={{ xs: 12, sm: 6 }}>
            <Card className="h-full">
              <CardContent>
                <Stack direction="row" spacing={1.5} alignItems="center">
                  {item.icon}
                  <Typography
                    variant="h6"
                    sx={{ fontSize: 'clamp(1rem, 0.95rem + 0.6vw, 1.25rem)' }}
                  >
                    {t(`home.highlights.${item.key}.title`)}
                  </Typography>
                </Stack>
                <Typography
                  variant="body2"
                  color="text.secondary"
                  className="mt-2"
                >
                  {t(`home.highlights.${item.key}.description`)}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      <Box className="mt-8 flex flex-wrap gap-2">
        <LinkButton to="/login" variant="text">
          {t('home.login')}
        </LinkButton>
        <LinkButton to="/group/grp_1" variant="text">
          {t('home.openDemo')}
        </LinkButton>
        <LinkButton to="/group/grp_1/stats" variant="text">
          {t('home.viewCharts')}
        </LinkButton>
        <LinkButton to="/group/grp_1/bills" variant="text">
          {t('home.addExpense')}
        </LinkButton>
      </Box>
    </>
  )
}
