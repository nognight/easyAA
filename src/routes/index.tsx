import { createFileRoute } from '@tanstack/react-router'
import Box from '@mui/material/Box'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Grid from '@mui/material/Grid'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import GroupAddIcon from '@mui/icons-material/GroupAdd'
import QrCode2Icon from '@mui/icons-material/QrCode2'
import CalculateIcon from '@mui/icons-material/Calculate'
import InsightsIcon from '@mui/icons-material/Insights'
import { PageHeader } from '~/components/PageHeader'
import { LinkButton } from '~/components/RouterButton'

export const Route = createFileRoute('/')({
  component: HomePage,
})

const highlights = [
  {
    icon: <GroupAddIcon color="primary" />,
    title: 'Instant group setup',
    description:
      'Create a group and start tracking expenses right away — no registration required for members.',
  },
  {
    icon: <QrCode2Icon color="primary" />,
    title: 'QR code invitation',
    description:
      'Members join by scanning a QR code and picking a display name, unique within the group.',
  },
  {
    icon: <CalculateIcon color="primary" />,
    title: 'Automatic AA split',
    description:
      'Equal share is calculated for you; net balances show exactly who owes whom.',
  },
  {
    icon: <InsightsIcon color="primary" />,
    title: 'Optimized settlement',
    description:
      'A greedy matcher turns messy balances into the fewest possible transfers.',
  },
]

function HomePage() {
  return (
    <>
      <PageHeader
        title="Group expense sharing, minus the spreadsheet"
        subtitle="Create a group, share the QR code, and let EasyAA handle the AA math."
        action={
          <Stack direction="row" spacing={1} rowGap={1} flexWrap="wrap">
            <LinkButton
              to="/group/create"
              variant="contained"
            >
              Create group
            </LinkButton>
            <LinkButton
              to="/join/$code"
              params={{ code: 'ABC123' }}
              variant="outlined"
            >
              Join demo group
            </LinkButton>
          </Stack>
        }
      />

      <Grid container spacing={{ xs: 1.5, sm: 2 }}>
        {highlights.map((item) => (
          <Grid key={item.title} size={{ xs: 12, sm: 6 }}>
            <Card className="h-full">
              <CardContent>
                <Stack direction="row" spacing={1.5} alignItems="center">
                  {item.icon}
                  <Typography variant="h6" sx={{ fontSize: 'clamp(1rem, 0.95rem + 0.6vw, 1.25rem)' }}>
                    {item.title}
                  </Typography>
                </Stack>
                <Typography
                  variant="body2"
                  color="text.secondary"
                  className="mt-2"
                >
                  {item.description}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      <Box className="mt-8 flex flex-wrap gap-2">
        <LinkButton to="/login" variant="text">
          Login
        </LinkButton>
        <LinkButton to="/group/grp_1" variant="text">
          Open demo dashboard
        </LinkButton>
        <LinkButton
          to="/group/grp_1/stats"
          variant="text"
        >
          View charts
        </LinkButton>
        <LinkButton
          to="/group/grp_1/bills"
          variant="text"
        >
          Add an expense
        </LinkButton>
      </Box>
    </>
  )
}
