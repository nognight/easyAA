import type { RefObject } from 'react'
import { useEffect, useState } from 'react'

/**
 * Reports the content-box width of an element and keeps it in sync with
 * viewport changes (window resize, orientation change, devtools emulation).
 *
 * Returns `0` until the first measurement so callers can render a placeholder
 * instead of a zero-width chart.
 */
export function useResizeObserver<T extends HTMLElement>(
  ref: RefObject<T | null>,
): number {
  const [width, setWidth] = useState(0)

  useEffect(() => {
    const element = ref.current
    if (!element) return

    const update = () => setWidth(element.clientWidth)
    update()

    if (typeof ResizeObserver === 'undefined') return

    const observer = new ResizeObserver(update)
    observer.observe(element)
    return () => observer.disconnect()
  }, [ref])

  return width
}
