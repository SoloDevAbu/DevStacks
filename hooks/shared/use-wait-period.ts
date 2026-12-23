"use client"

import { useCallback, useEffect, useState } from "react"

export const useWaitPeriod = (durationMs: number) => {
  const [round, setRound] = useState(0)
  const [finishedRound, setFinishedRound] = useState<number | null>(null)

  useEffect(() => {
    const timer = setTimeout(() => setFinishedRound(round), durationMs)
    return () => clearTimeout(timer)
  }, [round, durationMs])

  return {
    isWaiting: finishedRound !== round,
    restart: useCallback(() => setRound((current) => current + 1), []),
  }
}
