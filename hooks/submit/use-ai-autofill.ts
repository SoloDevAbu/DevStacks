"use client"

import { useMutation } from "@tanstack/react-query"
import { autofillWithAi, type AutofillResponse } from "@/lib/api/ai"
import type { ApiError } from "@/lib/api/axios-instance"

export const useAiAutofill = () => {
  return useMutation<
    AutofillResponse,
    ApiError,
    { url: string; forceRefresh?: boolean; turnstileToken?: string }
  >({
    mutationFn: ({ url, forceRefresh, turnstileToken }) =>
      autofillWithAi(url, { forceRefresh, turnstileToken }),
  })
}
