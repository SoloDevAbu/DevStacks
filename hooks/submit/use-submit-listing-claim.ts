"use client"

import { useMutation } from "@tanstack/react-query"
import {
  submitListingClaim,
  type SubmitListingClaimPayload,
} from "@/lib/api/listings"
import type { ApiError } from "@/lib/api/axios-instance"

export const useSubmitListingClaim = () =>
  useMutation<{ success: boolean }, ApiError, SubmitListingClaimPayload>({
    mutationFn: submitListingClaim,
  })
