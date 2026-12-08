import { apiClient } from "@/lib/api/axios-instance"
import { FREE_TOOL_FETCH } from "@/constants/free-tools"
import type {
  AiReadinessReport,
  DofollowCheckerReport,
  DomainRatingResponse,
  LlmsTxtReport,
} from "@/types/free-tools"

export const checkDomainRatings = async (domains: string[]) => {
  const { data } = await apiClient.post<DomainRatingResponse>(
    "/free-tools/domain-rating",
    { domains },
    { timeout: FREE_TOOL_FETCH.CLIENT_TIMEOUT_MS }
  )
  return data
}

export const checkAiReadiness = async (url: string) => {
  const { data } = await apiClient.post<AiReadinessReport>(
    "/free-tools/ai-readiness",
    { url },
    { timeout: FREE_TOOL_FETCH.CLIENT_TIMEOUT_MS }
  )
  return data
}

export const checkLlmsTxt = async (url: string) => {
  const { data } = await apiClient.post<LlmsTxtReport>(
    "/free-tools/llms-txt",
    { url },
    { timeout: FREE_TOOL_FETCH.CLIENT_TIMEOUT_MS }
  )
  return data
}

export const checkDofollowLinks = async ({
  url,
  targetUrl,
}: {
  url: string
  targetUrl?: string
}) => {
  const { data } = await apiClient.post<DofollowCheckerReport>(
    "/free-tools/dofollow-checker",
    { url, targetUrl: targetUrl || undefined },
    { timeout: FREE_TOOL_FETCH.CLIENT_TIMEOUT_MS }
  )
  return data
}
