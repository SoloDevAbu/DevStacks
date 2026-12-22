"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"
import { updateProductApi } from "@/lib/api/products"
import { dropStoredFields } from "@/utils/submit/pending-launch"

export const useUpdateProduct = (slug: string) => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (payload: Record<string, unknown>) =>
      updateProductApi(slug, payload),
    onSuccess: ({ item }, payload) => {
      dropStoredFields(item.id, Object.keys(payload))
      queryClient.invalidateQueries({ queryKey: ["product", slug] })
      queryClient.invalidateQueries({ queryKey: ["dashboard"] })
      queryClient.invalidateQueries({ queryKey: ["dashboard-products"] })
    },
  })
}
