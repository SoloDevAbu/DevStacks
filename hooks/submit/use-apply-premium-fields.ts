"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"
import { userSubmissionsKey } from "@/hooks/ads/use-user-submissions"
import { fetchUserSubmissions } from "@/lib/api/ads"
import { updateProductApi } from "@/lib/api/products"
import { updateToolApi } from "@/lib/api/tools"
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
        getListing: async (id) => {
          const listings = await queryClient.fetchQuery({
            queryKey: userSubmissionsKey(true),
            queryFn: () => fetchUserSubmissions(true),
            staleTime: 0,
          })
          return listings.find((listing) => listing.id === id)
        },
        updateListing: ({ type, slug, premiumFields }) =>
          type === "product"
            ? updateProductApi(slug, premiumFields)
            : updateToolApi(slug, premiumFields),
      }),
    retry: shouldRetryPremiumFields,
    retryDelay: PREMIUM_FIELDS_RETRY_MS,
    onSuccess: (_, { id }) => {
      clearPendingLaunch(id)
      queryClient.invalidateQueries({ queryKey: ["dashboard"] })
    },
  })
}
