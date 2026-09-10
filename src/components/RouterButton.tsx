import type { ComponentProps, ComponentType } from 'react'
import { useLinkProps } from '@tanstack/react-router'
import Button from '@mui/material/Button'
import Tab from '@mui/material/Tab'

/**
 * MUI + TanStack Router integration helpers.
 *
 * MUI's `component` overloads clash with TanStack Router's typed `to` /
 * `params` props. Instead of polymorphic composition we resolve the anchor
 * props through the router's `useLinkProps` hook and forward them, so typing
 * stays intact and navigation keeps SPA behaviour.
 */
type RouterLinkInput = {
  to: string
  params?: Record<string, string>
}

type LinkButtonProps = RouterLinkInput &
  Omit<ComponentProps<typeof Button>, 'href' | 'component'>

export function LinkButton({ to, params, ...props }: LinkButtonProps) {
  const linkProps = useLinkProps({ to, params } as never)
  const anchorProps = linkProps as unknown as {
    href: string
    onClick?: (event: React.MouseEvent) => void
  }

  return (
    <Button
      {...props}
      href={anchorProps.href}
      onClick={anchorProps.onClick}
    />
  )
}

type LinkTabProps = RouterLinkInput &
  Omit<ComponentProps<typeof Tab>, 'href' | 'component'>

export function LinkTab({ to, params, ...props }: LinkTabProps) {
  const linkProps = useLinkProps({ to, params } as never)
  const anchorProps = linkProps as unknown as {
    href: string
    onClick?: (event: React.MouseEvent) => void
  }

  // `component="a"` is required to render a proper anchor from a Tab, but the
  // polymorphic overload is too strict for a spread, hence the narrowed cast.
  const AnchorTab = Tab as unknown as ComponentType<
    ComponentProps<typeof Tab> & { component: 'a'; href?: string }
  >

  return (
    <AnchorTab
      component="a"
      {...props}
      href={anchorProps.href}
      onClick={anchorProps.onClick}
    />
  )
}
