"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"
import { updateProductApi } from "@/lib/api/products"
import { updateToolApi } from "@/lib/api/tools"
import { fetchListingPremiumFields } from "@/lib/api/users"
import {
  clearPendingLaunch,
  type PendingLaunch,
} from "@/utils/submit/pending-launch"
import {
  PREMIUM_FIELDS_RETRY_MS,
  savePremiumFields,
  shouldRetryPremiumFields,
} from "@/utils/submit/premium-fields"

// Keeps going if the maker leaves the page, and clears the stored copy only after a real save.
export const useApplyPremiumFields = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (launch: PendingLaunch) =>
      savePremiumFields(launch, {
        getListing: ({ type, slug }) => fetchListingPremiumFields(type, slug),
        updateListing: ({ type, slug }, fields) =>
          type === "product"
            ? updateProductApi(slug, fields)
            : updateToolApi(slug, fields),
      }),
    retry: shouldRetryPremiumFields,
    retryDelay: PREMIUM_FIELDS_RETRY_MS,
    onSuccess: (_, { id }) => {
      clearPendingLaunch(id)
      queryClient.invalidateQueries({ queryKey: ["dashboard"] })
    },
  })
}
