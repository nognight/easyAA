import { useEffect, useState } from 'react'

/**
 * Subscribe to a CSS media query.
 *
 * Uses `window.matchMedia` (which is derived from the browser/emulator width)
 * rather than a hard-coded breakpoint, so the same value drives both Tailwind
 * and MUI depending on which one renders a given element.
 *
 * Defaults to `false` during SSR / the very first paint.
 */
export function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(() =>
    typeof window === 'undefined' ? false : window.matchMedia(query).matches,
  )

  useEffect(() => {
    const mediaQueryList = window.matchMedia(query)
    const handleChange = (event: MediaQueryListEvent) =>
      setMatches(event.matches)

    setMatches(mediaQueryList.matches)
    mediaQueryList.addEventListener('change', handleChange)
    return () => mediaQueryList.removeEventListener('change', handleChange)
  }, [query])

  return matches
}

/** True from the `md` Tailwind/MUI breakpoint (768px) upwards. */
export function useIsDesktop(): boolean {
  return useMediaQuery('(min-width: 768px)')
}
