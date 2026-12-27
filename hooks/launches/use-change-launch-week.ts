"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"
import { changeLaunchWeek } from "@/lib/api/launches"
import { FREE_LAUNCH_LIMIT_KEY } from "@/hooks/launches/use-free-launch-limit"

export const useChangeLaunchWeek = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: changeLaunchWeek,
    // A refusal means the week or the limit changed since it was read, so both are read again.
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: FREE_LAUNCH_LIMIT_KEY })
      queryClient.invalidateQueries({ queryKey: ["launch-availability"] })
      queryClient.invalidateQueries({ queryKey: ["user-submissions"] })
    },
  })
}
