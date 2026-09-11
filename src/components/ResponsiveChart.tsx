import Box from '@mui/material/Box'
import type { ReactNode } from 'react'
import { useRef } from 'react'
import { useResizeObserver } from '~/hooks/useResizeObserver'

interface ResponsiveChartProps {
  /**
   * Minimum width the chart needs to stay readable. On narrower phones the
   * wrapper scrolls horizontally instead of squashing the axes.
   */
  minWidth?: number
  height: number
  children: (width: number) => ReactNode
}

/**
 * Measures the available width and renders a chart sized to it.
 *
 * MUI X charts render to SVG and do not follow CSS width on their own, so the
 * measured pixel width is passed down explicitly. The outer Box keeps the chart
 * usable on 320px screens by allowing a horizontal scroll.
 */
export function ResponsiveChart({
  minWidth = 240,
  height,
  children,
}: ResponsiveChartProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const width = useResizeObserver(containerRef)

  const chartWidth = Math.max(minWidth, Math.floor(width || 0))

  return (
    <Box ref={containerRef} sx={{ maxWidth: '100%', overflowX: 'auto' }}>
      <Box sx={{ width: { xs: chartWidth, sm: '100%' }, minWidth: chartWidth }}>
        {width > 0 ? children(chartWidth) : <Box sx={{ height }} />}
      </Box>
    </Box>
  )
}
