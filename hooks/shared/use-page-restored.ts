"use client"

import { useEffect, useEffectEvent } from "react"

// Browser Back can bring a page back exactly as it was left, without loading it again.
export const usePageRestored = (onRestored: () => void) => {
  const handlePageShow = useEffectEvent(
    ({ persisted }: PageTransitionEvent) => {
      if (persisted) onRestored()
    }
  )
  useEffect(() => {
    const onPageShow = (event: PageTransitionEvent) => handlePageShow(event)
    window.addEventListener("pageshow", onPageShow)
    return () => window.removeEventListener("pageshow", onPageShow)
  }, [])
}
