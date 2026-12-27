"use client"

import { useMutation, useQuery } from "@tanstack/react-query"
import { fetchCanAskFreeReason, saveFreeReason } from "@/lib/api/launches"

export const useSaveFreeReason = () =>
  useMutation({ mutationFn: saveFreeReason })

export const useFreeReasonPrompt = () => {
  const { data: canAsk = false } = useQuery({
    queryKey: ["free-reason-prompt"],
    queryFn: fetchCanAskFreeReason,
    staleTime: 0,
    gcTime: 0,
  })
  const { mutate } = useSaveFreeReason()

  return { canAsk, markAsked: () => mutate({ reasons: [], details: "" }) }
}
