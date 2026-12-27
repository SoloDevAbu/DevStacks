"use client"

import { FREE_LAUNCH_LIMIT_KEY } from "@/hooks/launches/use-free-launch-limit"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { submitTool } from "@/lib/api/tools"
import type { SubmitToolInput } from "@/lib/validation/tool"

export const useSubmitTool = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (payload: SubmitToolInput) => submitTool(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tools"] })
      queryClient.invalidateQueries({ queryKey: ["feed"] })
      queryClient.invalidateQueries({ queryKey: ["user-listing-credit"] })
      queryClient.invalidateQueries({ queryKey: ["launch-pack"] })
      queryClient.invalidateQueries({ queryKey: ["launch-availability"] })
      queryClient.invalidateQueries({ queryKey: FREE_LAUNCH_LIMIT_KEY })
      queryClient.invalidateQueries({ queryKey: ["user-submissions"] })
    },
  })
}
