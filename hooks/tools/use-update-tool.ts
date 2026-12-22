"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"
import { updateToolApi } from "@/lib/api/tools"
import { dropStoredFields } from "@/utils/submit/pending-launch"

export const useUpdateTool = (slug: string) => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (payload: Record<string, unknown>) =>
      updateToolApi(slug, payload),
    onSuccess: ({ item }, payload) => {
      dropStoredFields(item.id, Object.keys(payload))
      queryClient.invalidateQueries({ queryKey: ["tool", slug] })
      queryClient.invalidateQueries({ queryKey: ["dashboard"] })
      queryClient.invalidateQueries({ queryKey: ["dashboard-tools"] })
    },
  })
}
