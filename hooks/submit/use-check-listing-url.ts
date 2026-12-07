"use client"

import { useQuery } from "@tanstack/react-query"
import { checkListingUrl, type CheckListingUrlResponse } from "@/lib/api/listings"

export const useCheckListingUrl = (
  url: string,
  enabled = true,
  sessionKey = "anon"
) =>
  useQuery<CheckListingUrlResponse>({
    queryKey: ["listings", "check-url", url, sessionKey],
    queryFn: () => checkListingUrl(url),
    enabled: Boolean(enabled && url.trim()),
    staleTime: 30_000,
    retry: false,
  })
