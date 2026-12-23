"use client"

import { useState, type ComponentProps, type PointerEvent } from "react"
import Link from "next/link"

type IntentLinkProps = Omit<ComponentProps<typeof Link>, "prefetch">

// A next/link that prefetches only once a mouse points at it. Touch is left out because it also
// fires while scrolling.
export const IntentLink = ({ onPointerEnter, ...props }: IntentLinkProps) => {
  const [hasIntent, setHasIntent] = useState(false)

  const handlePointerEnter = (event: PointerEvent<HTMLAnchorElement>) => {
    onPointerEnter?.(event)
    if (event.pointerType === "mouse") setHasIntent(true)
  }

  return (
    <Link
      {...props}
      prefetch={hasIntent ? null : false}
      onPointerEnter={handlePointerEnter}
    />
  )
}
